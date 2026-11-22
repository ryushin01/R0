import { CrtFilters, crtTitle, Starfield } from "@r0/ui";

import * as s from "./opening.css.ts";

/** 데이터를 준비하는 동안의 오프닝 화면 */
export function Opening({ error }: { error: string | null }) {
  return (
    <>
      <CrtFilters />
      <Starfield />
      <main className={s.opening}>
        <h1 className={`${s.title} ${crtTitle}`}>R0: Read Zero</h1>
        <p className={s.status} role={error ? "alert" : "status"}>
          {error ?? "사서 콘솔을 준비하는 중"}
        </p>
      </main>
    </>
  );
}
