import type { Loan } from "@r0/domain";
import { renewBlockReason } from "@r0/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Input, Table, Tabs } from "antd";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";

import { errorMessage, keys, useApi } from "@/shared/api";
import { formatDate, useDocumentTitle } from "@/shared/lib";
import { LoanStatusTag, PageHeader } from "@/shared/ui";

const TABS = [
  { key: "active", label: "대출 중" },
  { key: "overdue", label: "연체" },
  { key: "returned", label: "반납 기록" },
] as const;
type Status = (typeof TABS)[number]["key"];

/** 대출 현황: 대출 중·연체·반납 기록, 검색, 연장 */
export function LoansPage() {
  useDocumentTitle("대출 현황");
  const api = useApi();
  const client = useQueryClient();
  const { message } = App.useApp();
  const [params, setParams] = useSearchParams();
  const status: Status = TABS.find((t) => t.key === params.get("status"))?.key ?? "active";
  const [q, setQ] = useState("");
  const loans = useQuery({ queryKey: keys.loans(status, q), queryFn: () => api.loans(status, q) });
  const renew = useMutation({
    mutationFn: (id: string) => api.adminRenew(id),
    onSuccess: async (loan) => {
      void message.success(
        `「${loan.title}」 반납 예정일을 ${formatDate(loan.dueAt)}로 늘렸습니다.`,
      );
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
        onChange={(key) => setParams({ status: key })}
        items={TABS.map((t) => ({ key: t.key, label: t.label }))}
      />
      <Input.Search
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
            title: status === "returned" ? "반납일" : "반납 예정",
            render: (_, l) => formatDate(l.returnedAt ?? l.dueAt),
            width: 140,
          },
          { title: "상태", render: (_, l) => <LoanStatusTag loan={l} />, width: 120 },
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
                      disabled={renewBlockReason(l) !== null}
                      title={renewBlockReason(l) ?? undefined}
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
