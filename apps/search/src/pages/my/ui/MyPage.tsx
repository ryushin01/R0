import { renewBlockReason, RULES } from "@r0/domain";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, Navigate } from "react-router";

import { keys, useApi, useCurrentUser } from "@/shared/api";
import { dueLabel, formatDate, useDocumentTitle } from "@/shared/lib";

import { CancelReservationButton, RenewButton } from "./LoanActions.tsx";
import * as s from "./my.css.ts";

/** 내 서재: 빌린 책(연장), 예약(취소), 지난 대출 */
export function MyPage() {
  useDocumentTitle("내 서재");
  const user = useCurrentUser();
  const api = useApi();
  const [message, setMessage] = useState("");
  const enabled = Boolean(user);
  const me = useQuery({ queryKey: keys.me, queryFn: () => api.me(), enabled });
  const loans = useQuery({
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

  if (!user) return <Navigate to="/login?next=/my" replace />;

  return (
    <div className={s.page}>
      <h1 className={s.title}>My Shelf</h1>
      <p className={s.who}>
        {user.name}님 · 이용증 {user.cardNo} · 한 번에 {RULES.maxLoans}권, {RULES.loanDays}일 동안
        빌릴 수 있습니다.
      </p>
      {me.data?.status === "suspended" ? (
        <p className={s.suspended} role="alert">
          연체로 {me.data.suspendedUntil ? `${formatDate(me.data.suspendedUntil)}까지 ` : ""}대출이
          정지되었습니다.
        </p>
      ) : null}
      <p className={s.message} role="status">
        {message}
      </p>

      <section className={s.section} aria-labelledby="loans-title">
        <h2 id="loans-title" className={s.h2}>
          빌린 책 {loans.data ? `${loans.data.length}/${RULES.maxLoans}` : ""}
        </h2>
        {loans.data?.length === 0 ? <p className={s.empty}>지금 빌린 책이 없습니다.</p> : null}
        <ul className={s.list}>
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
