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

interface Realtime {
  connected: boolean;
  send(event: ClientEvent): boolean;
  subscribe(listener: (event: ServerEvent) => void): () => void;
}

const RealtimeContext = createContext<Realtime | null>(null);

/** 사서 콘솔 전체에서 하나의 WebSocket을 나눠 쓴다. 새 메시지가 오면 대화 목록을 새로 읽는다. */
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
  const connection = useRef<RealtimeConnection | null>(null);
  const listeners = useRef(new Set<(event: ServerEvent) => void>());

  const onEvent = useEffectEvent((event: ServerEvent) => {
    if (event.type === "message.new" || event.type === "thread.read") {
      void client.invalidateQueries({ queryKey: keys.threads });
    }
    for (const listener of listeners.current) listener(event);
  });

  useEffect(() => {
    if (!token) return;
    const conn = connectRealtime(info.wsUrl, token, (event) => onEvent(event), setConnected);
    connection.current = conn;
    return () => {
      conn.close();
      connection.current = null;
    };
  }, [token, info.wsUrl]);

  const value = useMemo<Realtime>(
    () => ({
      connected,
      send: (event) => connection.current?.send(event) ?? false,
      subscribe(listener) {
        listeners.current.add(listener);
        return () => listeners.current.delete(listener);
      },
    }),
    [connected],
  );
  return <RealtimeContext value={value}>{children}</RealtimeContext>;
}

export function useRealtime(): Realtime {
  const value = useContext(RealtimeContext);
  if (!value) throw new Error("RealtimeProvider 안에서만 쓸 수 있습니다.");
  return value;
}
