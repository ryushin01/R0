// [파일 설명] 예약 관리: 진행 중·보관 중·끝난 예약 탭과 예약 취소. 보관 기한이 지나면 서버가 자동으로 다음 사람에게 넘깁니다.
import type { Reservation } from "@r0/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// antd의 App: useApp()으로 테마가 입혀진 message(화면 위 짧은 알림)를 꺼내 씁니다.
import { App, Button, Popconfirm, Table, Tabs } from "antd";
import { useState } from "react";
import { Link } from "react-router";

import { errorMessage, keys, useApi } from "@/shared/api";
import { formatDate, useDocumentTitle } from "@/shared/lib";
import { PageHeader, ReservationStatusTag } from "@/shared/ui";

// 탭 목록. as const로 key 값을 글자 그대로의 타입("active" | "ready" | "closed")으로 고정합니다.
const TABS = [
  { key: "active", label: "진행 중" },
  { key: "ready", label: "보관 중(찾아갈 책)" },
  { key: "closed", label: "끝난 예약" },
] as const;

export function ReservationsPage() {
  useDocumentTitle("예약");
  const api = useApi();
  const client = useQueryClient();
  const { message } = App.useApp();
  // 지금 탭. (typeof TABS)[number]["key"]는 "TABS 배열 항목의 key 타입"이라는 뜻으로, 탭이 늘면 타입도 따라 늘어납니다.
  const [status, setStatus] = useState<(typeof TABS)[number]["key"]>("active");
  // 탭(상태)마다 예약 목록을 따로 받아 캐시합니다.
  const list = useQuery({
    queryKey: keys.reservations(status),
    queryFn: () => api.reservations(status),
  });
  // useMutation: 서버 데이터를 바꾸는 요청(여기서는 예약 취소)
  const cancel = useMutation({
    mutationFn: (id: string) => api.adminCancelReservation(id),
    onSuccess: async (r) => {
      void message.success(`${r.patronName}님의 「${r.title}」 예약을 취소했습니다.`);
      // 대출·예약과 관련된 모든 목록("circulation"으로 시작하는 키)을 새로 받게 합니다.
      await client.invalidateQueries({ queryKey: ["circulation"] });
    },
    // 실패하면 서버가 보낸 까닭을 알립니다.
    onError: (e) => void message.error(errorMessage(e, "취소하지 못했습니다.")),
  });

  return (
    <>
      <PageHeader
        label="Log · Holds"
        title="예약"
        description="책이 돌아오면 예약 순서대로 3일 동안 보관합니다. 보관 중인 책은 예약 선반에 두세요."
      />
      <Tabs
        activeKey={status}
        // 받은 key가 탭 목록에 있을 때만 바꿉니다(as 단언 대신 찾아서 좁히기).
        onChange={(key) => setStatus(TABS.find((t) => t.key === key)?.key ?? "active")}
        items={TABS.map((t) => ({ key: t.key, label: t.label }))}
      />
      {/* Table<Reservation>: 표의 각 줄이 예약 한 건임을 알려 render 함수의 r 타입이 정해집니다. */}
      <Table<Reservation>
        rowKey="id"
        loading={list.isPending}
        dataSource={list.data}
        // 한 쪽에 15줄, 쪽 크기 바꾸기는 숨깁니다.
        pagination={{ pageSize: 15, showSizeChanger: false }}
        // 좁은 화면에서는 표가 가로로 스크롤됩니다(최소 860px).
        scroll={{ x: 860 }}
        columns={[
          // render(값, 줄): 첫 인자는 dataIndex 값인데 쓰지 않아 _로 둡니다.
          { title: "책", render: (_, r) => <Link to={`/books/${r.bookId}`}>{r.title}</Link> },
          { title: "이용자", render: (_, r) => `${r.patronName} (${r.cardNo})` },
          {
            title: "예약일",
            dataIndex: "createdAt",
            render: (v: string) => formatDate(v),
            width: 140,
          },
          { title: "상태", render: (_, r) => <ReservationStatusTag reservation={r} />, width: 150 },
          {
            title: "보관",
            width: 200,
            render: (_, r) =>
              // 보관 중이면 어느 복본을 언제까지 보관하는지
              r.status === "ready" && r.readyUntil
                ? `${r.copyId} · ${formatDate(r.readyUntil)}까지`
                : "—",
          },
          // 끝난 예약 탭에서는 "동작" 열을 빼고, 나머지 탭에서만 펼쳐 넣습니다(...: 배열 펼치기).
          ...(status === "closed"
            ? []
            : [
                {
                  title: "동작",
                  width: 100,
                  render: (_: unknown, r: Reservation) => (
                    // Popconfirm: 실수로 누르지 않게 "정말 취소할까요?"를 한 번 묻는 작은 말풍선
                    <Popconfirm
                      title="이 예약을 취소할까요?"
                      okText="취소하기"
                      cancelText="닫기"
                      onConfirm={() => cancel.mutate(r.id)}
                    >
                      <Button
                        size="small"
                        danger
                        // 버튼 글자는 "취소"뿐이라 어느 예약인지 스크린리더가 알 수 있게 이름을 자세히 붙입니다.
                        aria-label={`${r.patronName}님의 「${r.title}」 예약 취소`}
                      >
                        취소
                      </Button>
                    </Popconfirm>
                  ),
                },
              ]),
        ]}
      />
    </>
  );
}
