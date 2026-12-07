import { KDC_CLASSES, kindLabels, KINDS, type Sort, SORTS } from "@r0/domain";
import { CheckboxField, HudButton, SelectField } from "@r0/ui";
import { type FormEvent, useRef, useState } from "react";

import { readState, type SearchState, SORT_LABELS } from "../model/state.ts";
import * as s from "./filters.css.ts";

export interface FilterPanelProps {
  state: SearchState;
  facets:
    | {
        kdc: { code: string; count: number }[];
        decades: { decade: number; count: number }[];
        categories: { name: string; count: number }[];
      }
    | undefined;
  onChange: (next: SearchState) => void;
}

/** 자료 유형·분야(장르)·분류·출판 연도·대출 가능·정렬 필터. 바꾸면 바로 결과가 바뀐다(연도는 적용 버튼). */
export function FilterPanel({ state, facets, onChange }: FilterPanelProps) {
  const [yearFrom, setYearFrom] = useState(state.yearFrom);
  const [yearTo, setYearTo] = useState(state.yearTo);
  const [yearError, setYearError] = useState<string | null>(null);
  const fromRef = useRef<HTMLInputElement>(null);
  const toRef = useRef<HTMLInputElement>(null);
  const count = (code: string) => facets?.kdc.find((k) => k.code === code)?.count ?? 0;
  const set = (patch: Partial<SearchState>) => onChange({ ...state, ...patch, page: 1 });

  function applyYears(e: FormEvent) {
    e.preventDefault();
    const from = yearFrom.trim();
    const to = yearTo.trim();
    const valid = (v: string) => v === "" || /^\d{4}$/.test(v);
    if (!valid(from) || !valid(to)) {
      setYearError("연도는 네 자리 숫자로 적어 주세요.");
      (valid(from) ? toRef : fromRef).current?.focus();
      return;
    }
    if (from && to && Number(from) > Number(to)) {
      setYearError("시작 연도가 끝 연도보다 늦습니다.");
      fromRef.current?.focus();
      return;
    }
    setYearError(null);
    set({ yearFrom: from, yearTo: to });
  }

  return (
    <div className={s.panel}>
      <SelectField
        label="자료 유형"
        value={state.kind}
        onChange={(e) => set({ kind: KINDS.find((k) => k === e.target.value) ?? "" })}
      >
        <option value="">전체(도서·음반)</option>
        {KINDS.map((k) => (
          <option key={k} value={k}>
            {kindLabels(k).item}
          </option>
        ))}
      </SelectField>

      <SelectField
        label="분야(장르)"
        value={state.category}
        onChange={(e) => set({ category: e.target.value })}
      >
        <option value="">전체 분야</option>
        {/* 고른 분야가 지금 결과에 없어도 선택지에 남겨 둔다 */}
        {state.category && !facets?.categories.some((c) => c.name === state.category) ? (
          <option value={state.category}>{state.category} (0)</option>
        ) : null}
        {(facets?.categories ?? []).map((c) => (
          <option key={c.name} value={c.name}>
            {c.name} ({c.count})
          </option>
        ))}
      </SelectField>

      <fieldset className={s.fieldset}>
        <legend className={s.legend}>분류(KDC)</legend>
        <div className={s.checks}>
          {KDC_CLASSES.map((k) => (
            <CheckboxField
              key={k.code}
              name="kdc"
              value={k.code}
              checked={state.kdc.includes(k.code)}
              onChange={(e) =>
                set({
                  kdc: e.target.checked
                    ? [...state.kdc, k.code]
                    : state.kdc.filter((c) => c !== k.code),
                })
              }
              label={
                <>
                  {k.code} {k.name} <span className={s.count}>({count(k.code)})</span>
                </>
              }
            />
          ))}
        </div>
      </fieldset>

      <fieldset className={s.fieldset}>
        <legend className={s.legend}>출판 연도</legend>
        <form className={s.years} onSubmit={applyYears} noValidate>
          <label className={s.yearLabel}>
            부터
            <input
              ref={fromRef}
              className={s.yearInput}
              inputMode="numeric"
              maxLength={4}
              value={yearFrom}
              onChange={(e) => setYearFrom(e.target.value)}
              aria-invalid={yearError ? true : undefined}
              aria-describedby={yearError ? "year-error" : undefined}
              placeholder="1990"
            />
          </label>
          <label className={s.yearLabel}>
            까지
            <input
              ref={toRef}
              className={s.yearInput}
              inputMode="numeric"
              maxLength={4}
              value={yearTo}
              onChange={(e) => setYearTo(e.target.value)}
              aria-invalid={yearError ? true : undefined}
              aria-describedby={yearError ? "year-error" : undefined}
              placeholder="2024"
            />
          </label>
          <HudButton type="submit" size="sm">
            적용
          </HudButton>
        </form>
        {yearError ? (
          <p id="year-error" className={s.error} role="alert">
            {yearError}
          </p>
        ) : null}
        {facets && facets.decades.length > 0 ? (
          <div className={s.decades} aria-label="연대별 빠른 선택">
            {facets.decades.map((d) => {
              const active =
                state.yearFrom === String(d.decade) && state.yearTo === String(d.decade + 9);
              return (
                <button
                  key={d.decade}
                  type="button"
                  className={s.decade}
                  aria-pressed={active}
                  onClick={() => {
                    const next = active
                      ? { yearFrom: "", yearTo: "" }
                      : { yearFrom: String(d.decade), yearTo: String(d.decade + 9) };
                    setYearFrom(next.yearFrom);
                    setYearTo(next.yearTo);
                    set(next);
                  }}
                >
                  {d.decade}년대 <span className={s.count}>{d.count}</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </fieldset>

      <fieldset className={s.fieldset}>
        <legend className={s.legend}>대출</legend>
        <CheckboxField
          label="지금 빌릴 수 있는 책만"
          checked={state.available}
          onChange={(e) => set({ available: e.target.checked })}
        />
      </fieldset>

      <SelectField
        label="정렬"
        value={state.sort}
        onChange={(e) => {
          const v = SORTS.find((x): x is Sort => x === e.target.value);
          if (v) set({ sort: v });
        }}
      >
        {SORTS.map((v) => (
          <option key={v} value={v}>
            {SORT_LABELS[v]}
          </option>
        ))}
      </SelectField>

      <HudButton
        tone="quiet"
        size="sm"
        onClick={() => {
          setYearFrom("");
          setYearTo("");
          setYearError(null);
          onChange({ ...readState(new URLSearchParams()), q: state.q });
        }}
      >
        필터 모두 지우기
      </HudButton>
    </div>
  );
}
