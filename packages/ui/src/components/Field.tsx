// [파일 설명] 레이블·도움말·오류 문구를 입력칸에 접근성 규칙대로 이어 주는 공통 입력 필드(글 입력·선택 상자·체크박스)
import {
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type SelectHTMLAttributes,
  useId,
} from "react";

import * as s from "./field.css.ts";

interface FieldBase {
  label: ReactNode;
  hint?: ReactNode;
  /** 오류 문구. 있으면 aria-invalid와 aria-describedby로 입력칸에 잇는다. */
  error?: string | null;
}

export type TextFieldProps = FieldBase &
  // ref를 일반 prop으로 받습니다(React 19부터 forwardRef 없이 됨).
  InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> };

// 도움말·오류가 있는 것만 id를 공백으로 이어 aria-describedby 값을 만듭니다. 둘 다 없으면 속성을 빼도록 undefined
function describedBy(hintId: string, errorId: string, hint: unknown, error: unknown) {
  return [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;
}

export function TextField({ label, hint, error, id, className, ...rest }: TextFieldProps) {
  // useId: 화면마다 겹치지 않는 id를 만들어 label의 htmlFor와 입력칸을 잇습니다(id를 넘기면 그것을 씀).
  const auto = useId();
  const inputId = id ?? auto;
  return (
    <div className={[s.field, className].filter(Boolean).join(" ")}>
      {/* htmlFor로 레이블을 입력칸에 연결: 레이블을 눌러도 칸에 초점이 가고, 스크린리더가 칸 이름으로 읽습니다. */}
      <label className={s.label} htmlFor={inputId}>
        {label}
      </label>
      <input
        id={inputId}
        className={s.input}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(`${inputId}-hint`, `${inputId}-error`, hint, error)}
        // 나머지 속성(name·type·value·onChange 등)은 그대로 입력칸에 넘깁니다.
        {...rest}
      />
      {hint ? (
        <span id={`${inputId}-hint`} className={s.hint}>
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={`${inputId}-error`} className={s.error}>
          {error}
        </span>
      ) : null}
    </div>
  );
}

export type SelectFieldProps = FieldBase & SelectHTMLAttributes<HTMLSelectElement>;

export function SelectField({
  label,
  hint,
  error,
  id,
  className,
  children,
  ...rest
}: SelectFieldProps) {
  const auto = useId();
  const selectId = id ?? auto;
  return (
    <div className={[s.field, className].filter(Boolean).join(" ")}>
      <label className={s.label} htmlFor={selectId}>
        {label}
      </label>
      <select
        id={selectId}
        className={s.select}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(`${selectId}-hint`, `${selectId}-error`, hint, error)}
        {...rest}
      >
        {children}
      </select>
      {hint ? (
        <span id={`${selectId}-hint`} className={s.hint}>
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={`${selectId}-error`} className={s.error}>
          {error}
        </span>
      ) : null}
    </div>
  );
}

export function CheckboxField({
  label,
  className,
  ...rest
}: { label: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    // 레이블이 체크박스를 감싸 글자를 눌러도 체크되고, 누를 수 있는 넓이가 커집니다.
    <label className={[s.check, className].filter(Boolean).join(" ")}>
      <input type="checkbox" className={s.checkbox} {...rest} />
      <span>{label}</span>
    </label>
  );
}
