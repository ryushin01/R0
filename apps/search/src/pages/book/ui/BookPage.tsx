// [파일 설명] 책 상세: 서지 정보, 소장 현황과 예약, 책 소개·목차·작가 소개, 복본 표(등록번호·청구기호·위치·상태), 같은 저자·분류의 책
// CopyStatus: 복본 한 권의 상태("available" 등) 타입
import type { CopyStatus } from "@r0/domain";
// yes24ProductUrl: YES24 표지 주소에서 상품 페이지 주소를 만듭니다(출처 링크용).
import { kdcClass, kindLabels, sourceLabel, yes24ProductUrl } from "@r0/domain";
// visuallyHidden: 눈에는 숨기고 화면 낭독기에는 읽히게 하는 클래스
import { visuallyHidden } from "@r0/ui";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";

import { Availability, Cover } from "@/entities/book";
import { errorMessage, keys, useApi } from "@/shared/api";
import { formatDate, useDocumentTitle } from "@/shared/lib";

import * as s from "./book.css.ts";
import { ReserveButton } from "./ReserveButton.tsx";
import { ShelfSlip } from "./ShelfSlip.tsx";

// Record<키, 값>: 상태마다 화면 문구를 하나씩 짝지은 표. 상태가 늘면 타입 검사가 빠진 문구를 알려 줍니다.
const STATUS: Record<CopyStatus, string> = {
  available: "서가에 있음",
  on_loan: "대출 중",
  held: "예약자에게 보관 중",
  repair: "수리 중",
  lost: "분실",
};

export function BookPage() {
  // 주소 /books/:id의 id. 없을 수 있다는 타입이라 기본값 ""를 줍니다.
  const { id = "" } = useParams();
  const api = useApi();
  // 검색 결과에서 미리 받아 둔 캐시가 있으면 바로 그 값을 씁니다.
  const book = useQuery({ queryKey: keys.book(id), queryFn: () => api.book(id) });
  // 관련 책은 책 정보를 받은 뒤에만 요청합니다(enabled). 없는 책이면 보내지 않습니다.
  const related = useQuery({
    queryKey: keys.related(id),
    queryFn: () => api.related(id),
    enabled: Boolean(book.data),
  });
  // 책 제목을 탭 제목으로. 아직 없으면 "책 정보"
  useDocumentTitle(book.data?.title ?? "책 정보");

  // 없는 책·서버 오류면 안내와 함께 검색으로 돌아가는 링크
  if (book.error) {
    return (
      <div className={s.page}>
        <h1 className={s.title}>책을 찾지 못했습니다</h1>
        <p role="alert">{errorMessage(book.error, "잠시 후 다시 시도해 주세요.")}</p>
        <Link to="/search">검색으로 돌아가기</Link>
      </div>
    );
  }
  // 아직 받는 중이면 role="status"로 "불러오는 중"을 알립니다.
  if (!book.data) {
    return (
      <div className={s.page}>
        <p role="status">책 정보를 불러오는 중…</p>
      </div>
    );
  }
  // 여기부터는 book.data가 있다고 타입이 확실해지므로 짧은 이름 b로 씁니다.
  const b = book.data;
  // 도서·음반에 맞는 용어(저자/아티스트, ISBN/바코드 등)
  const labels = kindLabels(b.kind);
  // 서가에 있는 첫 복본(있으면 찾아가는 위치를 알려 줌)
  const onShelf = b.copies.find((c) => c.status === "available");
  // 내용이 있는 구역만 남깁니다. filter의 (x): x is … 는 "걸러 낸 뒤 text가 문자열임"을 타입에 알려 주는 타입 가드입니다.
  const sections = [
    { id: "intro-title", label: "책 소개", text: b.description },
    { id: "toc-title", label: "목차", text: b.toc },
    { id: "author-title", label: "작가 소개", text: b.authorBio },
  ].filter((x): x is { id: string; label: string; text: string } => Boolean(x.text));

  return (
    <div className={s.page}>
      {/* 빵 부스러기(현재 위치). 마지막 항목에 aria-current="page"를 줍니다. */}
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
            {/* 검색 결과의 작은 표지와 같은 이름(cover-책id)이라, 이 화면으로 옮겨 오면 표지가 이어지며 커집니다. */}
            <Cover book={b} coverHref={yes24ProductUrl(b.coverUrl)} />
          </div>
        </div>
        <div className={s.info}>
          <h1 className={s.title}>{b.title}</h1>
          <p className={s.byline}>
            <span>
              {/* 화면 낭독기는 "저자: 한강"처럼 무엇인지 함께 읽습니다. */}
              <span className={visuallyHidden}>{labels.creator}: </span>
              {b.author}
            </span>
            <span>
              <span className={visuallyHidden}>{labels.maker}: </span>
              {b.publisher}
            </span>
            <span>{b.pubYear}년</span>
          </p>
          {/* dl(설명 목록): 항목 이름(dt)과 값(dd)의 짝 */}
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
          {/* 같은 페이지 안 구역으로 건너가는 링크(# 아래 id) */}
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
        {/* 오른쪽 소장 현황 패널. aside: 본문을 돕는 곁 내용 */}
        <aside className={s.panel} aria-labelledby="status-title">
          <h2 id="status-title" className={s.panelTitle}>
            소장 현황
          </h2>
          <Availability
            total={b.totalCopies}
            available={b.availableCopies}
            waiting={b.waitingReservations}
          />
          {/* 서가에 있으면 위치와 청구기호를 알려 대출 데스크로 가져오게 안내합니다. */}
          {onShelf ? (
            <p className={s.shelfNote}>
              지금 서가에 있습니다. <strong>{onShelf.location}</strong>에서 청구기호{" "}
              <strong>{onShelf.callNumber}</strong>를 찾아 대출 데스크로 가져오세요.
            </p>
          ) : null}
          {/* 서가에 있을 때만: 찾아갈 청구기호·위치를 쪽지로 인쇄 */}
          {onShelf ? <ShelfSlip book={b} copy={onShelf} /> : null}
          {/* 모두 대출 중일 때만 보이는 예약 버튼 */}
          <ReserveButton book={b} />
        </aside>
      </article>

      {/* 내용이 있는 구역만 차례로 그립니다. */}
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
        {/* 좁은 화면에서 표가 가로로 스크롤되므로 키보드로도 스크롤할 수 있게 초점을 받습니다(tabIndex={0}, axe scrollable-region-focusable). role="region" + 제목으로 이름을 붙입니다. */}
        <div className={s.tableWrap} role="region" aria-labelledby="copies-title" tabIndex={0}>
          <table className={s.table}>
            {/* 표 제목(caption)은 화면 낭독기에만 읽힙니다. */}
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
                    {/* 대출 중이면 반납 예정일, 지났으면 연체 시작일을 함께 적습니다. */}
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
            {/* 관련 책 표지도 같은 이름표를 가져, 누르면 그 표지가 다음 화면의 큰 표지로 이어집니다. */}
            {related.data.map((r) => (
              <li key={r.id}>
                <Link className={s.relatedLink} to={`/books/${r.id}`}>
                  <Cover book={r} decorative />
                  <span>{r.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* 서지 정보 출처 표기(CC0·YES24 등) */}
      <p className={s.source}>
        서지 정보 출처:{" "}
        {b.sourceUrl ? (
          // 새 창으로 열리므로 화면 낭독기에 "(새 창)"을 함께 알립니다.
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
