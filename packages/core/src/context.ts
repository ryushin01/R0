// 업무 함수가 함께 받는 문맥: DB, 시계, 토큰 발급기, 바깥으로 알리는 훅.
import type { Message, Role } from "@r0/domain";

import type { TokenIssuer } from "./auth.ts";
import type { Db } from "./db.ts";

// 요청한 사람(토큰에서 읽은 id·역할·이름)
export interface Actor {
  id: string;
  role: Role;
  name: string;
}

export interface ReservationReadyNotice {
  // 푸시를 보낼 기기를 찾는 데 씁니다.
  patronId: string;
  patronName: string;
  email: string;
  title: string;
  readyUntil: Date;
}

/** 서버는 WebSocket·메일로, 데모는 MSW WebSocket으로 이어 붙인다. 없으면 아무것도 하지 않는다. */
export interface Hooks {
  onMessage?(message: Message): void;
  onThreadRead?(patronId: string, by: Role): void;
  onReservationReady?(notice: ReservationReadyNotice): void | Promise<void>;
}

export interface Ctx {
  db: Db;
  // 지금 시각을 함수로 받아, 테스트에서 시각을 원하는 날로 고정할 수 있습니다.
  now: () => Date;
  tokens: TokenIssuer;
  hooks: Hooks;
  /** 데모 입장(사서로·이용자로 둘러보기)을 허용할지 */
  demo: boolean;
}
