// [파일 설명] 내 서재: 지금 빌린 책(연장), 예약(취소), 지난 대출. 로그인하지 않았으면 로그인 화면으로 보냅니다.
import { renewBlockReason, RULES } from "@r0/domain";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
// Navigate: 그리는 순간 다른 주소로 옮겨 가는 컴포넌트
import { Link, Navigate } from "react-router";

import { keys, useApi, useCurrentUser } from "@/shared/api";
// dueLabel: 반납 예정일까지 남은 날("D-3", "D-DAY", "2일 연체")
import { dueLabel, formatDate, useDocumentTitle } from "@/shared/lib";

import { CancelReservationButton, RenewButton } from "./LoanActions.tsx";
import * as s from "./my.css.ts";

export function MyPage() {
  useDocumentTitle("내 서재");
  const user = useCurrentUser();
  const api = useApi();
  // 연장·취소 결과 안내(화면 낭독기에 읽힘)
  const [message, setMessage] = useState("");
  // 로그인했을 때만 요청을 보냅니다(enabled가 false면 useQuery가 기다림).
  const enabled = Boolean(user);
  // 아래 네 요청은 서로 기다리지 않고 동시에 출발합니다.
  const me = useQuery({ queryKey: keys.me, queryFn: () => api.me(), enabled });
  const loans = useQuery({
    // 같은 함수로 상태만 다른 두 캐시(지금 빌린 책·반납한 책)를 따로 둡니다.
    queryKey: keys.myLoans("active"),
    queryFn: () => api.myLoans("active"),
    enabled,
  });
  const history = useQuery({
    queryKey: keys.myLoans("returned"),
    queryFn: () => api.myLoans("returned"),
    enabled,
  });
  const reservations = useQuery({
    queryKey: keys.myReservations,
    queryFn: () => api.myReservations(),
    enabled,
  });

  // 훅(useQuery 등)은 조건 없이 늘 같은 순서로 불러야 해서, 로그인 확인과 이동은 훅을 모두 부른 뒤에 합니다. 돌아올 곳(next)을 함께 넘깁니다.
  if (!user) return <Navigate to="/login?next=/my" replace />;

  return (
    <div className={s.page}>
      <h1 className={s.title}>My Shelf</h1>
      <p className={s.who}>
        {user.name}님 · 이용증 {user.cardNo} · 한 번에 {RULES.maxLoans}권, {RULES.loanDays}일 동안
        빌릴 수 있습니다.
      </p>
      {/* 연체로 대출이 정지된 이용자에게는 정지 기한을 바로 알립니다(role="alert"). */}
      {me.data?.status === "suspended" ? (
        <p className={s.suspended} role="alert">
          연체로 {me.data.suspendedUntil ? `${formatDate(me.data.suspendedUntil)}까지 ` : ""}대출이
          정지되었습니다.
        </p>
      ) : null}
      {/* 연장·취소 결과 문구가 바뀌면 화면 낭독기가 읽어 줍니다. 빈 칸으로 미리 두어야 처음 바뀔 때도 읽힙니다. */}
      <p className={s.message} role="status">
        {message}
      </p>

      {/* 각 구역은 제목(h2)으로 이름을 붙여 화면 낭독기의 구역 탐색에 나타납니다. */}
      <section className={s.section} aria-labelledby="loans-title">
        <h2 id="loans-title" className={s.h2}>
          {/* 데이터가 오면 "빌린 수/최대 권수"를 함께 보여 줍니다. */}
          빌린 책 {loans.data ? `${loans.data.length}/${RULES.maxLoans}` : ""}
        </h2>
        {loans.data?.length === 0 ? <p className={s.empty}>지금 빌린 책이 없습니다.</p> : null}
        <ul className={s.list}>
          {/* 책마다 연장할 수 없는 까닭을 미리 계산해 목록 글과 버튼에 함께 씁니다. */}
          {loans.data?.map((loan) => {
            const reason = renewBlockReason(loan);
            return (
              <li key={loan.id} className={s.item}>
                <div>
                  <Link className={s.itemTitle} to={`/books/${loan.bookId}`}>
                    {loan.title}
                  </Link>
                  <p className={s.meta}>
                    {formatDate(loan.dueAt)}까지 ·{" "}
                    {/* 연체면 붉은 글자(그래도 "n일 연체"라고 글로 함께 적음) */}
                    <span className={`${s.due} ${loan.overdueDays > 0 ? s.late : ""}`}>
                      {dueLabel(loan.dueAt)}
                    </span>
                    {reason ? ` · ${reason}` : ""}
                  </p>
                </div>
                <RenewButton loan={loan} onMessage={setMessage} />
              </li>
            );
          })}
        </ul>
      </section>

      <section className={s.section} aria-labelledby="reservations-title">
        <h2 id="reservations-title" className={s.h2}>
          예약 {reservations.data ? `${reservations.data.length}/${RULES.maxReservations}` : ""}
        </h2>
        {reservations.data?.length === 0 ? <p className={s.empty}>예약한 책이 없습니다.</p> : null}
        <ul className={s.list}>
          {reservations.data?.map((r) => (
            <li key={r.id} className={s.item}>
              <div>
                <Link className={s.itemTitle} to={`/books/${r.bookId}`}>
                  {r.title}
                </Link>
                <p className={s.meta}>
                  {/* 예약한 책이 돌아와 보관 중이면 찾아갈 기한을, 아니면 대기 순번을 보여 줍니다. */}
                  {r.status === "ready" && r.readyUntil ? (
                    <span className={s.ready}>
                      도착했습니다 · {formatDate(r.readyUntil)}까지 대출 데스크에서 찾아가세요
                    </span>
                  ) : (
                    `대기 ${r.position ?? "-"}번째 · ${formatDate(r.createdAt)} 예약`
                  )}
                </p>
              </div>
              <CancelReservationButton reservation={r} onMessage={setMessage} />
            </li>
          ))}
        </ul>
      </section>

      <section className={s.section} aria-labelledby="history-title">
        <h2 id="history-title" className={s.h2}>
          지난 대출
        </h2>
        {history.data?.length === 0 ? <p className={s.empty}>아직 반납한 책이 없습니다.</p> : null}
        <ul className={s.list}>
          {history.data?.slice(0, 10).map((loan) => (
            <li key={loan.id} className={s.item}>
              <div>
                <Link className={s.itemTitle} to={`/books/${loan.bookId}`}>
                  {loan.title}
                </Link>
                <p className={s.meta}>
                  {formatDate(loan.loanedAt)} 대출 ·{" "}
                  {loan.returnedAt ? formatDate(loan.returnedAt) : ""} 반납
                  {loan.overdueDays > 0 ? ` · ${loan.overdueDays}일 연체` : ""}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
