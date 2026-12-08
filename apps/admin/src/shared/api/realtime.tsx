// [파일 설명] 실시간 연결(WebSocket)을 사서 콘솔 전체에 나눠 주는 Context. 새 메시지가 오면 대화 목록을 새로 읽고, 화면들은 subscribe로 이벤트를 받습니다.
// 클라이언트↔서버가 주고받는 실시간 메시지 타입(서버와 같은 계약)
import type { ClientEvent, ServerEvent } from "@r0/domain";
import { connectRealtime, type RealtimeConnection, useBackend } from "@r0/web-kit";
import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from "react";

import { keys } from "./keys.ts";

// 화면이 쓸 수 있는 것: 연결 여부, 보내기, 받기 구독(구독을 풀 함수를 돌려줌)
interface Realtime {
  connected: boolean;
  send(event: ClientEvent): boolean;
  subscribe(listener: (event: ServerEvent) => void): () => void;
}

// Context 기본값 null: Provider 밖에서 쓰면 아래 useRealtime이 알려 줍니다.
const RealtimeContext = createContext<Realtime | null>(null);

// 사서 콘솔 전체에서 하나의 WebSocket을 나눠 씁니다. 화면마다 따로 연결하지 않아 서버 부담이 적습니다.
export function RealtimeProvider({
  token,
  children,
}: {
  token: string | null;
  children: ReactNode;
}) {
  const { info } = useBackend();
  const client = useQueryClient();
  const [connected, setConnected] = useState(false);
  // 연결 객체는 화면에 그릴 값이 아니라서 state가 아닌 ref에 둡니다(바뀌어도 다시 그리지 않음).
  const connection = useRef<RealtimeConnection | null>(null);
  // 이벤트를 받을 화면들의 함수 모음(Set: 같은 함수는 한 번만)
  const listeners = useRef(new Set<(event: ServerEvent) => void>());

  // useEffectEvent(React 19.2): effect 안에서 부르지만 effect의 의존 값은 아닌 함수. 늘 최신 값을 보면서도, 이 함수가 바뀌어도 연결을 다시 맺지 않습니다.
  const onEvent = useEffectEvent((event: ServerEvent) => {
    // 새 메시지·읽음 표시가 오면 대화 목록(읽지 않은 수)을 다시 받습니다.
    if (event.type === "message.new" || event.type === "thread.read") {
      void client.invalidateQueries({ queryKey: keys.threads });
    }
    for (const listener of listeners.current) listener(event);
  });

  useEffect(() => {
    if (!token) return;
    // 연결이 바뀌면(열림·닫힘) setConnected로 화면에 알립니다.
    const conn = connectRealtime(info.wsUrl, token, (event) => onEvent(event), setConnected);
    connection.current = conn;
    // 정리 함수: 토큰·주소가 바뀌거나 화면을 떠나면 연결을 닫습니다.
    return () => {
      conn.close();
      connection.current = null;
    };
    // 토큰·주소가 바뀔 때만 다시 연결합니다. onEvent는 useEffectEvent라 여기 넣지 않습니다.
  }, [token, info.wsUrl]);

  // useMemo로 값을 고정해, 연결 상태가 바뀔 때만 새 객체를 만듭니다. 그렇지 않으면 그릴 때마다 새 객체가 되어 구독한 화면이 매번 다시 구독합니다.
  const value = useMemo<Realtime>(
    () => ({
      connected,
      // 연결이 없으면 보내지 못했다고(false) 알립니다.
      send: (event) => connection.current?.send(event) ?? false,
      subscribe(listener) {
        listeners.current.add(listener);
        // 구독을 풀 함수를 돌려줍니다(effect 정리 함수로 바로 쓸 수 있게).
        return () => listeners.current.delete(listener);
      },
    }),
    [connected],
  );
  // React 19부터는 <Context.Provider> 대신 <Context>를 바로 Provider로 씁니다.
  return <RealtimeContext value={value}>{children}</RealtimeContext>;
}

// 실시간 연결을 꺼내 쓰는 훅. Provider 밖에서 부르면 실수를 바로 알 수 있게 오류를 던집니다.
export function useRealtime(): Realtime {
  const value = useContext(RealtimeContext);
  if (!value) throw new Error("RealtimeProvider 안에서만 쓸 수 있습니다.");
  return value;
}
