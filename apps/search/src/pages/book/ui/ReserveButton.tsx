import type { BookDetail } from "@r0/domain";
import { HudButton, hudButton } from "@r0/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useLocation } from "react-router";

import { ApiError, keys, useApi, useCurrentUser } from "@/shared/api";

/** 예약하기. 모두 대출 중일 때만 보이고, 로그인하지 않았으면 로그인으로 안내한다. */
export function ReserveButton({ book }: { book: BookDetail }) {
  const api = useApi();
  const user = useCurrentUser();
  const location = useLocation();
  const client = useQueryClient();
  const [message, setMessage] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: () => api.reserve(book.id),
    onSuccess: async (r) => {
      setMessage(`예약했습니다. 대기 ${r.position ?? 1}번째입니다. 책이 돌아오면 알려 드려요.`);
      await client.invalidateQueries({ queryKey: keys.book(book.id) });
      await client.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (e) => setMessage(e instanceof ApiError ? e.message : "예약하지 못했습니다."),
  });

  if (book.availableCopies > 0 || book.totalCopies === 0) return null;
  if (!user) {
    return (
      <Link
        className={hudButton({ tone: "accent" })}
        to={`/login?next=${encodeURIComponent(location.pathname)}`}
      >
        로그인하고 예약하기
      </Link>
    );
  }
  return (
    <div>
      <HudButton
        tone="accent"
        onClick={() => mutation.mutate()}
        disabled={mutation.isPending || mutation.isSuccess}
      >
        {mutation.isSuccess ? "예약됨" : "예약하기"}
      </HudButton>
      <p role="status" style={{ minHeight: "1.6em", marginTop: "10px" }}>
        {message}
      </p>
    </div>
  );
}
