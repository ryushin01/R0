// [파일 설명] 사서 로그인. 공개 데모에서는 "사서로 둘러보기"로 바로 들어갑니다. 로그인하면 보호된 화면에서 넘어왔을 때 그 화면으로 돌아갑니다.
// 로그인 입력 규칙(이메일 형식·비밀번호 길이)은 서버와 같은 스키마로 확인합니다.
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

export function LoginPage() {
  useDocumentTitle("로그인");
  const api = useApi();
  const sessions = useSessions();
  // 서버 모드(server)인지 데모·오프라인인지
  const info = useBackendInfo();
  const user = useCurrentUser();
  const navigate = useNavigate();
  // 로그인한 뒤 돌아갈 곳: 보호된 화면이 location.state.from에 남긴 주소(검증 후), 없으면 대시보드
  const target = loginTarget(useLocation().state);
  // 칸별 오류와 폼 전체 오류
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  // 오류가 난 칸으로 초점을 옮기려고 입력칸을 잡아 둡니다.
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  // 로그인 성공: 세션을 저장하고 돌아갈 화면으로. replace로 로그인 화면을 방문 기록에서 바꿔, 뒤로 가기로 다시 오지 않게 합니다.
  const done = (session: Session) => {
    sessions.set(session);
    void navigate(target, { replace: true });
  };
  // 이메일·비밀번호 로그인
  const login = useMutation({
    mutationFn: (body: { email: string; password: string }) => api.loginLibrarian(body),
    onSuccess: done,
    onError: (e) => setErrors({ form: errorMessage(e, "로그인하지 못했습니다.") }),
  });
  // 데모 사서 계정으로 바로 들어가기
  const demo = useMutation({
    mutationFn: () => api.loginDemo("librarian"),
    onSuccess: done,
    onError: (e) => setErrors({ form: errorMessage(e, "데모 입장에 실패했습니다.") }),
  });

  // 이미 사서로 로그인했으면 이 화면을 건너뜁니다.
  if (user?.role === "librarian") return <Navigate to={target} replace />;

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // FormData: 폼의 name 속성으로 값을 모읍니다(입력칸마다 상태를 두지 않는 비제어 폼).
    const data = new FormData(e.currentTarget);
    const parsed = librarianLoginSchema.safeParse({
      email: data.get("email"),
      password: data.get("password"),
    });
    // 형식이 틀렸으면 칸별 문구를 정하고, 첫 번째로 틀린 칸으로 초점을 옮깁니다.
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
    // 확인을 통과한 값만 서버로 보냅니다.
    login.mutate(parsed.data);
  }

  return (
    <>
      {/* 제목의 CRT 번짐 SVG 필터 정의 */}
      <CrtFilters />
      <Starfield />
      <div className={s.shell}>
        {/* 서버 연결 상태 안내 띠 */}
        <BackendStatus />
        {/* 본문 바로가기의 도착점(id="main") */}
        <main id="main" className={s.page}>
          <Logo size={72} title="R0" />
          {/* crtTitle: 글자 번짐(CRT) 효과 클래스 */}
          <h1 className={`${s.title} ${crtTitle}`}>Librarian Console</h1>
          <p className={s.lead}>
            R0 도서관 사서용 화면입니다. 대출·반납, 예약, 장서, 이용자, 대화를 관리합니다.
          </p>
          <div className={s.card}>
            {/* noValidate: 브라우저 기본 검사 말풍선 대신 우리가 만든 오류 안내를 씁니다. */}
            <form className={s.form} onSubmit={submit} noValidate>
              {/* 폼 전체 오류는 바로 읽히게(role="alert") */}
              {errors.form ? (
                <p className={s.formError} role="alert">
                  {errors.form}
                </p>
              ) : null}
              {/* TextField는 레이블·오류 문구·aria-invalid·aria-describedby 연결을 알아서 해 줍니다. ref는 React 19부터 일반 prop으로 넘깁니다. */}
              <TextField
                ref={emailRef}
                label="이메일"
                name="email"
                type="email"
                // autoComplete: 비밀번호 관리자가 알맞은 값을 채우게 돕습니다(username·current-password).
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
              {/* 요청 중에는 버튼을 꺼 두 번 보내지 않게 합니다. */}
              <HudButton type="submit" block disabled={login.isPending}>
                {login.isPending ? "확인 중…" : "로그인"}
              </HudButton>
            </form>
            {/* 서버에 붙은 운영 모드가 아닐 때만 데모 입장 버튼을 보입니다. */}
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
          {/* 로고 그림의 저작자 표기 */}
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
