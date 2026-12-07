// [파일 설명] 검색 필터: 자료 유형·분야(장르)·분류(KDC)·출판 연도·대출 가능·정렬. 대부분 바꾸는 즉시 결과가 바뀌고, 연도만 "적용" 버튼으로 반영합니다.
import { KDC_CLASSES, kindLabels, KINDS, type Sort, SORTS } from "@r0/domain";
// 필드 컴포넌트(SelectField·CheckboxField)는 레이블·오류 연결을 공통으로 처리하므로 여기서는 값만 다룹니다.
import { CheckboxField, HudButton, SelectField } from "@r0/ui";
import { type FormEvent, useRef, useState } from "react";

import { readState, type SearchState, SORT_LABELS } from "../model/state.ts";
import * as s from "./filters.css.ts";

// 필터가 받는 값: 지금 조건(state), 서버가 함께 준 항목별 건수(facets, 아직 못 받았으면 undefined), 바뀐 조건을 알릴 함수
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

// 부모(SearchPage)가 key로 연도가 바뀔 때마다 이 컴포넌트를 새로 만들므로, 연도 입력 상태의 초기값이 늘 주소와 맞습니다.
export function FilterPanel({ state, facets, onChange }: FilterPanelProps) {
  // 연도는 다 적기 전에 검색하면 안 되므로 입력 중인 값을 따로 들고 있다가 "적용"할 때 반영합니다.
  const [yearFrom, setYearFrom] = useState(state.yearFrom);
  const [yearTo, setYearTo] = useState(state.yearTo);
  const [yearError, setYearError] = useState<string | null>(null);
  // useRef로 입력칸 DOM을 잡아 두었다가 오류가 나면 그 칸으로 초점을 옮깁니다(접근성: 오류 위치로 이동).
  const fromRef = useRef<HTMLInputElement>(null);
  const toRef = useRef<HTMLInputElement>(null);
  const count = (code: string) => facets?.kdc.find((k) => k.code === code)?.count ?? 0;
  // 조건을 일부만 바꿀 때 쓰는 도우미. Partial<T>는 모든 속성을 선택 사항으로 만든 타입이고, 조건이 바뀌면 첫 쪽으로 돌아갑니다.
  const set = (patch: Partial<SearchState>) => onChange({ ...state, ...patch, page: 1 });

  // 연도 "적용": 형식을 확인하고 맞으면 조건에 반영합니다.
  function applyYears(e: FormEvent) {
    // form 제출의 기본 동작(페이지 새로 고침)을 막습니다.
    e.preventDefault();
    const from = yearFrom.trim();
    const to = yearTo.trim();
    const valid = (v: string) => v === "" || /^\d{4}$/.test(v);
    if (!valid(from) || !valid(to)) {
      setYearError("연도는 네 자리 숫자로 적어 주세요.");
      // 틀린 칸으로 초점을 옮깁니다. 시작 연도가 맞으면 끝 연도 칸이 틀린 것입니다.
      (valid(from) ? toRef : fromRef).current?.focus();
      return;
    }
    // 둘 다 적었는데 순서가 거꾸로면 오류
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
        // 허용 목록에서 찾은 값만 쓰고, 못 찾으면 전체("")로. as 단언 없이 타입을 좁히는 방법입니다.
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
        {/* 고른 분야가 지금 결과에 없어도 선택지에 "(0)"으로 남겨 둡니다. 없으면 select가 값을 보여 줄 수 없어 사용자가 무엇을 골랐는지 모르게 됩니다. */}
        {state.category && !facets?.categories.some((c) => c.name === state.category) ? (
          <option value={state.category}>{state.category} (0)</option>
        ) : null}
        {(facets?.categories ?? []).map((c) => (
          <option key={c.name} value={c.name}>
            {c.name} ({c.count})
          </option>
        ))}
      </SelectField>

      {/* fieldset/legend: 체크박스 여러 개를 한 묶음으로 만들고, 스크린리더가 묶음 이름("분류")을 먼저 읽게 합니다. */}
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
                  // 체크하면 목록에 더하고, 풀면 그 분류만 뺀 새 배열을 만듭니다(상태는 직접 고치지 않고 새로 만듭니다).
                  kdc: e.target.checked
                    ? [...state.kdc, k.code]
                    : state.kdc.filter((c) => c !== k.code),
                })
              }
              // label에 JSX를 넘겨 건수를 다른 색으로 보입니다. <>…</>는 감싸는 요소 없이 여러 노드를 묶는 Fragment입니다.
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
        {/* noValidate: 브라우저 기본 검사 말풍선 대신 우리가 만든 오류 안내(role="alert")를 씁니다. */}
        <form className={s.years} onSubmit={applyYears} noValidate>
          <label className={s.yearLabel}>
            부터
            <input
              ref={fromRef}
              className={s.yearInput}
              // inputMode="numeric": 휴대폰에서 숫자 자판을 띄웁니다(type="number"와 달리 스핀 버튼·지수 표기가 없음).
              inputMode="numeric"
              maxLength={4}
              value={yearFrom}
              onChange={(e) => setYearFrom(e.target.value)}
              // 오류가 있으면 aria-invalid로 "잘못된 값"임을 알리고, aria-describedby로 아래 오류 문구를 이 칸의 설명으로 연결합니다.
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
        {/* 오류 문구. 위 입력칸들의 aria-describedby가 이 id를 가리킵니다. */}
        {yearError ? (
          <p id="year-error" className={s.error} role="alert">
            {yearError}
          </p>
        ) : null}
        {/* 연대별 빠른 선택(예: 1990년대 → 1990~1999). 서버가 준 연대 건수가 있을 때만 보입니다. */}
        {facets && facets.decades.length > 0 ? (
          <div className={s.decades} aria-label="연대별 빠른 선택">
            {facets.decades.map((d) => {
              // 지금 조건이 정확히 이 연대면 눌린 상태
              const active =
                state.yearFrom === String(d.decade) && state.yearTo === String(d.decade + 9);
              return (
                <button
                  key={d.decade}
                  type="button"
                  className={s.decade}
                  // aria-pressed: 켜고 끄는 버튼임을 스크린리더에 알립니다(눌림/안 눌림).
                  aria-pressed={active}
                  onClick={() => {
                    // 이미 고른 연대를 다시 누르면 연도 조건을 지웁니다.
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
          // 고른 값이 정렬 목록에 있는지 타입 가드로 확인한 뒤에만 반영합니다.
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

      {/* 검색어만 남기고 모든 필터를 기본값으로 되돌립니다. */}
      <HudButton
        tone="quiet"
        size="sm"
        onClick={() => {
          setYearFrom("");
          setYearTo("");
          setYearError(null);
          // 빈 쿼리를 읽으면 모든 조건이 기본값인 상태가 나오므로, 기본값을 따로 적지 않고 재사용합니다.
          onChange({ ...readState(new URLSearchParams()), q: state.q });
        }}
      >
        필터 모두 지우기
      </HudButton>
    </div>
  );
}
