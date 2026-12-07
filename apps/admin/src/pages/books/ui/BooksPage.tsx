// [파일 설명] 장서 목록: 검색·분류·대출 가능·정렬, 쪽 이동. 조건은 모두 주소창에 남습니다.
import type { BookSummary, Sort } from "@r0/domain";
import { KDC_CLASSES, kdcClass, SORTS } from "@r0/domain";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Checkbox, Input, Select, Space, Table, Tag } from "antd";
import { Link, useSearchParams } from "react-router";

import { keys, useApi } from "@/shared/api";
import { useDocumentTitle } from "@/shared/lib";
import { ButtonLink, PageHeader } from "@/shared/ui";

// 정렬 문구. Record<Sort, …>라 정렬이 늘면 문구도 채우라고 TypeScript가 알려 줍니다.
const SORT_LABEL: Record<Sort, string> = {
  relevance: "정확도",
  popular: "대출 많은 순",
  newest: "최신 출판",
  oldest: "오래된 출판",
  title: "제목",
};
const PAGE = 20;

export function BooksPage() {
  useDocumentTitle("장서");
  const api = useApi();
  // 조건을 상태가 아닌 주소에서 바로 읽습니다(새로 고침·뒤로 가기·링크 공유에 그대로 남음).
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  // 분류는 여러 개를 고를 수 있어 getAll
  const kdc = params.getAll("kdc");
  const available = params.get("available") === "1";
  const sort = SORTS.find((s) => s === params.get("sort")) ?? "relevance";
  // 숫자가 아니면(NaN || 1) 1, 1보다 작으면 1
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
    // 다음 쪽을 받는 동안 지금 쪽을 그대로 보여 줍니다(표가 비었다 차는 깜빡임 방지).
    placeholderData: keepPreviousData,
  });

  // 주소 조건 일부를 바꿉니다. 값이 배열이면 같은 이름으로 여러 개, null·빈 값이면 지웁니다.
  const update = (patch: Record<string, string | string[] | null>) => {
    // 지금 주소 조건을 복사해 고칩니다(원본은 그대로 두기).
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(patch)) {
      next.delete(key);
      if (Array.isArray(value)) for (const v of value) next.append(key, v);
      else if (value) next.set(key, value);
    }
    // 쪽 이동이 아닌 조건 변경이면 첫 쪽으로 돌아갑니다.
    if (!("page" in patch)) next.delete("page");
    setParams(next);
  };

  return (
    <>
      <PageHeader
        label="Archive · Holdings"
        title="장서"
        description={`모두 ${books.data?.total ?? "…"}종. 제목·저자·출판사·ISBN·초성으로 찾습니다.`}
        // 새 책을 들이는 화면으로 가는 버튼 모양 링크
        extra={<ButtonLink to="/acquisitions">도서 들이기</ButtonLink>}
      />
      {/* 검색·필터를 한 줄에 놓고 좁으면 다음 줄로 내립니다. */}
      <Space wrap size={12} style={{ marginBottom: 16 }}>
        <Input.Search
          aria-label="장서 검색"
          placeholder="검색어"
          // 주소의 검색어가 바뀌면 입력칸을 새로 만들어 값을 맞춥니다.
          key={q}
          defaultValue={q}
          allowClear
          onSearch={(v) => update({ q: v.trim() || null })}
          style={{ width: 280 }}
        />
        <Select
          // antd Select는 레이블 요소가 없어 aria-label로 이름을 붙입니다.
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
          // 기본값(정확도)이면 주소에서 빼 짧게 둡니다.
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
        // 다음 쪽을 받는 중에도 로딩 표시(isFetching: 캐시가 있어도 새로 받는 중이면 true)
        loading={books.isFetching}
        dataSource={books.data?.items}
        scroll={{ x: 900 }}
        // 표의 쪽 이동을 서버 쪽 이동에 맞춥니다(지금 쪽·전체 수는 서버 결과로).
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
              // 빌릴 수 있는 복본이 있으면 초록, 없으면 주황(예약 대기 수 포함)
              b.availableCopies > 0 ? (
                <Tag color="success">{`대출 가능 ${b.availableCopies}/${b.totalCopies}`}</Tag>
              ) : (
                <Tag color="warning">{`모두 대출 중${b.waitingReservations ? ` · 예약 ${b.waitingReservations}` : ""}`}</Tag>
              ),
          },
          // 숫자 열은 오른쪽 정렬해 자릿수를 맞춰 비교하기 쉽게 합니다.
          { title: "누적 대출", dataIndex: "loanCount", width: 100, align: "right" },
        ]}
      />
    </>
  );
}
