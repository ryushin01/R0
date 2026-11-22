import type { Key, ReactNode } from "react";

import * as s from "./simple-list.css.ts";

export interface SimpleListProps<T> {
  items: readonly T[] | undefined;
  itemKey: (item: T) => Key;
  render: (item: T) => ReactNode;
  empty: ReactNode;
  loading?: boolean;
  label?: string;
}

/** 의미 있는 목록(ul/li). antd List(지원 종료 예정) 대신 쓴다. */
export function SimpleList<T>({
  items,
  itemKey,
  render,
  empty,
  loading,
  label,
}: SimpleListProps<T>) {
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
