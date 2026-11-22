import type { Copy } from "@r0/domain";
import { kdcClass, kindLabels } from "@r0/domain";
import { BookCover } from "@r0/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Descriptions,
  InputNumber,
  Row,
  Select,
  Skeleton,
  Space,
  Table,
  Upload,
} from "antd";
import { useState } from "react";
import { Link, useParams } from "react-router";

import { ApiError, keys, useApi } from "@/shared/api";
import { formatDate, useDocumentTitle } from "@/shared/lib";
import { CardTitle, PageHeader } from "@/shared/ui";

const STATUS: Record<Copy["status"], string> = {
  available: "서가에 있음",
  on_loan: "대출 중",
  held: "예약 보관",
  repair: "수리 중",
  lost: "분실",
};

/** 책 상세(사서): 서지 정보, 표지 올리기, 복본 추가·상태 바꾸기 */
export function BookPage() {
  const { id = "" } = useParams();
  const api = useApi();
  const client = useQueryClient();
  const { message } = App.useApp();
  const [count, setCount] = useState(1);
  const book = useQuery({ queryKey: keys.book(id), queryFn: () => api.book(id) });
  useDocumentTitle(book.data ? `${book.data.title} 관리` : "책 관리");

  const onSaved = async (text: string) => {
    void message.success(text);
    await client.invalidateQueries({ queryKey: keys.book(id) });
    await client.invalidateQueries({ queryKey: ["books"] });
  };
  const onError = (e: unknown) =>
    void message.error(e instanceof ApiError ? e.message : "저장하지 못했습니다.");

  const addCopies = useMutation({
    mutationFn: () => api.addCopies(id, count),
    onSuccess: () => onSaved(`복본 ${count}권을 더했습니다.`),
    onError,
  });
  const updateCopy = useMutation({
    mutationFn: (v: { copyId: string; status: "available" | "repair" | "lost" }) =>
      api.updateCopy(v.copyId, { status: v.status }),
    onSuccess: () => onSaved("복본 상태를 바꿨습니다."),
    onError,
  });
  const cover = useMutation({
    mutationFn: async (file: File) => {
      const { url } = await api.upload(file, "cover");
      return api.setCover(id, url, "표지: 도서관 촬영");
    },
    onSuccess: () => onSaved("표지를 올렸습니다."),
    onError,
  });

  if (book.error)
    return (
      <Alert
        type="error"
        showIcon
        title={book.error instanceof ApiError ? book.error.message : "책을 불러오지 못했습니다."}
      />
    );
  if (!book.data) return <Skeleton active />;
  const b = book.data;

  return (
    <>
      <PageHeader
        label={`KDC ${b.kdc} · ${kdcClass(b.kdc).name}`}
        title={b.title}
        description={`${b.author} · ${b.publisher} · ${b.pubYear}`}
        extra={<Link to="/books">장서 목록</Link>}
      />
      <Row gutter={[24, 24]}>
        <Col xs={24} md={8} lg={6}>
          <BookCover
            title={b.title}
            author={b.author}
            kdc={b.kdc}
            kind={b.kind}
            coverUrl={b.coverUrl}
            coverCredit={b.coverCredit}
          />
          <Upload
            accept="image/png,image/jpeg,image/webp"
            showUploadList={false}
            customRequest={({ file, onSuccess, onError: fail }) => {
              if (!(file instanceof File)) return;
              cover.mutate(file, {
                onSuccess: () => onSuccess?.({}),
                onError: (e) => fail?.(e instanceof Error ? e : new Error("업로드 실패")),
              });
            }}
          >
            <Button style={{ marginTop: 12 }} block loading={cover.isPending}>
              표지 올리기
            </Button>
          </Upload>
          <p style={{ fontSize: 13, opacity: 0.8 }}>
            표지는 WebP로 줄여 저장합니다. 출판사 표지 이미지는 권리를 확인한 경우에만 올리세요.
          </p>
        </Col>
        <Col xs={24} md={16} lg={18}>
          <Card variant="outlined">
            <Descriptions
              column={{ xs: 1, md: 2 }}
              items={[
                { key: "isbn", label: kindLabels(b.kind).code, children: b.isbn13 },
                { key: "kind", label: "자료 유형", children: kindLabels(b.kind).item },
                { key: "category", label: "세부 분류", children: b.category },
                ...(b.kind === "book"
                  ? [{ key: "pages", label: "쪽수", children: b.pages ? `${b.pages}쪽` : "—" }]
                  : []),
                { key: "added", label: "들인 날", children: formatDate(b.addedAt) },
                { key: "loans", label: "누적 대출", children: `${b.loanCount}회` },
                { key: "waiting", label: "예약 대기", children: `${b.waitingReservations}명` },
                {
                  key: "source",
                  label: "서지 출처",
                  children: b.sourceUrl ? (
                    <a href={b.sourceUrl} target="_blank" rel="noreferrer">
                      {b.source === "yes24"
                        ? "YES24"
                        : b.source === "aladin"
                          ? "알라딘(종료)"
                          : b.source === "openlibrary"
                            ? "Open Library (CC0)"
                            : "직접 입력"}
                    </a>
                  ) : (
                    "직접 입력"
                  ),
                },
              ]}
            />
          </Card>
          <Card
            variant="outlined"
            title={<CardTitle>{`복본 ${b.copies.length}권`}</CardTitle>}
            style={{ marginTop: 16 }}
            extra={
              <Space>
                <InputNumber
                  aria-label="더할 복본 수"
                  min={1}
                  max={10}
                  value={count}
                  onChange={(v) => setCount(v ?? 1)}
                />
                <Button onClick={() => addCopies.mutate()} loading={addCopies.isPending}>
                  복본 더하기
                </Button>
              </Space>
            }
          >
            <Table<Copy>
              rowKey="id"
              dataSource={b.copies}
              pagination={false}
              scroll={{ x: 640 }}
              columns={[
                { title: "등록번호", dataIndex: "id", width: 120 },
                { title: "청구기호", dataIndex: "callNumber" },
                { title: "위치", dataIndex: "location" },
                {
                  title: "상태",
                  width: 200,
                  render: (_, c) =>
                    c.status === "on_loan" || c.status === "held" ? (
                      `${STATUS[c.status]}${c.dueAt ? ` · ${formatDate(c.dueAt)}` : ""}`
                    ) : (
                      <Select
                        aria-label={`${c.id} 상태`}
                        value={c.status}
                        style={{ width: 150 }}
                        onChange={(status: "available" | "repair" | "lost") =>
                          updateCopy.mutate({ copyId: c.id, status })
                        }
                        options={(["available", "repair", "lost"] as const).map((s) => ({
                          value: s,
                          label: STATUS[s],
                        }))}
                      />
                    ),
                },
              ]}
            />
          </Card>
        </Col>
      </Row>
    </>
  );
}
