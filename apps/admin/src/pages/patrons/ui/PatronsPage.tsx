// [파일 설명] 이용자 관리: 검색, 대출·연체 현황, 줄을 펼쳐 대출 기록 보기, 대출 정지 해제
import type { Patron } from "@r0/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Input, Table, Tag } from "antd";
import { useSearchParams } from "react-router";

import { errorMessage, keys, useApi } from "@/shared/api";
import { formatDate, useDocumentTitle } from "@/shared/lib";
import { LoanStatusTag, PageHeader } from "@/shared/ui";

// 표의 줄을 펼쳤을 때 보이는 그 이용자의 최근 대출 기록. 펼친 줄만 그려지므로 그때 처음 받아 옵니다.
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

// 이용자: 검색, 대출·연체 현황, 대출 기록 펼쳐 보기, 정지 해제
export function PatronsPage() {
  useDocumentTitle("이용자");
  const api = useApi();
  const client = useQueryClient();
  const { message } = App.useApp();
  // 검색어를 주소(?q=)에 둬서 새로 고침·뒤로 가기에도 남게 합니다.
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const patrons = useQuery({ queryKey: keys.patrons(q), queryFn: () => api.patrons(q) });
  // 대출 정지 해제 요청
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
      {/* Input.Search: 검색 버튼이 붙은 입력칸. placeholder만으로는 레이블이 될 수 없어 aria-label을 붙입니다. */}
      <Input.Search
        aria-label="이용자 검색"
        placeholder="이름·이용증 번호·이메일"
        // key를 검색어로 주면 주소의 검색어가 바뀔 때(다른 화면의 링크 등) 입력칸을 새로 만들어 값을 맞춥니다.
        key={q}
        defaultValue={q}
        allowClear
        // 빈 검색이면 쿼리를 지웁니다.
        onSearch={(v) => setParams(v.trim() ? { q: v.trim() } : {})}
        style={{ maxWidth: 420, marginBottom: 16 }}
      />
      <Table<Patron>
        rowKey="id"
        loading={patrons.isPending}
        dataSource={patrons.data}
        pagination={{ pageSize: 15, showSizeChanger: false }}
        scroll={{ x: 820 }}
        // 줄 펼치기: 펼친 줄 아래에 대출 기록을 그립니다.
        expandable={{ expandedRowRender: (p) => <PatronLoans patron={p} /> }}
        columns={[
          { title: "이름", dataIndex: "name", width: 120 },
          { title: "이용증", dataIndex: "cardNo", width: 120 },
          { title: "이메일", dataIndex: "email" },
          {
            title: "대출",
            render: (_, p) =>
              // 대출 중인 권수와, 있으면 연체 권수
              `${p.activeLoans ?? 0}권${p.overdueLoans ? ` (연체 ${p.overdueLoans})` : ""}`,
            width: 140,
          },
          {
            title: "상태",
            width: 220,
            render: (_, p) =>
              // 정지된 이용자면 정지 태그(기한 포함)와 해제 버튼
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
