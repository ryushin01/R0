// [파일 설명] 사서 문의(대화): 왼쪽 대화 목록(읽지 않은 수), 오른쪽 대화창. WebSocket으로 실시간 주고받고, 연결이 없으면 HTTP로 보냅니다.
import type { Message, ServerEvent } from "@r0/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Badge, Button, Card, Col, Empty, Input, Row, Tag, Upload } from "antd";
import { type FormEvent, useEffect, useEffectEvent, useRef, useState } from "react";
import { useSearchParams } from "react-router";

import { errorMessage, keys, useApi, useRealtime } from "@/shared/api";
import { formatDate, useDocumentTitle } from "@/shared/lib";
import { CardTitle, PageHeader, SimpleList } from "@/shared/ui";

import * as s from "./messages.css.ts";
import { StreamedBody } from "./StreamedBody.tsx";

// 빈 집합을 한 번만 만들어 두고 같이 씁니다(그릴 때마다 새 Set을 만들면 값이 바뀐 것으로 보임). ReadonlySet은 add 등을 못 하게 막은 타입입니다.
const NO_IDS: ReadonlySet<string> = new Set();

// 보낸 시각 형식(한국 시간 "12. 8. 오후 03:20" 꼴). Intl 객체는 만들 때 비용이 있어 바깥에서 한 번만 만듭니다.
const timeFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function MessagesPage() {
  useDocumentTitle("대화");
  const api = useApi();
  const client = useQueryClient();
  const realtime = useRealtime();
  // 짧은 알림 함수. 대화의 message와 헷갈리지 않게 toast로 이름을 바꿔 꺼냅니다.
  const { message: toast } = App.useApp();
  const [params, setParams] = useSearchParams();
  // 지금 연 대화는 주소(?patron=)에 둡니다(새로 고침·링크 공유에도 남음).
  const patronId = params.get("patron");
  const [text, setText] = useState("");
  // 대화 맨 아래 표시. 새 메시지가 오면 여기까지 스크롤합니다.
  const endRef = useRef<HTMLDivElement>(null);
  // 지금 연 대화에서 실시간으로 도착한 이용자 메시지 id들. 이 글들만 조금씩 나타나게 보입니다.
  // 어느 대화의 목록인지(patronId)도 함께 저장해, 대화를 바꾸면 따로 지우지 않아도 자동으로 비게 합니다.
  const [streamed, setStreamed] = useState<{ patronId: string | null; ids: ReadonlySet<string> }>({
    patronId: null,
    ids: NO_IDS,
  });
  // 다른 대화의 기록이면 빈 집합으로 봅니다(effect로 지우는 대신 그릴 때 계산).
  const streamedIds = streamed.patronId === patronId ? streamed.ids : NO_IDS;
  const threads = useQuery({ queryKey: keys.threads, queryFn: () => api.threads() });
  // 대화를 골랐을 때만(enabled) 그 대화의 메시지를 받습니다.
  const messages = useQuery({
    queryKey: keys.messages(patronId ?? ""),
    queryFn: () => api.threadMessages(patronId ?? ""),
    enabled: Boolean(patronId),
  });
  const current = threads.data?.find((t) => t.patronId === patronId);

  // 실시간 이벤트 처리: 지금 연 대화의 새 메시지를 바로 붙이고 읽음 표시합니다.
  // useEffectEvent라 늘 최신 patronId를 보면서도, 대화를 바꿀 때마다 구독을 다시 하지 않습니다.
  const onServerEvent = useEffectEvent((event: ServerEvent) => {
    // 새 메시지가 아니거나 다른 대화의 것이면 무시
    if (event.type !== "message.new" || event.message.patronId !== patronId) return;
    const { id, sender } = event.message;
    // 이용자가 보낸 글이면 흘려 보이기 목록에 넣고 읽음으로 표시합니다.
    if (sender === "patron") {
      setStreamed((prev) => ({
        patronId,
        // Set은 직접 고치지 않고 새로 만들어 add합니다(React가 바뀐 것을 알아채도록).
        ids: new Set(prev.patronId === patronId ? prev.ids : []).add(id),
      }));
      void api.markThreadRead(patronId);
    }
    // 서버에 다시 묻지 않고 캐시에 바로 붙입니다. 이미 있는 메시지(내가 보낸 글의 메아리 등)면 그대로 둡니다.
    client.setQueryData<Message[]>(keys.messages(patronId), (old = []) =>
      old.some((m) => m.id === id) ? old : [...old, event.message],
    );
  });
  // subscribe는 연결 상태가 바뀔 때만 새로 만들어지므로(Provider의 useMemo) 의존 값으로 넣어도 구독이 자주 풀리지 않습니다.
  const { subscribe } = realtime;
  // subscribe가 돌려주는 "구독 풀기" 함수를 그대로 effect 정리 함수로 씁니다.
  useEffect(() => subscribe((event) => onServerEvent(event)), [subscribe]);

  // 대화를 열면 읽음으로 표시하고 대화 목록(읽지 않은 수)을 새로 받습니다.
  useEffect(() => {
    if (!patronId) return;
    void api
      .markThreadRead(patronId)
      .then(() => client.invalidateQueries({ queryKey: keys.threads }));
  }, [patronId, api, client]);

  // 메시지 수가 바뀌면 맨 아래로 스크롤합니다.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.data?.length]);

  const send = useMutation({
    mutationFn: async (v: { body: string; imageUrl: string | null }) => {
      if (!patronId) throw new Error("대화를 고르세요.");
      // 실시간 연결이 있으면 WebSocket으로(서버가 이벤트로 메시지를 돌려주므로 따로 다시 받을 필요 없음), 없으면 HTTP로 보냅니다.
      if (realtime.send({ type: "message.send", patronId, body: v.body, imageUrl: v.imageUrl }))
        return null;
      return api.sendToPatron(patronId, v.body, v.imageUrl);
    },
    onSuccess: async (m) => {
      setText("");
      // HTTP로 보냈으면(m이 있음) 메시지 목록을 새로 받습니다.
      if (m) await client.invalidateQueries({ queryKey: keys.messages(patronId ?? "") });
    },
    onError: (e) => void toast.error(errorMessage(e, "보내지 못했습니다.")),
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
            // antd 6 styles API로 카드 본문 여백을 없앱니다(목록 버튼이 카드 끝까지 차게).
            styles={{ body: { padding: 0 } }}
          >
            <SimpleList
              loading={threads.isPending}
              items={threads.data}
              itemKey={(t) => t.patronId}
              empty="대화가 없습니다."
              render={(t) => (
                // 대화 하나를 여는 버튼. 네이티브 button이라 키보드(Enter·Space)로도 열립니다.
                <button
                  type="button"
                  className={s.threadButton}
                  // 지금 연 대화를 스크린리더에 알립니다.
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
                      // 숫자만으로는 뜻이 없어 "읽지 않음 n건"으로 읽게 합니다.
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
                {/* role="log" + aria-live="polite": 새 메시지가 붙으면 스크린리더가 읽어 줍니다. */}
                <div className={s.log} role="log" aria-live="polite" aria-label="대화 내용">
                  {messages.data?.map((m) => (
                    // 내 글(사서)은 오른쪽, 이용자 글은 왼쪽
                    <div key={m.id} className={m.sender === "librarian" ? s.mine : s.theirs}>
                      <span className={s.bubble}>
                        {m.imageUrl ? (
                          <img
                            className={s.image}
                            src={m.imageUrl}
                            // 사진의 대체 글자(누가 보낸 사진인지)
                            alt={`${m.senderName}님이 보낸 사진`}
                          />
                        ) : null}
                        {/* 실시간으로 막 도착한 이용자 글만 조금씩 나타납니다. */}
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
                    // 보이는 레이블이 없어 aria-label로 이름을 붙입니다.
                    aria-label="보낼 메시지"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    autoSize={{ minRows: 1, maxRows: 4 }}
                    maxLength={1000}
                    onPressEnter={(e) => {
                      // Enter는 보내기, Shift+Enter는 줄바꿈. 한글 조합 중(isComposing)의 Enter는 글자를 확정하는 키라 보내지 않습니다(마지막 글자가 두 번 가는 버그 방지).
                      if (!e.shiftKey && !e.nativeEvent.isComposing) submit(e);
                    }}
                    placeholder="메시지(Shift+Enter로 줄바꿈)"
                  />
                  <Upload
                    accept="image/png,image/jpeg,image/webp"
                    showUploadList={false}
                    // 사진을 고르면 먼저 올려 주소를 받고, 그 주소로 사진 메시지를 보냅니다.
                    customRequest={({ file, onSuccess }) => {
                      if (!(file instanceof File)) return;
                      void api
                        .upload(file, "chat")
                        .then(({ url }) => send.mutate({ body: "", imageUrl: url }))
                        .then(() => onSuccess?.({}))
                        .catch(
                          (e: unknown) =>
                            void toast.error(errorMessage(e, "사진을 올리지 못했습니다.")),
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
