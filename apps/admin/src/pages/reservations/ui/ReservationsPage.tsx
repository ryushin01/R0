import type { Reservation } from "@r0/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Popconfirm, Table, Tabs } from "antd";
import { useState } from "react";
import { Link } from "react-router";

import { ApiError, keys, useApi } from "@/shared/api";
import { formatDate, useDocumentTitle } from "@/shared/lib";
import { PageHeader, ReservationStatusTag } from "@/shared/ui";

const TABS = [
  { key: "active", label: "진행 중" },
  { key: "ready", label: "보관 중(찾아갈 책)" },
  { key: "closed", label: "끝난 예약" },
] as const;

/** 예약: 대기·보관 중·끝난 예약. 보관 기한이 지나면 자동으로 다음 사람에게 넘어간다. */
export function ReservationsPage() {
  useDocumentTitle("예약");
  const api = useApi();
  const client = useQueryClient();
  const { message } = App.useApp();
  const [status, setStatus] = useState<(typeof TABS)[number]["key"]>("active");
  const list = useQuery({
    queryKey: keys.reservations(status),
    queryFn: () => api.reservations(status),
  });
  const cancel = useMutation({
    mutationFn: (id: string) => api.adminCancelReservation(id),
    onSuccess: async (r) => {
      void message.success(`${r.patronName}님의 「${r.title}」 예약을 취소했습니다.`);
      await client.invalidateQueries({ queryKey: ["circulation"] });
    },
    onError: (e) => void message.error(e instanceof ApiError ? e.message : "취소하지 못했습니다."),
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
        onChange={(key) => setStatus(TABS.find((t) => t.key === key)?.key ?? "active")}
        items={TABS.map((t) => ({ key: t.key, label: t.label }))}
      />
      <Table<Reservation>
        rowKey="id"
        loading={list.isPending}
        dataSource={list.data}
        pagination={{ pageSize: 15, showSizeChanger: false }}
        scroll={{ x: 860 }}
        columns={[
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
              r.status === "ready" && r.readyUntil
                ? `${r.copyId} · ${formatDate(r.readyUntil)}까지`
                : "—",
          },
          ...(status === "closed"
            ? []
            : [
                {
                  title: "동작",
                  width: 100,
                  render: (_: unknown, r: Reservation) => (
                    <Popconfirm
                      title="이 예약을 취소할까요?"
                      okText="취소하기"
                      cancelText="닫기"
                      onConfirm={() => cancel.mutate(r.id)}
                    >
                      <Button
                        size="small"
                        danger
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
