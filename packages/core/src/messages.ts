// 이용자와 사서의 1:1 대화(DM). 저장한 뒤 hooks.onMessage로 실시간 연결에 알린다.
import {
  type Message,
  messageSchema,
  sendMessageSchema,
  type Thread,
  threadSchema,
} from "@r0/domain";
import * as z from "zod/mini";

import type { Actor, Ctx } from "./context.ts";
import { many, newId, one } from "./db.ts";
import { DomainError } from "./errors.ts";
import { parseInput } from "./validate.ts";

const threadIdRow = z.object({ id: z.string() });

// DB의 snake_case 열을 화면 계약의 camelCase 이름으로 바꿔 꺼냅니다.
const MESSAGE_COLUMNS = `id, patron_id as "patronId", sender, sender_name as "senderName", body,
  image_url as "imageUrl", created_at as "createdAt", read_at as "readAt"`;

export function createMessages(ctx: Ctx) {
  const { db } = ctx;

  // 대화방은 이용자 한 명당 하나입니다. 이용자는 늘 자기 대화, 사서는 대화할 이용자를 골라야 합니다.
  function threadOf(actor: Actor, patronId?: string): string {
    if (actor.role === "patron") return actor.id;
    if (!patronId) throw new DomainError("bad_request", "대화할 이용자를 고르세요.");
    return patronId;
  }

  // 대화 목록: 이용자마다 마지막 글과 읽지 않은 수. join lateral로 이용자마다 "가장 최근 글 하나"를 붙입니다.
  async function threads(): Promise<Thread[]> {
    return many(
      db,
      threadSchema,
      `select p.id as "patronId", p.name as "patronName", p.card_no as "cardNo",
         last.body as "lastBody", last.created_at as "lastAt",
         (select count(*) from messages m where m.patron_id = p.id and m.sender = 'patron' and m.read_at is null) as unread
       from patrons p
       join lateral (
         select case when m.body = '' and m.image_url is not null then '사진' else m.body end as body, m.created_at
         from messages m where m.patron_id = p.id order by m.created_at desc limit 1
       ) last on true
       order by last.created_at desc`,
    );
  }

  async function list(actor: Actor, patronId?: string): Promise<Message[]> {
    const thread = threadOf(actor, patronId);
    return many(
      db,
      messageSchema,
      // 한 대화에서 최대 500개
      `select ${MESSAGE_COLUMNS} from messages where patron_id = $1 order by created_at asc limit 500`,
      [thread],
    );
  }

  async function send(actor: Actor, input: unknown, patronId?: string): Promise<Message> {
    const data = parseInput(sendMessageSchema, input);
    // 글도 사진도 없으면 거절
    if (!data.body && !data.imageUrl)
      throw new DomainError("bad_request", "보낼 내용을 입력하세요.", {
        body: "보낼 내용을 입력하세요.",
      });
    // 사진 주소는 http(s)·데모의 data: 그림·서버 업로드 경로만 받습니다(javascript: 같은 위험한 주소 차단).
    if (
      data.imageUrl &&
      !/^(https?:\/\/|data:image\/(png|jpeg|webp|gif);base64,|\/uploads\/)/.test(data.imageUrl)
    ) {
      throw new DomainError("bad_request", "사진 주소 형식이 맞지 않습니다.");
    }
    const thread = threadOf(actor, patronId);
    const exists = await one(
      db,
      threadIdRow,
      "select id from patrons where id = $1 and role = 'patron'",
      [thread],
    );
    if (!exists) throw new DomainError("not_found", "대화할 이용자를 찾지 못했습니다.");
    // 보낸 시각은 그 대화의 마지막 글보다 늘 늦게 둔다(같은 밀리초에 잇달아 보내도 순서가 정해지게).
    // 시각이 같으면 "마지막 글"·대화 순서가 질의 계획에 따라 흔들렸다.
    const message = await one(
      db,
      messageSchema,
      `insert into messages (id, patron_id, sender, sender_name, body, image_url, created_at)
       values ($1, $2, $3, $4, $5, $6, greatest($7::timestamptz,
         (select max(created_at) + interval '1 millisecond' from messages where patron_id = $2)))
       returning ${MESSAGE_COLUMNS}`,
      [newId(), thread, actor.role, actor.name, data.body, data.imageUrl, ctx.now()],
    );
    if (!message) throw new DomainError("unavailable", "메시지를 저장하지 못했습니다.");
    // ?.(): 훅이 없으면(테스트 등) 부르지 않습니다.
    ctx.hooks.onMessage?.(message);
    return message;
  }

  /** 상대가 보낸 메시지를 읽음으로 표시 */
  async function markRead(actor: Actor, patronId?: string): Promise<{ ok: true }> {
    const thread = threadOf(actor, patronId);
    // 내가 아니라 상대가 보낸 글만 읽음으로 바꿉니다.
    const other = actor.role === "patron" ? "librarian" : "patron";
    await db.query(
      "update messages set read_at = $3 where patron_id = $1 and sender = $2 and read_at is null",
      [thread, other, ctx.now()],
    );
    ctx.hooks.onThreadRead?.(thread, actor.role);
    return { ok: true };
  }

  return { threads, list, send, markRead };
}
