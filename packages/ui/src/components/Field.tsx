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
  InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> };

function describedBy(hintId: string, errorId: string, hint: unknown, error: unknown) {
  return [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;
}

export function TextField({ label, hint, error, id, className, ...rest }: TextFieldProps) {
  const auto = useId();
  const inputId = id ?? auto;
  return (
    <div className={[s.field, className].filter(Boolean).join(" ")}>
      <label className={s.label} htmlFor={inputId}>
        {label}
      </label>
      <input
        id={inputId}
        className={s.input}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(`${inputId}-hint`, `${inputId}-error`, hint, error)}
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
        className={s.input}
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
    <label className={[s.check, className].filter(Boolean).join(" ")}>
      <input type="checkbox" className={s.checkbox} {...rest} />
      <span>{label}</span>
    </label>
  );
}
