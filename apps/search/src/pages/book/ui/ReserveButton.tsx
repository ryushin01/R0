// [파일 설명] 예약하기 버튼. 모두 대출 중일 때만 보이고, 로그인하지 않았으면 로그인 화면으로 안내했다가 돌아오게 합니다.
import type { BookDetail } from "@r0/domain";
// HudButton은 <button> 컴포넌트, hudButton은 같은 모양을 링크에 붙이는 클래스 함수입니다.
import { HudButton, hudButton } from "@r0/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
// useLocation: 지금 주소 정보(경로 등)를 읽습니다. 로그인 뒤 이 책으로 돌아오는 데 씁니다.
import { Link, useLocation } from "react-router";

import { errorMessage, keys, useApi, useCurrentUser } from "@/shared/api";

export function ReserveButton({ book }: { book: BookDetail }) {
  const api = useApi();
  const user = useCurrentUser();
  const location = useLocation();
  const client = useQueryClient();
  const [message, setMessage] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: () => api.reserve(book.id),
    // 서버가 돌려준 예약(r)에는 대기 순번이 들어 있습니다.
    onSuccess: async (r) => {
      setMessage(`예약했습니다. 대기 ${r.position ?? 1}번째입니다. 책이 돌아오면 알려 드려요.`);
      // 이 책의 대기 인원과 내 서재 목록이 바뀌었으니 두 캐시를 새로 받습니다.
      await client.invalidateQueries({ queryKey: keys.book(book.id) });
      await client.invalidateQueries({ queryKey: keys.me });
    },
    onError: (e) => setMessage(errorMessage(e, "예약하지 못했습니다.")),
  });

  // 훅은 모두 부른 뒤에 조건으로 걸러야 합니다. 서가에 책이 있으면(바로 빌리면 됨) 또는 복본이 없으면 버튼을 그리지 않습니다.
  if (book.availableCopies > 0 || book.totalCopies === 0) return null;
  // 로그인하지 않았으면 예약 대신 로그인 링크. 지금 경로를 next로 넘겨 로그인 뒤 돌아옵니다.
  if (!user) {
    return (
      <Link
        className={hudButton({ tone: "accent" })}
        // encodeURIComponent: 경로 안 "/" 같은 글자를 주소의 값으로 안전하게 바꿉니다.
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
        // 보내는 중이거나 이미 예약했으면 다시 누를 수 없습니다.
        disabled={mutation.isPending || mutation.isSuccess}
      >
        {mutation.isSuccess ? "예약됨" : "예약하기"}
      </HudButton>
      {/* 결과 안내. 높이를 미리 잡아 문구가 나타날 때 아래 내용이 밀리지 않게 합니다(레이아웃 이동 방지). */}
      <p role="status" style={{ minHeight: "1.6em", marginTop: "10px" }}>
        {message}
      </p>
    </div>
  );
}
