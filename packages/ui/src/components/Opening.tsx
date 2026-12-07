import { crtTitle } from "./crt.css.ts";
import { CrtFilters } from "./CrtFilters.tsx";
import * as s from "./opening.css.ts";
import { Starfield } from "./Starfield.tsx";

export interface OpeningProps {
  /** 준비하는 동안 보일 안내(예: 서가를 불러오는 중) */
  status: string;
  /** 준비에 실패했을 때의 안내. 있으면 status 대신 보이고 바로 읽힌다(role="alert"). */
  error?: string | null;
}

/** 앱 데이터를 준비하는 동안의 오프닝 화면(검색 웹·어드민 공통) */
export function Opening({ status, error = null }: OpeningProps) {
  return (
    <>
      <CrtFilters />
      <Starfield />
      <main className={s.opening}>
        <h1 className={`${s.title} ${crtTitle}`}>R0: Read Zero</h1>
        {/* 실패 안내는 바로 읽히게 alert, 준비 중 안내는 status */}
        <p className={s.status} role={error ? "alert" : "status"}>
          {error ?? status}
        </p>
      </main>
    </>
  );
}
