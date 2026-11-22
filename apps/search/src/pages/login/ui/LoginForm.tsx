import { patronLoginSchema } from "@r0/domain";
import { HudButton, TextField } from "@r0/ui";
import { useMutation } from "@tanstack/react-query";
import { type FormEvent, useRef, useState } from "react";

import { ApiError, useApi, useSessions } from "@/shared/api";

import * as s from "./login-form.css.ts";

export interface LoginFormProps {
  onDone: () => void;
  /** 데모·오프라인일 때 '이용자로 둘러보기' 버튼을 보인다. */
  showDemo: boolean;
}

/** 이용자 로그인(이용증 번호 + 비밀번호). 오류는 칸에 잇고 첫 오류 칸으로 초점을 옮긴다. */
export function LoginForm({ onDone, showDemo }: LoginFormProps) {
  const api = useApi();
  const sessions = useSessions();
  const [errors, setErrors] = useState<{ cardNo?: string; pin?: string; form?: string }>({});
  const cardRef = useRef<HTMLInputElement>(null);
  const pinRef = useRef<HTMLInputElement>(null);

  const login = useMutation({
    mutationFn: (body: { cardNo: string; pin: string }) => api.loginPatron(body),
    onSuccess: (session) => {
      sessions.set(session);
      onDone();
    },
    onError: (e) =>
      setErrors({ form: e instanceof ApiError ? e.message : "로그인하지 못했습니다." }),
  });
  const demo = useMutation({
    mutationFn: () => api.loginDemo("patron"),
    onSuccess: (session) => {
      sessions.set(session);
      onDone();
    },
    onError: (e) =>
      setErrors({ form: e instanceof ApiError ? e.message : "데모 입장에 실패했습니다." }),
  });

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const parsed = patronLoginSchema.safeParse({
      cardNo: data.get("cardNo"),
      pin: data.get("pin"),
    });
    if (!parsed.success) {
      const next: { cardNo?: string; pin?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "cardNo" && !next.cardNo)
          next.cardNo = issue.message.startsWith("이용증")
            ? issue.message
            : "이용증 번호를 입력하세요.";
        if (key === "pin" && !next.pin)
          next.pin = issue.message.startsWith("비밀번호")
            ? issue.message
            : "비밀번호를 입력하세요.";
      }
      setErrors(next);
      (next.cardNo ? cardRef : pinRef).current?.focus();
      return;
    }
    setErrors({});
    login.mutate(parsed.data);
  }

  return (
    <div className={s.wrap}>
      <form
        className={s.form}
        onSubmit={submit}
        noValidate
        aria-describedby={errors.form ? "login-error" : undefined}
      >
        {errors.form ? (
          <p id="login-error" className={s.formError} role="alert">
            {errors.form}
          </p>
        ) : null}
        <TextField
          ref={cardRef}
          label="이용증 번호"
          name="cardNo"
          inputMode="numeric"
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
        <HudButton type="submit" block disabled={login.isPending}>
          {login.isPending ? "확인 중…" : "로그인"}
        </HudButton>
      </form>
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
