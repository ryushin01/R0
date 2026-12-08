// [파일 설명] 이용자 로그인 폼(이용증 번호 + 비밀번호). 입력을 확인해 오류를 칸에 잇고, 첫 오류 칸으로 초점을 옮깁니다.
// patronLoginSchema: 서버와 함께 쓰는 입력 규칙(zod/mini). 같은 규칙으로 화면과 서버가 검사합니다.
import { patronLoginSchema, type Session } from "@r0/domain";
import { HudButton, TextField } from "@r0/ui";
// useMutation: 서버의 데이터를 바꾸는 요청(로그인·예약 등)을 다루는 훅. 진행 중(isPending)·성공·실패를 알려 줍니다.
import { useMutation } from "@tanstack/react-query";
// useRef: 다시 그려도 유지되는 상자. 여기서는 입력칸 DOM 요소를 담아 초점을 옮기는 데 씁니다.
import { type FormEvent, useRef, useState } from "react";

import { errorMessage, useApi, useSessions } from "@/shared/api";

import * as s from "./login-form.css.ts";

export interface LoginFormProps {
  // 로그인에 성공하면 부를 함수(어디로 갈지는 부모가 정함)
  onDone: () => void;
  // 데모·오프라인일 때 "이용자로 둘러보기" 버튼을 보일지
  showDemo: boolean;
}

export function LoginForm({ onDone, showDemo }: LoginFormProps) {
  const api = useApi();
  const sessions = useSessions();
  // 칸별 오류 문구와 폼 전체 오류(서버 응답)를 한 객체에 담습니다. ?는 "없을 수도 있음"입니다.
  const [errors, setErrors] = useState<{ cardNo?: string; pin?: string; form?: string }>({});
  // React 19부터 ref는 일반 props로 넘길 수 있어, TextField가 forwardRef 없이 이 ref를 input에 붙입니다.
  const cardRef = useRef<HTMLInputElement>(null);
  const pinRef = useRef<HTMLInputElement>(null);

  // 로그인과 데모 입장은 성공하면 똑같이 세션을 저장하고 돌아가므로 함수 하나로 씁니다.
  const enter = (session: Session) => {
    // 세션을 저장하면 로그인 상태를 구독하는 머리글 등이 바로 바뀝니다.
    sessions.set(session);
    onDone();
  };
  // mutationFn: 실제로 서버에 보내는 함수
  const login = useMutation({
    mutationFn: (body: { cardNo: string; pin: string }) => api.loginPatron(body),
    // 성공하면 받은 세션으로 enter를 부릅니다(함수를 그대로 넘김).
    onSuccess: enter,
    // 실패하면 서버가 보낸 한국어 문구(예: 비밀번호가 맞지 않습니다)를 폼 위에 보입니다.
    onError: (e) => setErrors({ form: errorMessage(e, "로그인하지 못했습니다.") }),
  });
  // 공개 데모용 가상 이용자로 바로 들어가기
  const demo = useMutation({
    mutationFn: () => api.loginDemo("patron"),
    onSuccess: enter,
    onError: (e) => setErrors({ form: errorMessage(e, "데모 입장에 실패했습니다.") }),
  });

  // 폼을 제출하면 브라우저 기본 검사 대신 직접 검사합니다(폼에 noValidate).
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // FormData: 폼 안 입력칸의 값을 name으로 꺼냅니다(제어 컴포넌트 없이 값 읽기).
    const data = new FormData(e.currentTarget);
    // safeParse는 예외를 던지지 않고 { success, data | error }를 돌려줍니다.
    const parsed = patronLoginSchema.safeParse({
      cardNo: data.get("cardNo"),
      pin: data.get("pin"),
    });
    // 규칙에 맞지 않으면 칸마다 첫 오류 문구만 고릅니다.
    if (!parsed.success) {
      const next: { cardNo?: string; pin?: string } = {};
      // issue.path[0]은 오류가 난 칸 이름입니다.
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        // 스키마에 한국어 문구가 있으면 그대로, 아니면 기본 안내를 씁니다.
        if (key === "cardNo" && !next.cardNo)
          next.cardNo = issue.message.startsWith("이용증")
            ? issue.message
            : "이용증 번호를 입력하세요.";
        if (key === "pin" && !next.pin)
          next.pin = issue.message.startsWith("비밀번호")
            ? issue.message
            : "비밀번호를 입력하세요.";
      }
      // 오류를 칸 아래에 보이고(aria-invalid·aria-describedby로 연결)
      setErrors(next);
      // 첫 오류 칸으로 초점을 옮겨, 화면 낭독기 사용자도 무엇을 고칠지 바로 알게 합니다(WCAG 3.3.1).
      (next.cardNo ? cardRef : pinRef).current?.focus();
      return;
    }
    // 통과하면 이전 오류를 지우고 로그인 요청을 보냅니다.
    setErrors({});
    login.mutate(parsed.data);
  }

  return (
    <div className={s.wrap}>
      {/* noValidate: 브라우저 기본 말풍선 대신 이 화면의 한국어 오류를 씁니다. 서버 오류가 있으면 폼 설명으로 이어 읽게 합니다. */}
      <form
        className={s.form}
        onSubmit={submit}
        noValidate
        aria-describedby={errors.form ? "login-error" : undefined}
      >
        {/* role="alert": 나타나는 즉시 화면 낭독기가 읽어 줍니다. */}
        {errors.form ? (
          <p id="login-error" className={s.formError} role="alert">
            {errors.form}
          </p>
        ) : null}
        {/* 공통 입력칸: 레이블·도움말·오류를 input과 자동으로 잇습니다. */}
        <TextField
          ref={cardRef}
          label="이용증 번호"
          name="cardNo"
          // inputMode="numeric": 휴대폰에서 숫자 자판을 띄웁니다.
          inputMode="numeric"
          // autoComplete로 비밀번호 관리자가 이 칸을 아이디 칸으로 알아봅니다.
          autoComplete="username"
          hint="숫자 8자리"
          error={errors.cardNo}
          required
        />
        <TextField
          ref={pinRef}
          label="비밀번호"
          name="pin"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          hint="숫자 4~6자리"
          error={errors.pin}
          required
        />
        {/* 보내는 중에는 버튼을 막아 두 번 누르지 않게 하고 글자로도 알려 줍니다. */}
        <HudButton type="submit" block disabled={login.isPending}>
          {login.isPending ? "확인 중…" : "로그인"}
        </HudButton>
      </form>
      {/* 데모·오프라인일 때만 보이는 둘러보기 영역 */}
      {showDemo ? (
        <div className={s.demo}>
          <p className={s.demoText}>
            공개 데모에서는 가상의 이용자 계정으로 바로 들어갈 수 있습니다.
          </p>
          <HudButton tone="accent" block onClick={() => demo.mutate()} disabled={demo.isPending}>
            이용자로 둘러보기
          </HudButton>
        </div>
      ) : null}
    </div>
  );
}
