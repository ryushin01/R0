import type { BookSummary, Sort } from "@r0/domain";
import { KDC_CLASSES, kdcClass, SORTS } from "@r0/domain";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Button, Checkbox, Input, Select, Space, Table, Tag } from "antd";
import { Link, useSearchParams } from "react-router";

import { keys, useApi } from "@/shared/api";
import { useDocumentTitle } from "@/shared/lib";
import { PageHeader } from "@/shared/ui";

const SORT_LABEL: Record<Sort, string> = {
  relevance: "정확도",
  popular: "대출 많은 순",
  newest: "최신 출판",
  oldest: "오래된 출판",
  title: "제목",
};
const PAGE = 20;

/** 장서 목록: 검색·분류·대출 가능·정렬, 쪽 이동. 조건은 주소창에 남는다. */
export function BooksPage() {
  useDocumentTitle("장서");
  const api = useApi();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const kdc = params.getAll("kdc");
  const available = params.get("available") === "1";
  const sort = SORTS.find((s) => s === params.get("sort")) ?? "relevance";
  const page = Math.max(1, Number(params.get("page") ?? "1") || 1);
  const books = useQuery({
    queryKey: keys.books(params.toString()),
    queryFn: () =>
      api.search({
        q: q || undefined,
        kdc: kdc.length ? kdc : undefined,
        available: available || undefined,
        sort,
        page,
        size: PAGE,
      }),
    placeholderData: keepPreviousData,
  });

  const update = (patch: Record<string, string | string[] | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(patch)) {
      next.delete(key);
      if (Array.isArray(value)) for (const v of value) next.append(key, v);
      else if (value) next.set(key, value);
    }
    if (!("page" in patch)) next.delete("page");
    setParams(next);
  };

  return (
    <>
      <PageHeader
        label="Archive · Holdings"
        title="장서"
        description={`모두 ${books.data?.total ?? "…"}종. 제목·저자·출판사·ISBN·초성으로 찾습니다.`}
        extra={
          <Link to="/acquisitions">
            <Button type="primary">도서 들이기</Button>
          </Link>
        }
      />
      <Space wrap size={12} style={{ marginBottom: 16 }}>
        <Input.Search
          aria-label="장서 검색"
          placeholder="검색어"
          defaultValue={q}
          allowClear
          onSearch={(v) => update({ q: v.trim() || null })}
          style={{ width: 280 }}
        />
        <Select
          aria-label="분류 필터"
          mode="multiple"
          allowClear
          placeholder="분류(KDC)"
          value={kdc}
          onChange={(v: string[]) => update({ kdc: v })}
          options={KDC_CLASSES.map((k) => ({ value: k.code, label: `${k.code} ${k.name}` }))}
          style={{ minWidth: 220 }}
        />
        <Select
          aria-label="정렬"
          value={sort}
          onChange={(v: Sort) => update({ sort: v === "relevance" ? null : v })}
          options={SORTS.map((s) => ({ value: s, label: SORT_LABEL[s] }))}
          style={{ width: 160 }}
        />
        <Checkbox
          checked={available}
          onChange={(e) => update({ available: e.target.checked ? "1" : null })}
        >
          대출 가능만
        </Checkbox>
      </Space>
      <Table<BookSummary>
        rowKey="id"
        loading={books.isFetching}
        dataSource={books.data?.items}
        scroll={{ x: 900 }}
        pagination={{
          current: page,
          pageSize: PAGE,
          total: books.data?.total ?? 0,
          showSizeChanger: false,
          onChange: (p) => update({ page: p > 1 ? String(p) : null }),
        }}
        columns={[
          { title: "제목", render: (_, b) => <Link to={`/books/${b.id}`}>{b.title}</Link> },
          { title: "저자·아티스트", dataIndex: "author", width: 160 },
          { title: "출판", render: (_, b) => `${b.publisher} · ${b.pubYear}`, width: 200 },
          { title: "분류", render: (_, b) => `${b.kdc} ${kdcClass(b.kdc).name}`, width: 120 },
          {
            title: "복본",
            width: 160,
            render: (_, b) =>
              b.availableCopies > 0 ? (
                <Tag color="success">{`대출 가능 ${b.availableCopies}/${b.totalCopies}`}</Tag>
              ) : (
                <Tag color="warning">{`모두 대출 중${b.waitingReservations ? ` · 예약 ${b.waitingReservations}` : ""}`}</Tag>
              ),
          },
          { title: "누적 대출", dataIndex: "loanCount", width: 100, align: "right" },
        ]}
      />
    </>
  );
}
