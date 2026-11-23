import type { Message } from "@r0/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Badge, Button, Card, Col, Empty, Input, Row, Tag, Upload } from "antd";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";

import { ApiError, keys, useApi, useRealtime } from "@/shared/api";
import { formatDate, useDocumentTitle } from "@/shared/lib";
import { CardTitle, PageHeader, SimpleList } from "@/shared/ui";

import * as s from "./messages.css.ts";
import { StreamedBody } from "./StreamedBody.tsx";

const NO_IDS: ReadonlySet<string> = new Set();

const timeFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** 대화: 왼쪽 대화 목록(읽지 않은 수), 오른쪽 대화창. WebSocket으로 실시간 주고받는다. */
export function MessagesPage() {
  useDocumentTitle("대화");
  const api = useApi();
  const client = useQueryClient();
  const realtime = useRealtime();
  const { message: toast } = App.useApp();
  const [params, setParams] = useSearchParams();
  const patronId = params.get("patron");
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  // 지금 연 대화에서 실시간으로 도착한 이용자 메시지. 이 글은 조금씩 나타나게 보인다.
  const [streamed, setStreamed] = useState<{ patronId: string | null; ids: ReadonlySet<string> }>({
    patronId: null,
    ids: NO_IDS,
  });
  const streamedIds = streamed.patronId === patronId ? streamed.ids : NO_IDS;
  const threads = useQuery({ queryKey: keys.threads, queryFn: () => api.threads() });
  const messages = useQuery({
    queryKey: keys.messages(patronId ?? ""),
    queryFn: () => api.threadMessages(patronId ?? ""),
    enabled: Boolean(patronId),
  });
  const current = threads.data?.find((t) => t.patronId === patronId);

  // 실시간: 지금 연 대화의 새 메시지를 바로 붙이고 읽음 표시
  useEffect(
    () =>
      realtime.subscribe((event) => {
        if (event.type !== "message.new" || event.message.patronId !== patronId) return;
        const { id, sender } = event.message;
        if (sender === "patron") {
          setStreamed((prev) => ({
            patronId,
            ids: new Set(prev.patronId === patronId ? prev.ids : []).add(id),
          }));
        }
        client.setQueryData<Message[]>(keys.messages(patronId), (old = []) =>
          old.some((m) => m.id === event.message.id) ? old : [...old, event.message],
        );
        if (event.message.sender === "patron") void api.markThreadRead(patronId);
      }),
    [realtime, patronId, client, api],
  );

  useEffect(() => {
    if (!patronId) return;
    void api
      .markThreadRead(patronId)
      .then(() => client.invalidateQueries({ queryKey: keys.threads }));
  }, [patronId, api, client]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.data?.length]);

  const send = useMutation({
    mutationFn: async (v: { body: string; imageUrl: string | null }) => {
      if (!patronId) throw new Error("대화를 고르세요.");
      // 실시간 연결이 있으면 WebSocket으로, 없으면 HTTP로 보낸다.
      if (realtime.send({ type: "message.send", patronId, body: v.body, imageUrl: v.imageUrl }))
        return null;
      return api.sendToPatron(patronId, v.body, v.imageUrl);
    },
    onSuccess: async (m) => {
      setText("");
      if (m) await client.invalidateQueries({ queryKey: keys.messages(patronId ?? "") });
    },
    onError: (e) => void toast.error(e instanceof ApiError ? e.message : "보내지 못했습니다."),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (text.trim()) send.mutate({ body: text.trim(), imageUrl: null });
  }

  return (
    <>
      <PageHeader
        label={`Channel · ${realtime.connected ? "Online" : "Offline"}`}
        title="대화"
        description="이용자 앱의 1:1 문의입니다. 데모에서는 이용자가 잠시 뒤 자동으로 답합니다."
        extra={
          <Tag color={realtime.connected ? "success" : "default"}>
            {realtime.connected ? "실시간 연결됨" : "연결 중"}
          </Tag>
        }
      />
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={8}>
          <Card
            title={<CardTitle>대화 목록</CardTitle>}
            variant="outlined"
            styles={{ body: { padding: 0 } }}
          >
            <SimpleList
              loading={threads.isPending}
              items={threads.data}
              itemKey={(t) => t.patronId}
              empty="대화가 없습니다."
              render={(t) => (
                <button
                  type="button"
                  className={s.threadButton}
                  aria-current={t.patronId === patronId ? "true" : undefined}
                  onClick={() => setParams({ patron: t.patronId })}
                >
                  <span className={s.threadName}>
                    {t.patronName} <span className={s.muted}>{t.cardNo}</span>
                  </span>
                  <span className={s.threadLast}>{t.lastBody}</span>
                  <span className={s.muted}>{formatDate(t.lastAt)}</span>
                  {t.unread > 0 ? (
                    <Badge
                      count={t.unread}
                      className={s.badge}
                      aria-label={`읽지 않음 ${t.unread}건`}
                    />
                  ) : null}
                </button>
              )}
            />
          </Card>
        </Col>
        <Col xs={24} lg={16}>
          <Card
            title={
              <CardTitle>
                {current ? `${current.patronName}님과의 대화` : "대화를 고르세요"}
              </CardTitle>
            }
            variant="outlined"
          >
            {!patronId ? (
              <Empty description="왼쪽 목록에서 대화를 고르세요." />
            ) : (
              <>
                <div className={s.log} role="log" aria-live="polite" aria-label="대화 내용">
                  {messages.data?.map((m) => (
                    <div key={m.id} className={m.sender === "librarian" ? s.mine : s.theirs}>
                      <span className={s.bubble}>
                        {m.imageUrl ? (
                          <img
                            className={s.image}
                            src={m.imageUrl}
                            alt={`${m.senderName}님이 보낸 사진`}
                          />
                        ) : null}
                        <StreamedBody text={m.body} streaming={streamedIds.has(m.id)} />
                      </span>
                      <span className={s.meta}>
                        {m.senderName} · {timeFormat.format(new Date(m.createdAt))}
                        {m.sender === "librarian" && m.readAt ? " · 읽음" : ""}
                      </span>
                    </div>
                  ))}
                  <div ref={endRef} />
                </div>
                <form className={s.composer} onSubmit={submit}>
                  <Input.TextArea
                    aria-label="보낼 메시지"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    autoSize={{ minRows: 1, maxRows: 4 }}
                    maxLength={1000}
                    onPressEnter={(e) => {
                      if (!e.shiftKey && !e.nativeEvent.isComposing) submit(e);
                    }}
                    placeholder="메시지(Shift+Enter로 줄바꿈)"
                  />
                  <Upload
                    accept="image/png,image/jpeg,image/webp"
                    showUploadList={false}
                    customRequest={({ file, onSuccess }) => {
                      if (!(file instanceof File)) return;
                      void api
                        .upload(file, "chat")
                        .then(({ url }) => send.mutate({ body: "", imageUrl: url }))
                        .then(() => onSuccess?.({}))
                        .catch(
                          (e: unknown) =>
                            void toast.error(
                              e instanceof ApiError ? e.message : "사진을 올리지 못했습니다.",
                            ),
                        );
                    }}
                  >
                    <Button aria-label="사진 보내기">사진</Button>
                  </Upload>
                  <Button type="primary" htmlType="submit" loading={send.isPending}>
                    보내기
                  </Button>
                </form>
              </>
            )}
          </Card>
        </Col>
      </Row>
    </>
  );
}
