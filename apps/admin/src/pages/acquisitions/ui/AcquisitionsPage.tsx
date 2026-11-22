import type { Candidate } from "@r0/domain";
import { KDC_CLASSES } from "@r0/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Form, Input, InputNumber, Modal, Select, Table, Tag } from "antd";
import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { ApiError, keys, useApi } from "@/shared/api";
import { useDocumentTitle } from "@/shared/lib";
import { PageHeader } from "@/shared/ui";

interface AddForm {
  isbn13: string;
  title: string;
  author: string;
  publisher: string;
  pubYear: number;
  kdc: string;
  category: string;
  copies: number;
}

/** 도서 들이기: YES24(키가 있을 때)나 스냅숏에서 찾아 장서로 등록 */
export function AcquisitionsPage() {
  useDocumentTitle("도서 들이기");
  const api = useApi();
  const client = useQueryClient();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<Candidate | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [form] = Form.useForm<AddForm>();
  const catalog = useQuery({ queryKey: keys.catalog(q), queryFn: () => api.catalog(q) });

  const add = useMutation({
    mutationFn: (values: AddForm) =>
      api.addBook({
        ...values,
        pages: picked?.pages ?? null,
        coverUrl: picked?.coverUrl ?? null,
        coverCredit: picked?.coverCredit ?? null,
        source: picked?.source ?? "manual",
        sourceUrl: picked?.sourceUrl ?? null,
      }),
    onSuccess: async (book) => {
      void message.success(`「${book.title}」을 장서로 들였습니다. 신착 소식에도 올렸습니다.`);
      setPicked(null);
      await client.invalidateQueries();
      void navigate(`/books/${book.id}`);
    },
    onError: (e) => {
      if (e instanceof ApiError) setFieldErrors(e.fields);
      void message.error(e instanceof ApiError ? e.message : "등록하지 못했습니다.");
    },
  });

  function open(c: Candidate) {
    setPicked(c);
    setFieldErrors({});
    form.setFieldsValue({
      isbn13: c.isbn13,
      title: c.title,
      author: c.author,
      publisher: c.publisher,
      pubYear: c.pubYear,
      kdc: c.kdc,
      category: c.category,
      copies: 1,
    });
  }

  const err = (name: keyof AddForm) =>
    fieldErrors[name] ? { validateStatus: "error" as const, help: fieldErrors[name] } : {};

  return (
    <>
      <PageHeader
        label="Intake · Acquisitions"
        title="도서 들이기"
        description="책을 찾아 서지 정보를 확인하고 복본 수를 정해 등록합니다. 등록번호와 청구기호는 자동으로 붙습니다."
      />
      {catalog.data ? (
        <Alert
          style={{ marginBottom: 16 }}
          showIcon
          type={catalog.data.fallback ? "warning" : "info"}
          title={
            catalog.data.source === "yes24"
              ? "YES24 Open API에서 찾은 결과입니다. 표지는 YES24 이미지를 출처와 함께 링크합니다."
              : catalog.data.fallback
                ? "YES24에 닿지 않아 저장해 둔 스냅숏(Open Library, CC0)에서 찾았습니다."
                : "YES24 키가 없어 저장해 둔 스냅숏(Open Library, CC0)에서 찾습니다."
          }
        />
      ) : null}
      <Input.Search
        aria-label="들일 책 찾기"
        placeholder="제목·저자·ISBN"
        allowClear
        enterButton="찾기"
        onSearch={(v) => setQ(v.trim())}
        style={{ maxWidth: 480, marginBottom: 16 }}
      />
      <Table<Candidate>
        rowKey="isbn13"
        loading={catalog.isFetching}
        dataSource={catalog.data?.items}
        pagination={{ pageSize: 10, showSizeChanger: false }}
        scroll={{ x: 860 }}
        columns={[
          { title: "제목", dataIndex: "title" },
          { title: "저자", dataIndex: "author", width: 160 },
          { title: "출판", render: (_, c) => `${c.publisher} · ${c.pubYear}`, width: 200 },
          { title: "ISBN", dataIndex: "isbn13", width: 150 },
          {
            title: "",
            width: 140,
            render: (_, c) =>
              c.owned ? (
                <Link to={`/books/${c.isbn13}`}>
                  <Tag>소장 중</Tag>
                </Link>
              ) : (
                <Button
                  size="small"
                  type="primary"
                  onClick={() => open(c)}
                  aria-label={`「${c.title}」 들이기`}
                >
                  들이기
                </Button>
              ),
          },
        ]}
      />
      <Modal
        open={picked !== null}
        title="장서로 들이기"
        okText="등록"
        cancelText="닫기"
        confirmLoading={add.isPending}
        onCancel={() => setPicked(null)}
        onOk={() => form.submit()}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" requiredMark={false} onFinish={(v) => add.mutate(v)}>
          <Form.Item label="ISBN" name="isbn13" {...err("isbn13")}>
            <Input readOnly />
          </Form.Item>
          <Form.Item
            label="제목"
            name="title"
            rules={[{ required: true, message: "제목을 입력하세요." }]}
            {...err("title")}
          >
            <Input />
          </Form.Item>
          <Form.Item
            label="저자"
            name="author"
            rules={[{ required: true, message: "저자를 입력하세요." }]}
            {...err("author")}
          >
            <Input />
          </Form.Item>
          <Form.Item
            label="출판사"
            name="publisher"
            rules={[{ required: true, message: "출판사를 입력하세요." }]}
            {...err("publisher")}
          >
            <Input />
          </Form.Item>
          <Form.Item
            label="출판 연도"
            name="pubYear"
            rules={[{ required: true, message: "연도를 입력하세요." }]}
            {...err("pubYear")}
          >
            <InputNumber min={1400} max={2100} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item label="KDC 주류" name="kdc" {...err("kdc")}>
            <Select
              options={KDC_CLASSES.map((k) => ({ value: k.code, label: `${k.code} ${k.name}` }))}
            />
          </Form.Item>
          <Form.Item
            label="세부 분류"
            name="category"
            rules={[{ required: true, message: "세부 분류를 입력하세요." }]}
            {...err("category")}
          >
            <Input />
          </Form.Item>
          <Form.Item label="복본 수" name="copies" {...err("copies")}>
            <InputNumber min={1} max={10} style={{ width: "100%" }} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
