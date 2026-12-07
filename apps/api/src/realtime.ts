// [파일 설명] 실시간 대화(WebSocket, ws 라이브러리). 접속할 때 토큰을 확인하고(app.ts), 주고받는 메시지는 zod/mini 스키마로 검증합니다.
import type { Actor, Library } from "@r0/core";
import { DomainError } from "@r0/core";
import {
  clientEventSchema,
  type Message,
  parseJson,
  type Role,
  type ServerEvent,
} from "@r0/domain";
import type { WebSocket } from "ws";

// 연결 모음(허브). 이용자는 자기 id별로(휴대폰·웹 등 여러 연결 가능), 사서는 한 묶음으로 둡니다.
export function createHub() {
  const patrons = new Map<string, Set<WebSocket>>();
  const librarians = new Set<WebSocket>();

  function send(socket: WebSocket, event: ServerEvent) {
    // 열린 연결에만 보냅니다(닫히는 중인 연결에 보내면 오류).
    if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(event));
  }

  // 한 대화의 소식은 그 이용자의 모든 연결과 모든 사서에게 갑니다.
  function broadcast(patronId: string, event: ServerEvent) {
    for (const s of patrons.get(patronId) ?? []) send(s, event);
    for (const s of librarians) send(s, event);
  }

  return {
    // core가 새 메시지를 저장하면 hooks로 이 함수를 부릅니다.
    onMessage(message: Message) {
      broadcast(message.patronId, { type: "message.new", message });
    },
    onThreadRead(patronId: string, by: Role) {
      broadcast(patronId, { type: "thread.read", patronId, by });
    },
    // 새 연결을 허브에 넣고 메시지를 처리합니다.
    attach(socket: WebSocket, actor: Actor, lib: Library) {
      // 이용자 묶음이 없으면 새로 만들어 Map에 넣습니다.
      const bucket =
        actor.role === "librarian" ? librarians : (patrons.get(actor.id) ?? new Set<WebSocket>());
      if (actor.role === "patron") patrons.set(actor.id, bucket);
      bucket.add(socket);
      // 연결 확인 신호(앱·웹이 "연결됨"을 표시)
      send(socket, { type: "ready", role: actor.role });
      socket.on("message", async (data) => {
        // 받은 글을 JSON으로 읽고 스키마로 확인합니다. 틀리면 null
        const event = parseJson(clientEventSchema, String(data));
        if (!event) {
          send(socket, { type: "error", message: "메시지 형식이 맞지 않습니다." });
          return;
        }
        try {
          // 연결 유지용 ping에는 pong으로 답합니다.
          if (event.type === "ping") send(socket, { type: "pong" });
          if (event.type === "message.send") {
            // 저장은 core가 하고, 저장되면 hooks → onMessage로 모두에게 퍼집니다.
            await lib.messages.send(
              actor,
              { body: event.body, imageUrl: event.imageUrl },
              event.patronId,
            );
          }
          if (event.type === "thread.read") await lib.messages.markRead(actor, event.patronId);
        } catch (error) {
          send(socket, {
            type: "error",
            message: error instanceof DomainError ? error.message : "보내지 못했습니다.",
          });
        }
      });
      socket.on("close", () => {
        bucket.delete(socket);
        // 마지막 연결이 끊긴 이용자의 빈 묶음은 지워 Map이 계속 커지지 않게 합니다.
        if (actor.role === "patron" && bucket.size === 0) patrons.delete(actor.id);
      });
    },
  };
}
