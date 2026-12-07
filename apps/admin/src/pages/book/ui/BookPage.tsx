// [파일 설명] 책 상세(사서): 서지 정보, 표지 올리기, 복본 추가·상태 바꾸기
import type { Copy } from "@r0/domain";
import { kdcClass, kindLabels, sourceLabel } from "@r0/domain";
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

import { errorMessage, keys, useApi } from "@/shared/api";
import { formatDate, useDocumentTitle } from "@/shared/lib";
import { CardTitle, PageHeader } from "@/shared/ui";

// 복본 상태 문구. Record라 상태가 늘면 문구도 채우라고 TypeScript가 알려 줍니다.
const STATUS: Record<Copy["status"], string> = {
  available: "서가에 있음",
  on_loan: "대출 중",
  held: "예약 보관",
  repair: "수리 중",
  lost: "분실",
};

export function BookPage() {
  // 주소의 :id. 없을 일은 없지만 타입상 undefined일 수 있어 기본값 ""를 둡니다.
  const { id = "" } = useParams();
  const api = useApi();
  const client = useQueryClient();
  const { message } = App.useApp();
  const [count, setCount] = useState(1);
  const book = useQuery({ queryKey: keys.book(id), queryFn: () => api.book(id) });
  useDocumentTitle(book.data ? `${book.data.title} 관리` : "책 관리");

  // 저장에 성공하면 알림을 띄우고 이 책과 장서 목록을 새로 받습니다.
  const onSaved = async (text: string) => {
    void message.success(text);
    await client.invalidateQueries({ queryKey: keys.book(id) });
    await client.invalidateQueries({ queryKey: ["books"] });
  };
  // 저장 실패 공통 처리. 오류는 어떤 값이든 올 수 있어 unknown으로 받습니다.
  const onError = (e: unknown) => void message.error(errorMessage(e, "저장하지 못했습니다."));

  const addCopies = useMutation({
    mutationFn: () => api.addCopies(id, count),
    onSuccess: () => onSaved(`복본 ${count}권을 더했습니다.`),
    onError,
  });
  // 복본 상태 바꾸기(대출 중·예약 보관은 대출 흐름이 바꾸므로 여기서는 서가·수리·분실만)
  const updateCopy = useMutation({
    mutationFn: (v: { copyId: string; status: "available" | "repair" | "lost" }) =>
      api.updateCopy(v.copyId, { status: v.status }),
    onSuccess: () => onSaved("복본 상태를 바꿨습니다."),
    onError,
  });
  // 표지 올리기: 먼저 그림을 올려 주소를 받고, 그 주소를 책의 표지로 정합니다.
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
      <Alert type="error" showIcon title={errorMessage(book.error, "책을 불러오지 못했습니다.")} />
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
          {/* 표지: 올린 그림이 없으면 책마다 다른 생성 표지(seed로 ISBN을 써서 늘 같은 모양) */}
          <BookCover
            title={b.title}
            author={b.author}
            kdc={b.kdc}
            category={b.category}
            seed={b.isbn13}
            kind={b.kind}
            coverUrl={b.coverUrl}
            coverCredit={b.coverCredit}
          />
          <Upload
            accept="image/png,image/jpeg,image/webp"
            // antd 기본 파일 목록은 숨깁니다(표지 하나만 바꾸므로).
            showUploadList={false}
            // antd Upload의 기본 업로드 대신 우리 API로 보냅니다. 끝나면 onSuccess·onError로 Upload에 결과를 알립니다.
            customRequest={({ file, onSuccess, onError: fail }) => {
              // 파일 객체가 아니면(타입상 가능한 경우) 아무것도 하지 않습니다.
              if (!(file instanceof File)) return;
              cover.mutate(file, {
                onSuccess: () => onSuccess?.({}),
                // Error가 아닌 값이 와도 Error로 감싸 넘깁니다.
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
                // 자료 유형에 따라 ISBN·바코드 등 이름이 다릅니다.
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
                    // 바깥 출처는 새 탭으로 열고, rel="noreferrer"로 우리 주소를 넘기지 않습니다.
                    <a href={b.sourceUrl} target="_blank" rel="noreferrer">
                      {sourceLabel(b.source)}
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
            // 카드 오른쪽: 더할 수와 "복본 더하기" 버튼
            extra={
              <Space>
                <InputNumber
                  // 숫자 입력칸에 이름을 붙입니다(보이는 레이블이 없으므로).
                  aria-label="더할 복본 수"
                  min={1}
                  max={10}
                  value={count}
                  // 칸을 비우면 null이 오므로 1로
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
                    // 대출 중·예약 보관은 글자로만(반납 예정일 포함), 나머지는 상태를 바꿀 수 있는 선택 상자
                    c.status === "on_loan" || c.status === "held" ? (
                      `${STATUS[c.status]}${c.dueAt ? ` · ${formatDate(c.dueAt)}` : ""}`
                    ) : (
                      <Select
                        // 어느 복본의 상태인지 스크린리더가 알 수 있게 합니다.
                        aria-label={`${c.id} 상태`}
                        value={c.status}
                        style={{ width: 150 }}
                        onChange={(status: "available" | "repair" | "lost") =>
                          updateCopy.mutate({ copyId: c.id, status })
                        }
                        // as const로 배열 값을 글자 그대로의 타입으로 고정해 status 타입과 맞춥니다.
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
