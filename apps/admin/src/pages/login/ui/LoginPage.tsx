import { librarianLoginSchema, type Session } from "@r0/domain";
import { CrtFilters, crtTitle, HudButton, Logo, LOGO_CREDIT, Starfield, TextField } from "@r0/ui";
import { useMutation } from "@tanstack/react-query";
import { type FormEvent, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";

import {
  BackendStatus,
  errorMessage,
  useApi,
  useBackendInfo,
  useCurrentUser,
  useSessions,
} from "@/shared/api";
import { useDocumentTitle } from "@/shared/lib";

import { loginTarget } from "../model/target.ts";
import * as s from "./login.css.ts";

/** 사서 로그인. 공개 데모에서는 '사서로 둘러보기'로 바로 들어간다. */
export function LoginPage() {
  useDocumentTitle("로그인");
  const api = useApi();
  const sessions = useSessions();
  const info = useBackendInfo();
  const user = useCurrentUser();
  const navigate = useNavigate();
  const target = loginTarget(useLocation().state);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const done = (session: Session) => {
    sessions.set(session);
    void navigate(target, { replace: true });
  };
  const login = useMutation({
    mutationFn: (body: { email: string; password: string }) => api.loginLibrarian(body),
    onSuccess: done,
    onError: (e) => setErrors({ form: errorMessage(e, "로그인하지 못했습니다.") }),
  });
  const demo = useMutation({
    mutationFn: () => api.loginDemo("librarian"),
    onSuccess: done,
    onError: (e) => setErrors({ form: errorMessage(e, "데모 입장에 실패했습니다.") }),
  });

  if (user?.role === "librarian") return <Navigate to={target} replace />;

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const parsed = librarianLoginSchema.safeParse({
      email: data.get("email"),
      password: data.get("password"),
    });
    if (!parsed.success) {
      const next: { email?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === "email") next.email ??= "이메일 형식으로 입력하세요.";
        if (issue.path[0] === "password") next.password ??= "비밀번호는 8자 이상입니다.";
      }
      setErrors(next);
      (next.email ? emailRef : passwordRef).current?.focus();
      return;
    }
    setErrors({});
    login.mutate(parsed.data);
  }

  return (
    <>
      <CrtFilters />
      <Starfield />
      <div className={s.shell}>
        <BackendStatus />
        <main id="main" className={s.page}>
          <Logo size={72} title="R0" />
          <h1 className={`${s.title} ${crtTitle}`}>Librarian Console</h1>
          <p className={s.lead}>
            R0 도서관 사서용 화면입니다. 대출·반납, 예약, 장서, 이용자, 대화를 관리합니다.
          </p>
          <div className={s.card}>
            <form className={s.form} onSubmit={submit} noValidate>
              {errors.form ? (
                <p className={s.formError} role="alert">
                  {errors.form}
                </p>
              ) : null}
              <TextField
                ref={emailRef}
                label="이메일"
                name="email"
                type="email"
                autoComplete="username"
                error={errors.email}
                required
              />
              <TextField
                ref={passwordRef}
                label="비밀번호"
                name="password"
                type="password"
                autoComplete="current-password"
                error={errors.password}
                required
              />
              <HudButton type="submit" block disabled={login.isPending}>
                {login.isPending ? "확인 중…" : "로그인"}
              </HudButton>
            </form>
            {info.mode !== "server" ? (
              <div className={s.demo}>
                <p className={s.demoText}>
                  공개 데모는 가상의 사서 계정으로 바로 둘러볼 수 있습니다. 바꾼 내용은 이
                  브라우저에만 남습니다.
                </p>
                <HudButton
                  tone="accent"
                  block
                  onClick={() => demo.mutate()}
                  disabled={demo.isPending}
                >
                  사서로 둘러보기
                </HudButton>
              </div>
            ) : null}
          </div>
          <p className={s.credit}>
            <a href={LOGO_CREDIT.url} rel="noreferrer">
              {LOGO_CREDIT.text}
            </a>
          </p>
        </main>
      </div>
    </>
  );
}
