// [파일 설명] 이용자 로그인 화면. 로그인한 뒤 원래 보던 화면(주소의 ?next=)으로 돌아갑니다.
import { crtTitle } from "@r0/ui";
// useSearchParams: 주소의 ?뒤 값을 읽고 바꾸는 훅
import { useNavigate, useSearchParams } from "react-router";

import { useBackendInfo } from "@/shared/api";
import { useDocumentTitle } from "@/shared/lib";

import * as s from "./login.css.ts";
import { LoginForm } from "./LoginForm.tsx";

export function LoginPage() {
  useDocumentTitle("로그인");
  // 배열 구조 분해로 첫 번째 값(읽기용 params)만 꺼냅니다.
  const [params] = useSearchParams();
  const navigate = useNavigate();
  // 지금 서버에 붙었는지(server), 데모인지(demo), 오프라인 대체인지(fallback)
  const info = useBackendInfo();
  // 예약하기처럼 로그인이 필요한 화면에서 넘어오면 ?next=/books/… 가 붙어 있습니다.
  const next = params.get("next");
  // 보안: "/"로 시작하는 이 사이트 안 경로만 받습니다. "//evil.com"은 다른 사이트 주소라 막습니다(열린 리디렉션 방지). 없으면 내 서재로.
  const target = next && next.startsWith("/") && !next.startsWith("//") ? next : "/my";
  return (
    <div className={s.page}>
      <h1 className={`${s.title} ${crtTitle}`}>Sign In</h1>
      <p className={s.lead}>
        이용증 번호와 비밀번호로 로그인하면 대출 연장과 예약을 할 수 있습니다.
      </p>
      <LoginForm
        // 공개 데모·오프라인일 때만 "이용자로 둘러보기" 버튼을 보입니다(운영 서버에서는 숨김).
        showDemo={info.mode !== "server"}
        // replace: 로그인 화면을 방문 기록에서 바꿔치기해, 뒤로 가기를 눌러도 로그인 화면으로 돌아오지 않게 합니다.
        onDone={() => void navigate(target, { replace: true })}
      />
    </div>
  );
}
