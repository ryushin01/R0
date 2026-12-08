// [파일 설명] 대출 현황: 대출 중·연체·반납 기록 탭, 검색, 연장
import type { Loan } from "@r0/domain";
// 연장할 수 없는 까닭(연체·연장 횟수·예약)을 서버·검색 웹과 같은 규칙으로 계산합니다.
import { renewBlockReason } from "@r0/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Input, Table, Tabs } from "antd";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";

import { errorMessage, keys, useApi } from "@/shared/api";
import { formatDate, useDocumentTitle } from "@/shared/lib";
import { LoanStatusTag, PageHeader } from "@/shared/ui";

// 탭 목록과 그 key 값만 모은 타입(Status)
const TABS = [
  { key: "active", label: "대출 중" },
  { key: "overdue", label: "연체" },
  { key: "returned", label: "반납 기록" },
] as const;
type Status = (typeof TABS)[number]["key"];

export function LoansPage() {
  useDocumentTitle("대출 현황");
  const api = useApi();
  const client = useQueryClient();
  const { message } = App.useApp();
  const [params, setParams] = useSearchParams();
  // 탭은 주소(?status=)에 두어 새로 고침·링크 공유에도 남게 합니다. 목록에 없는 값이면 "대출 중"
  const status: Status = TABS.find((t) => t.key === params.get("status"))?.key ?? "active";
  // 검색어는 이 화면에서만 쓰므로 주소가 아닌 상태에 둡니다.
  const [q, setQ] = useState("");
  const loans = useQuery({ queryKey: keys.loans(status, q), queryFn: () => api.loans(status, q) });
  const renew = useMutation({
    mutationFn: (id: string) => api.adminRenew(id),
    onSuccess: async (loan) => {
      void message.success(
        `「${loan.title}」 반납 예정일을 ${formatDate(loan.dueAt)}로 늘렸습니다.`,
      );
      // 대출과 관련된 모든 목록을 새로 받습니다.
      await client.invalidateQueries({ queryKey: ["circulation"] });
    },
    onError: (e) => void message.error(errorMessage(e, "연장하지 못했습니다.")),
  });

  return (
    <>
      <PageHeader
        label="Log · Loans"
        title="대출 현황"
        description="책 제목, 이용자 이름, 이용증 번호, 등록번호로 찾습니다."
      />
      <Tabs
        activeKey={status}
        // 탭을 바꾸면 주소의 status만 바꿉니다(그러면 화면이 다시 그려지며 위 status가 바뀜).
        onChange={(key) => setParams({ status: key })}
        items={TABS.map((t) => ({ key: t.key, label: t.label }))}
      />
      <Input.Search
        // 입력칸 이름(placeholder만으로는 레이블이 될 수 없음)
        aria-label="대출 검색"
        placeholder="제목·이름·이용증·등록번호"
        allowClear
        onSearch={(v) => setQ(v.trim())}
        style={{ maxWidth: 420, marginBottom: 16 }}
      />
      <Table<Loan>
        rowKey="id"
        loading={loans.isPending}
        dataSource={loans.data}
        pagination={{ pageSize: 15, showSizeChanger: false }}
        scroll={{ x: 900 }}
        columns={[
          {
            title: "책",
            dataIndex: "title",
            render: (_, l) => <Link to={`/books/${l.bookId}`}>{l.title}</Link>,
          },
          { title: "등록번호", dataIndex: "copyId", width: 120 },
          {
            title: "이용자",
            render: (_, l) => (
              // 이용자를 누르면 이용자 화면에서 그 이용증 번호로 검색합니다.
              <Link to={`/patrons?q=${l.cardNo}`}>{`${l.patronName} (${l.cardNo})`}</Link>
            ),
          },
          {
            title: "대출일",
            dataIndex: "loanedAt",
            render: (v: string) => formatDate(v),
            width: 140,
          },
          {
            // 반납 기록 탭이면 반납일, 아니면 반납 예정일
            title: status === "returned" ? "반납일" : "반납 예정",
            render: (_, l) => formatDate(l.returnedAt ?? l.dueAt),
            width: 140,
          },
          { title: "상태", render: (_, l) => <LoanStatusTag loan={l} />, width: 120 },
          // 반납 기록 탭에는 "동작" 열이 없습니다.
          ...(status === "returned"
            ? []
            : [
                {
                  title: "동작",
                  width: 100,
                  render: (_: unknown, l: Loan) => (
                    <Button
                      size="small"
                      onClick={() => renew.mutate(l.id)}
                      // 연장할 수 없으면 버튼을 끄고, 마우스를 올리면(title) 까닭을 보입니다.
                      disabled={renewBlockReason(l) !== null}
                      title={renewBlockReason(l) ?? undefined}
                      // 어느 책의 연장인지 스크린리더가 알 수 있게 합니다.
                      aria-label={`「${l.title}」 연장`}
                    >
                      연장
                    </Button>
                  ),
                },
              ]),
        ]}
      />
    </>
  );
}
