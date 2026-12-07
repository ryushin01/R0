import type { Patron } from "@r0/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Input, Table, Tag } from "antd";
import { useSearchParams } from "react-router";

import { errorMessage, keys, useApi } from "@/shared/api";
import { formatDate, useDocumentTitle } from "@/shared/lib";
import { LoanStatusTag, PageHeader } from "@/shared/ui";

function PatronLoans({ patron }: { patron: Patron }) {
  const api = useApi();
  const loans = useQuery({
    queryKey: keys.patronLoans(patron.id),
    queryFn: () => api.patronLoans(patron.id),
  });
  if (!loans.data) return <span>불러오는 중…</span>;
  if (loans.data.length === 0) return <span>대출 기록이 없습니다.</span>;
  return (
    <ul style={{ margin: 0, paddingLeft: 18 }}>
      {loans.data.slice(0, 8).map((l) => (
        <li key={l.id}>
          {l.title} · {formatDate(l.loanedAt)} <LoanStatusTag loan={l} />
        </li>
      ))}
    </ul>
  );
}

/** 이용자: 검색, 대출·연체 현황, 대출 기록 펼쳐 보기, 정지 해제 */
export function PatronsPage() {
  useDocumentTitle("이용자");
  const api = useApi();
  const client = useQueryClient();
  const { message } = App.useApp();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const patrons = useQuery({ queryKey: keys.patrons(q), queryFn: () => api.patrons(q) });
  const lift = useMutation({
    mutationFn: (id: string) => api.liftSuspension(id),
    onSuccess: async (p) => {
      void message.success(`${p.name}님의 대출 정지를 풀었습니다.`);
      await client.invalidateQueries({ queryKey: ["circulation"] });
    },
    onError: (e) => void message.error(errorMessage(e, "처리하지 못했습니다.")),
  });

  return (
    <>
      <PageHeader
        label="Crew · Patrons"
        title="이용자"
        description="이용자 정보는 모두 가상의 데모 데이터입니다. 줄을 펼치면 대출 기록이 보입니다."
      />
      <Input.Search
        aria-label="이용자 검색"
        placeholder="이름·이용증 번호·이메일"
        key={q}
        defaultValue={q}
        allowClear
        onSearch={(v) => setParams(v.trim() ? { q: v.trim() } : {})}
        style={{ maxWidth: 420, marginBottom: 16 }}
      />
      <Table<Patron>
        rowKey="id"
        loading={patrons.isPending}
        dataSource={patrons.data}
        pagination={{ pageSize: 15, showSizeChanger: false }}
        scroll={{ x: 820 }}
        expandable={{ expandedRowRender: (p) => <PatronLoans patron={p} /> }}
        columns={[
          { title: "이름", dataIndex: "name", width: 120 },
          { title: "이용증", dataIndex: "cardNo", width: 120 },
          { title: "이메일", dataIndex: "email" },
          {
            title: "대출",
            render: (_, p) =>
              `${p.activeLoans ?? 0}권${p.overdueLoans ? ` (연체 ${p.overdueLoans})` : ""}`,
            width: 140,
          },
          {
            title: "상태",
            width: 220,
            render: (_, p) =>
              p.status === "suspended" ? (
                <>
                  <Tag color="error">{`정지${p.suspendedUntil ? ` ~${formatDate(p.suspendedUntil)}` : ""}`}</Tag>
                  <Button
                    size="small"
                    onClick={() => lift.mutate(p.id)}
                    aria-label={`${p.name}님 정지 해제`}
                  >
                    해제
                  </Button>
                </>
              ) : (
                <Tag color="success">이용 중</Tag>
              ),
          },
        ]}
      />
    </>
  );
}
