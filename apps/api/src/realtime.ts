// 실시간 대화(WebSocket, ws). 접속할 때 토큰을 확인하고, 주고받는 메시지는 zod/mini 스키마로 검증한다.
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

export function createHub() {
  const patrons = new Map<string, Set<WebSocket>>();
  const librarians = new Set<WebSocket>();

  function send(socket: WebSocket, event: ServerEvent) {
    if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(event));
  }

  function broadcast(patronId: string, event: ServerEvent) {
    for (const s of patrons.get(patronId) ?? []) send(s, event);
    for (const s of librarians) send(s, event);
  }

  return {
    onMessage(message: Message) {
      broadcast(message.patronId, { type: "message.new", message });
    },
    onThreadRead(patronId: string, by: Role) {
      broadcast(patronId, { type: "thread.read", patronId, by });
    },
    attach(socket: WebSocket, actor: Actor, lib: Library) {
      const bucket =
        actor.role === "librarian" ? librarians : (patrons.get(actor.id) ?? new Set<WebSocket>());
      if (actor.role === "patron") patrons.set(actor.id, bucket);
      bucket.add(socket);
      send(socket, { type: "ready", role: actor.role });
      socket.on("message", async (data) => {
        const event = parseJson(clientEventSchema, String(data));
        if (!event) {
          send(socket, { type: "error", message: "메시지 형식이 맞지 않습니다." });
          return;
        }
        try {
          if (event.type === "ping") send(socket, { type: "pong" });
          if (event.type === "message.send") {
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
        // 마지막 연결이 끊긴 이용자의 빈 묶음은 지워 Map이 계속 커지지 않게 한다.
        if (actor.role === "patron" && bucket.size === 0) patrons.delete(actor.id);
      });
    },
  };
}
