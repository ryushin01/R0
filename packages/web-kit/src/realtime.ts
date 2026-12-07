// 실시간 대화 연결. 서버가 보낸 이벤트는 zod/mini로 검증하고, 끊기면 점점 늘어나는 간격으로 다시 붙는다.
import { type ClientEvent, parseJson, type ServerEvent, serverEventSchema } from "@r0/domain";

export interface RealtimeConnection {
  send(event: ClientEvent): boolean;
  close(): void;
}

export function connectRealtime(
  wsUrl: string,
  token: string,
  onEvent: (event: ServerEvent) => void,
  onStatus?: (connected: boolean) => void,
): RealtimeConnection {
  let socket: WebSocket | null = null;
  let closed = false;
  // 몇 번째 다시 붙기인지(간격 계산용)
  let attempt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function open() {
    // 브라우저 WebSocket은 머리글을 붙일 수 없어 토큰을 주소에 넣습니다(encodeURIComponent로 특수 문자 처리).
    socket = new WebSocket(`${wsUrl}?token=${encodeURIComponent(token)}`);
    socket.addEventListener("open", () => {
      // 붙으면 다시 붙기 횟수를 0으로
      attempt = 0;
      onStatus?.(true);
    });
    socket.addEventListener("message", (e) => {
      const event = parseJson(serverEventSchema, String(e.data));
      if (event) onEvent(event);
    });
    socket.addEventListener("close", (e) => {
      onStatus?.(false);
      // 우리가 닫았거나, 서버가 "로그인 필요"(4401)로 닫았으면 다시 붙지 않습니다.
      if (closed || e.code === 4401) return;
      attempt += 1;
      // 지수 백오프: 1초, 2초, 4초…로 늘리되 최대 15초. 서버가 다시 켜질 때 모두가 한꺼번에 몰려 붙지 않게 합니다.
      timer = setTimeout(open, Math.min(15_000, 500 * 2 ** attempt));
    });
  }
  open();

  return {
    send(event) {
      // 열려 있을 때만 보내고, 아니면 false로 알려 HTTP로 보내게 합니다.
      if (socket?.readyState !== WebSocket.OPEN) return false;
      socket.send(JSON.stringify(event));
      return true;
    },
    close() {
      // 닫았다고 표시해 close 이벤트에서 다시 붙지 않게 하고, 대기 중인 다시 붙기도 취소합니다.
      closed = true;
      clearTimeout(timer);
      socket?.close();
    },
  };
}
