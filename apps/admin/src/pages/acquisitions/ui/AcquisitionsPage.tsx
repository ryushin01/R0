// [파일 설명] 도서·음반 들이기: YES24(서버에 키가 있을 때)나 저장해 둔 스냅숏에서 찾아, 서지를 확인하고 복본 수를 정해 장서로 등록합니다.
import type { Candidate } from "@r0/domain";
import { KDC_CLASSES, type Kind, kindLabels } from "@r0/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  App,
  Button,
  Form,
  Input,
  InputNumber,
  Modal,
  Segmented,
  Select,
  Table,
  Tag,
} from "antd";
import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { ApiError, errorMessage, keys, useApi } from "@/shared/api";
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

export function AcquisitionsPage() {
  useDocumentTitle("도서 들이기");
  const api = useApi();
  const client = useQueryClient();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<Kind>("book");
  // 자료 유형에 따라 바뀌는 낱말(저자/아티스트, ISBN/바코드 등)
  const labels = kindLabels(kind);
  // 등록 창에 연 후보(null이면 창이 닫힘)
  const [picked, setPicked] = useState<Candidate | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [form] = Form.useForm<AddForm>();
  // 검색어·유형마다 후보를 받습니다(빈 검색어면 서버가 추천 목록을 줌).
  const catalog = useQuery({
    queryKey: keys.catalog(q, kind),
    queryFn: () => api.catalog(q, kind),
  });

  // 장서 등록: 폼 값에 후보에서 온 정보(쪽수·소개·표지·출처)를 더해 보냅니다.
  const add = useMutation({
    mutationFn: (values: AddForm) =>
      api.addBook({
        ...values,
        // 후보가 없으면(직접 입력) 지금 고른 유형
        kind: picked?.kind ?? kind,
        pages: picked?.pages ?? null,
        // 출처에서 받은 책소개·목차는 함께 저장합니다(작가 소개는 서버가 한 번 더 받아 붙입니다).
        description: picked?.description ?? null,
        toc: picked?.toc ?? null,
        coverUrl: picked?.coverUrl ?? null,
        coverCredit: picked?.coverCredit ?? null,
        source: picked?.source ?? "manual",
        sourceUrl: picked?.sourceUrl ?? null,
      }),
    onSuccess: async (book) => {
      void message.success(`「${book.title}」을 장서로 들였습니다. 신착 소식에도 올렸습니다.`);
      setPicked(null);
      // 새 책이 목록·통계·피드(신착 소식) 여러 곳에 영향을 주므로 캐시를 모두 새로 받습니다.
      await client.invalidateQueries();
      void navigate(`/books/${book.id}`);
    },
    onError: (e) => {
      // 서버가 칸별 오류를 주면 그 칸 아래에 보입니다.
      if (e instanceof ApiError) setFieldErrors(e.fields);
      void message.error(errorMessage(e, "등록하지 못했습니다."));
    },
  });

  // 후보를 골라 등록 창을 열고, 폼 칸을 후보의 서지로 채웁니다.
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

  // 칸 이름(keyof AddForm: 폼 값의 속성 이름만 허용)을 받아, 서버 오류가 있으면 antd Form.Item에 넘길 오류 속성을 만듭니다. 없으면 빈 객체라 펼쳐도 아무것도 바뀌지 않습니다.
  const err = (name: keyof AddForm) =>
    fieldErrors[name] ? { validateStatus: "error" as const, help: fieldErrors[name] } : {};

  return (
    <>
      <PageHeader
        label="Intake · Acquisitions"
        title="도서·음반 들이기"
        description="책이나 음반을 찾아 서지 정보를 확인하고 복본 수를 정해 등록합니다. 등록번호와 청구기호는 자동으로 붙습니다."
      />
      {/* 어디에서 찾은 결과인지 알립니다: YES24, YES24에 닿지 않아 스냅숏으로 대체, 키가 없어 스냅숏 */}
      {catalog.data ? (
        <Alert
          style={{ marginBottom: 16 }}
          showIcon
          type={catalog.data.fallback ? "warning" : "info"}
          title={
            catalog.data.source === "yes24"
              ? "YES24 Open API에서 찾은 결과입니다. 표지는 YES24 이미지를 출처와 함께 링크합니다."
              : catalog.data.fallback
                ? "YES24에 닿지 않아 저장해 둔 스냅숏(Open Library·MusicBrainz, CC0)에서 찾았습니다."
                : "YES24 키가 없어 저장해 둔 스냅숏(Open Library·MusicBrainz, CC0)에서 찾습니다."
          }
        />
      ) : null}
      {/* 도서/음반 고르기(Segmented: 버튼 묶음 형태의 단일 선택) */}
      <Segmented<Kind>
        aria-label="자료 유형"
        value={kind}
        onChange={(v) => setKind(v)}
        options={[
          { value: "book", label: "도서" },
          { value: "music", label: "음반" },
        ]}
        style={{ marginBottom: 12 }}
      />
      <Input.Search
        aria-label={kind === "music" ? "들일 음반 찾기" : "들일 책 찾기"}
        placeholder={`제목·${labels.creator}·${labels.code}`}
        allowClear
        enterButton="찾기"
        onSearch={(v) => setQ(v.trim())}
        style={{ maxWidth: 480, marginBottom: 16 }}
      />
      <Table<Candidate>
        // 후보는 ISBN(음반은 바코드)이 고유하므로 그것을 key로
        rowKey="isbn13"
        loading={catalog.isFetching}
        dataSource={catalog.data?.items}
        pagination={{ pageSize: 10, showSizeChanger: false }}
        scroll={{ x: 860 }}
        columns={[
          { title: "제목", dataIndex: "title" },
          { title: labels.creator, dataIndex: "author", width: 160 },
          { title: "발행", render: (_, c) => `${c.publisher} · ${c.pubYear}`, width: 200 },
          { title: labels.code, dataIndex: "isbn13", width: 150 },
          {
            title: "",
            width: 140,
            render: (_, c) =>
              // 이미 소장한 책이면 상세로 가는 링크, 아니면 "들이기" 버튼
              c.owned ? (
                <Link to={`/books/${c.isbn13}`}>
                  <Tag>소장 중</Tag>
                </Link>
              ) : (
                <Button
                  size="small"
                  type="primary"
                  onClick={() => open(c)}
                  // 어느 책을 들이는지 스크린리더가 알 수 있게 합니다.
                  aria-label={`「${c.title}」 들이기`}
                >
                  들이기
                </Button>
              ),
          },
        ]}
      />
      {/* 등록 창. antd Modal은 초점 가두기·Escape 닫기·닫은 뒤 초점 복귀를 해 줍니다. */}
      <Modal
        open={picked !== null}
        title="장서로 들이기"
        okText="등록"
        cancelText="닫기"
        confirmLoading={add.isPending}
        onCancel={() => setPicked(null)}
        // 창의 "등록" 버튼이 폼 제출을 부릅니다(버튼이 폼 밖에 있으므로).
        onOk={() => form.submit()}
        // 닫으면 안의 폼을 없애, 다음에 열 때 이전 입력이 남지 않게 합니다.
        destroyOnHidden
      >
        <Form form={form} layout="vertical" requiredMark={false} onFinish={(v) => add.mutate(v)}>
          {/* 고유 번호는 후보 그대로(고칠 수 없음). {...err("isbn13")}: 서버 오류가 있으면 오류 속성을 펼쳐 넣습니다. */}
          <Form.Item label={labels.code} name="isbn13" {...err("isbn13")}>
            <Input readOnly />
          </Form.Item>
          <Form.Item
            label="제목"
            name="title"
            // antd 칸 검사: 비우면 문구를 칸 아래에 보입니다(서버도 같은 검사를 다시 함).
            rules={[{ required: true, message: "제목을 입력하세요." }]}
            {...err("title")}
          >
            <Input />
          </Form.Item>
          <Form.Item
            label={labels.creator}
            name="author"
            rules={[{ required: true, message: `${labels.creator}를 입력하세요.` }]}
            {...err("author")}
          >
            <Input />
          </Form.Item>
          <Form.Item
            label={labels.maker}
            name="publisher"
            rules={[{ required: true, message: `${labels.maker}를 입력하세요.` }]}
            {...err("publisher")}
          >
            <Input />
          </Form.Item>
          <Form.Item
            label={labels.year}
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
