import { kdcClass } from "@r0/domain";
import { hudPanel } from "@r0/ui";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Card, Col, Row, Skeleton, Statistic } from "antd";
import { Link } from "react-router";

import { keys, useApi } from "@/shared/api";
import { formatShortDate, useDocumentTitle } from "@/shared/lib";
import { CardTitle, LoanStatusTag, PageHeader } from "@/shared/ui";

import * as s from "./dashboard.css.ts";

/** 대시보드: 오늘의 합계, 최근 14일 대출, 분류별 장서·대출, 연체 목록, 인기 도서 */
export function DashboardPage() {
  useDocumentTitle("대시보드");
  const api = useApi();
  const stats = useQuery({ queryKey: keys.stats, queryFn: () => api.stats() });
  const overdue = useQuery({
    queryKey: keys.loans("overdue", ""),
    queryFn: () => api.loans("overdue"),
  });

  if (stats.error) return <Alert type="error" title="통계를 불러오지 못했습니다." showIcon />;
  if (!stats.data) return <Skeleton active />;
  const { totals, loansByDay, byKdc, popular } = stats.data;
  const maxDay = Math.max(1, ...loansByDay.map((d) => d.count));
  const maxKdc = Math.max(1, ...byKdc.map((d) => d.loans));

  const cards = [
    { title: "장서", value: totals.books, suffix: "종" },
    { title: "복본", value: totals.copies, suffix: "권" },
    { title: "이용자", value: totals.patrons, suffix: "명" },
    { title: "대출 중", value: totals.activeLoans, suffix: "권" },
    { title: "연체", value: totals.overdueLoans, suffix: "권", danger: totals.overdueLoans > 0 },
    {
      title: "예약 대기 · 보관",
      value: `${totals.waitingReservations} · ${totals.readyReservations}`,
    },
  ];

  return (
    <>
      <PageHeader
        label="Log 00 · Overview"
        title="오늘의 도서관"
        description="대출·반납·예약 흐름을 한눈에 봅니다. 숫자는 실시간 데이터입니다."
        extra={
          <Link to="/circulation">
            <Button type="primary">대출·반납 데스크 열기</Button>
          </Link>
        }
      />
      <Row gutter={[16, 16]}>
        {cards.map((c) => (
          <Col key={c.title} xs={12} md={8} xl={4}>
            <Card className={hudPanel} variant="outlined">
              <Statistic
                title={c.title}
                value={c.value}
                suffix={c.suffix}
                styles={{ content: { color: c.danger ? "#ffb4a8" : "#effdff" } }}
              />
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]} className={s.row}>
        <Col xs={24} xl={14}>
          <Card title={<CardTitle>최근 14일 대출</CardTitle>} variant="outlined">
            <figure className={s.figure}>
              <div className={s.bars} aria-hidden="true">
                {loansByDay.map((d) => (
                  <div key={d.date} className={s.barCol}>
                    <span className={s.barValue}>{d.count}</span>
                    <span className={s.bar} style={{ height: `${(d.count / maxDay) * 100}%` }} />
                    <span className={s.barLabel}>
                      {formatShortDate(`${d.date}T12:00:00+09:00`)}
                    </span>
                  </div>
                ))}
              </div>
              <figcaption className={s.caption}>
                날짜별 대출 건수. 표로 보기:
                <table className={s.srTable}>
                  <thead>
                    <tr>
                      <th scope="col">날짜</th>
                      <th scope="col">대출</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loansByDay.map((d) => (
                      <tr key={d.date}>
                        <td>{d.date}</td>
                        <td>{d.count}건</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </figcaption>
            </figure>
          </Card>
        </Col>
        <Col xs={24} xl={10}>
          <Card title={<CardTitle>분류별 누적 대출</CardTitle>} variant="outlined">
            <ul className={s.kdcList}>
              {byKdc.map((k) => (
                <li key={k.kdc} className={s.kdcRow}>
                  <span className={s.kdcName}>
                    {k.kdc} {kdcClass(k.kdc).name}
                  </span>
                  <span className={s.kdcTrack} aria-hidden="true">
                    <span className={s.kdcFill} style={{ width: `${(k.loans / maxKdc) * 100}%` }} />
                  </span>
                  <span className={s.kdcValue}>
                    {k.loans}건 · {k.books}종
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} className={s.row}>
        <Col xs={24} xl={12}>
          <Card
            title={<CardTitle>{`연체 ${overdue.data?.length ?? ""}건`}</CardTitle>}
            variant="outlined"
            extra={<Link to="/loans?status=overdue">모두 보기</Link>}
          >
            {overdue.data?.length === 0 ? <p>연체된 책이 없습니다.</p> : null}
            <ul className={s.simpleList}>
              {overdue.data?.slice(0, 6).map((l) => (
                <li key={l.id} className={s.simpleItem}>
                  <span>
                    <strong>{l.title}</strong>
                    <br />
                    <span className={s.muted}>
                      {l.patronName}({l.cardNo}) · {l.copyId}
                    </span>
                  </span>
                  <LoanStatusTag loan={l} />
                </li>
              ))}
            </ul>
          </Card>
        </Col>
        <Col xs={24} xl={12}>
          <Card
            title={<CardTitle>많이 빌린 책</CardTitle>}
            variant="outlined"
            extra={<Link to="/books?sort=popular">장서에서 보기</Link>}
          >
            <ol className={s.simpleList}>
              {popular.map((b) => (
                <li key={b.id} className={s.simpleItem}>
                  <Link to={`/books/${b.id}`}>{b.title}</Link>
                  <span className={s.muted}>{b.loanCount}회</span>
                </li>
              ))}
            </ol>
          </Card>
        </Col>
      </Row>
    </>
  );
}
