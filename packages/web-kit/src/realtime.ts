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
  let attempt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function open() {
    socket = new WebSocket(`${wsUrl}?token=${encodeURIComponent(token)}`);
    socket.addEventListener("open", () => {
      attempt = 0;
      onStatus?.(true);
    });
    socket.addEventListener("message", (e) => {
      const event = parseJson(serverEventSchema, String(e.data));
      if (event) onEvent(event);
    });
    socket.addEventListener("close", (e) => {
      onStatus?.(false);
      if (closed || e.code === 4401) return;
      attempt += 1;
      timer = setTimeout(open, Math.min(15_000, 500 * 2 ** attempt));
    });
  }
  open();

  return {
    send(event) {
      if (socket?.readyState !== WebSocket.OPEN) return false;
      socket.send(JSON.stringify(event));
      return true;
    },
    close() {
      closed = true;
      clearTimeout(timer);
      socket?.close();
    },
  };
}
