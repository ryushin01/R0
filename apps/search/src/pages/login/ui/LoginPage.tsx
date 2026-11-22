import { crtTitle } from "@r0/ui";
import { useNavigate, useSearchParams } from "react-router";

import { useBackendInfo } from "@/shared/api";
import { useDocumentTitle } from "@/shared/lib";

import * as s from "./login.css.ts";
import { LoginForm } from "./LoginForm.tsx";

/** 이용자 로그인. 로그인한 뒤 원래 보던 화면(next)으로 돌아간다. */
export function LoginPage() {
  useDocumentTitle("로그인");
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const info = useBackendInfo();
  const next = params.get("next");
  const target = next && next.startsWith("/") && !next.startsWith("//") ? next : "/my";
  return (
    <div className={s.page}>
      <h1 className={`${s.title} ${crtTitle}`}>Sign In</h1>
      <p className={s.lead}>
        이용증 번호와 비밀번호로 로그인하면 대출 연장과 예약을 할 수 있습니다.
      </p>
      <LoginForm
        showDemo={info.mode !== "server"}
        onDone={() => void navigate(target, { replace: true })}
      />
    </div>
  );
}
