import type { CopyStatus } from "@r0/domain";
import { kdcClass, kindLabels, sourceLabel, yes24ProductUrl } from "@r0/domain";
import { BookCover, visuallyHidden } from "@r0/ui";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";

import { Availability } from "@/entities/book";
import { ApiError, keys, useApi } from "@/shared/api";
import { formatDate, useDocumentTitle } from "@/shared/lib";

import * as s from "./book.css.ts";
import { ReserveButton } from "./ReserveButton.tsx";

const STATUS: Record<CopyStatus, string> = {
  available: "서가에 있음",
  on_loan: "대출 중",
  held: "예약자에게 보관 중",
  repair: "수리 중",
  lost: "분실",
};

/** 책 상세: 서지 정보, 복본(등록번호·청구기호·위치·상태), 예약, 같은 저자·분류의 책 */
export function BookPage() {
  const { id = "" } = useParams();
  const api = useApi();
  const book = useQuery({ queryKey: keys.book(id), queryFn: () => api.book(id) });
  const related = useQuery({
    queryKey: keys.related(id),
    queryFn: () => api.related(id),
    enabled: Boolean(book.data),
  });
  useDocumentTitle(book.data?.title ?? "책 정보");

  if (book.error) {
    return (
      <div className={s.page}>
        <h1 className={s.title}>책을 찾지 못했습니다</h1>
        <p role="alert">
          {book.error instanceof ApiError ? book.error.message : "잠시 후 다시 시도해 주세요."}
        </p>
        <Link to="/search">검색으로 돌아가기</Link>
      </div>
    );
  }
  if (!book.data) {
    return (
      <div className={s.page}>
        <p role="status">책 정보를 불러오는 중…</p>
      </div>
    );
  }
  const b = book.data;
  const labels = kindLabels(b.kind);
  const onShelf = b.copies.find((c) => c.status === "available");
  const sections = [
    { id: "intro-title", label: "책 소개", text: b.description },
    { id: "toc-title", label: "목차", text: b.toc },
    { id: "author-title", label: "작가 소개", text: b.authorBio },
  ].filter((x): x is { id: string; label: string; text: string } => Boolean(x.text));

  return (
    <div className={s.page}>
      <nav aria-label="현재 위치" className={s.crumbs}>
        <ol className={s.crumbList}>
          <li>
            <Link to="/search">장서 검색</Link>
          </li>
          <li>{kdcClass(b.kdc).name}</li>
          <li aria-current="page">{b.category}</li>
        </ol>
      </nav>
      <article className={s.top}>
        <div className={s.stage}>
          <div className={s.coverWrap}>
            <BookCover
              title={b.title}
              author={b.author}
              kdc={b.kdc}
              category={b.category}
              seed={b.isbn13}
              kind={b.kind}
              coverUrl={b.coverUrl}
              coverCredit={b.coverCredit}
              coverHref={yes24ProductUrl(b.coverUrl)}
            />
          </div>
        </div>
        <div className={s.info}>
          <h1 className={s.title}>{b.title}</h1>
          <p className={s.byline}>
            <span>
              <span className={visuallyHidden}>{labels.creator}: </span>
              {b.author}
            </span>
            <span>
              <span className={visuallyHidden}>{labels.maker}: </span>
              {b.publisher}
            </span>
            <span>{b.pubYear}년</span>
          </p>
          <dl className={s.dl}>
            <dt className={s.dt}>분류</dt>
            <dd className={s.dd}>
              {b.kind === "music" ? `${labels.item} · ` : ""}KDC {b.kdc} · {kdcClass(b.kdc).name} ·{" "}
              {b.category}
            </dd>
            <dt className={s.dt}>{labels.code}</dt>
            <dd className={s.dd}>{b.isbn13}</dd>
            {b.pages ? (
              <>
                <dt className={s.dt}>쪽수</dt>
                <dd className={s.dd}>{b.pages}쪽</dd>
              </>
            ) : null}
          </dl>
          <nav aria-label="이 페이지의 구역" className={s.tabs}>
            {sections.map((x) => (
              <a key={x.id} className={s.tab} href={`#${x.id}`}>
                {x.label}
              </a>
            ))}
            <a className={s.tab} href="#copies-title">
              소장 정보
            </a>
            {related.data && related.data.length > 0 ? (
              <a className={s.tab} href="#related-title">
                같은 저자·분류의 책
              </a>
            ) : null}
          </nav>
        </div>
        <aside className={s.panel} aria-labelledby="status-title">
          <h2 id="status-title" className={s.panelTitle}>
            소장 현황
          </h2>
          <Availability
            total={b.totalCopies}
            available={b.availableCopies}
            waiting={b.waitingReservations}
          />
          {onShelf ? (
            <p className={s.shelfNote}>
              지금 서가에 있습니다. <strong>{onShelf.location}</strong>에서 청구기호{" "}
              <strong>{onShelf.callNumber}</strong>를 찾아 대출 데스크로 가져오세요.
            </p>
          ) : null}
          <ReserveButton book={b} />
        </aside>
      </article>

      {sections.map((x) => (
        <section key={x.id} className={s.section} aria-labelledby={x.id}>
          <h2 id={x.id} className={s.h2}>
            {x.label}
          </h2>
          <p className={s.prose}>{x.text}</p>
        </section>
      ))}

      <section className={s.section} aria-labelledby="copies-title">
        <h2 id="copies-title" className={s.h2}>
          소장 정보
        </h2>
        {/* 좁은 화면에서 표가 가로로 스크롤되므로 키보드로도 스크롤할 수 있게 초점을 받는다(axe scrollable-region-focusable). */}
        <div className={s.tableWrap} role="region" aria-labelledby="copies-title" tabIndex={0}>
          <table className={s.table}>
            <caption className={visuallyHidden}>
              복본 {b.copies.length}권의 등록번호, 청구기호, 위치, 상태
            </caption>
            <thead>
              <tr>
                <th className={s.th} scope="col">
                  등록번호
                </th>
                <th className={s.th} scope="col">
                  청구기호
                </th>
                <th className={s.th} scope="col">
                  위치
                </th>
                <th className={s.th} scope="col">
                  상태
                </th>
              </tr>
            </thead>
            <tbody>
              {b.copies.map((c) => (
                <tr key={c.id}>
                  <td className={s.td}>{c.id}</td>
                  <td className={s.td}>{c.callNumber}</td>
                  <td className={s.td}>{c.location}</td>
                  <td className={s.td}>
                    {STATUS[c.status]}
                    {c.status === "on_loan" && c.dueAt
                      ? new Date(c.dueAt) < new Date()
                        ? ` · ${formatDate(c.dueAt)}부터 연체`
                        : ` · ${formatDate(c.dueAt)} 반납 예정`
                      : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {related.data && related.data.length > 0 ? (
        <section className={s.section} aria-labelledby="related-title">
          <h2 id="related-title" className={s.h2}>
            같은 저자·분류의 책
          </h2>
          <ul className={s.related}>
            {related.data.map((r) => (
              <li key={r.id}>
                <Link className={s.relatedLink} to={`/books/${r.id}`}>
                  <BookCover
                    title={r.title}
                    author={r.author}
                    kdc={r.kdc}
                    category={r.category}
                    seed={r.isbn13}
                    kind={r.kind}
                    coverUrl={r.coverUrl}
                    decorative
                  />
                  <span>{r.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className={s.source}>
        서지 정보 출처:{" "}
        {b.sourceUrl ? (
          <a href={b.sourceUrl} rel="noreferrer" target="_blank">
            {sourceLabel(b.source)}
            <span className={visuallyHidden}> (새 창)</span>
          </a>
        ) : (
          "도서관 직접 입력"
        )}
      </p>
    </div>
  );
}
