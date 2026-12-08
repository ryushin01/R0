// [파일 설명] 의미 있는 목록(ul/li). antd List가 지원 종료 예정이라 대신 씁니다.
import type { Key, ReactNode } from "react";

import * as s from "./simple-list.css.ts";

// 제네릭 <T>: 어떤 항목 타입이든 받되, itemKey·render가 같은 T를 다루는지 TypeScript가 확인합니다.
export interface SimpleListProps<T> {
  items: readonly T[] | undefined;
  // 항목마다 고유한 key를 꺼내는 함수(React가 목록 변화를 추적하는 데 씀)
  itemKey: (item: T) => Key;
  render: (item: T) => ReactNode;
  empty: ReactNode;
  loading?: boolean;
  label?: string;
}

export function SimpleList<T>({
  items,
  itemKey,
  render,
  empty,
  loading,
  label,
}: SimpleListProps<T>) {
  // 처음 불러오는 중(아직 항목이 없을 때만)
  if (loading && !items) return <p className={s.empty}>불러오는 중…</p>;
  if (!items || items.length === 0) return <p className={s.empty}>{empty}</p>;
  return (
    <ul className={s.list} aria-label={label}>
      {items.map((item) => (
        <li key={itemKey(item)} className={s.item}>
          {render(item)}
        </li>
      ))}
    </ul>
  );
}
