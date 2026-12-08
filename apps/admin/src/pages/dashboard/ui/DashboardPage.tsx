// [파일 설명] 대시보드: 오늘의 합계 카드, 최근 14일 대출 막대그래프, 분류별 누적 대출, 연체 목록, 많이 빌린 책
import { kdcClass } from "@r0/domain";
// hudPanel: 모서리 꺾쇠가 있는 HUD 패널 스타일
import { hudPanel } from "@r0/ui";
import { useQuery } from "@tanstack/react-query";
// Skeleton: 데이터를 받는 동안 보일 회색 자리 표시
import { Alert, Card, Col, Row, Skeleton, Statistic } from "antd";
import { Link } from "react-router";

import { keys, useApi } from "@/shared/api";
import { formatShortDate, useDocumentTitle } from "@/shared/lib";
import { ButtonLink, CardTitle, LoanStatusTag, PageHeader } from "@/shared/ui";

import * as s from "./dashboard.css.ts";

export function DashboardPage() {
  useDocumentTitle("대시보드");
  const api = useApi();
  // 통계(합계·날짜별·분류별·인기)를 한 번에 받습니다.
  const stats = useQuery({ queryKey: keys.stats, queryFn: () => api.stats() });
  // 연체 목록(대출 현황 화면과 같은 캐시 키라 그 화면에 가면 바로 보임)
  const overdue = useQuery({
    queryKey: keys.loans("overdue", ""),
    queryFn: () => api.loans("overdue"),
  });

  // 통계를 받지 못하면 오류 안내만 보입니다.
  if (stats.error) return <Alert type="error" title="통계를 불러오지 못했습니다." showIcon />;
  if (!stats.data) return <Skeleton active />;
  // 구조 분해: stats.data에서 필요한 값만 꺼냅니다.
  const { totals, loansByDay, byKdc, popular } = stats.data;
  // 막대 높이의 기준(가장 큰 값). 모두 0이어도 0으로 나누지 않게 최소 1
  const maxDay = Math.max(1, ...loansByDay.map((d) => d.count));
  const maxKdc = Math.max(1, ...byKdc.map((d) => d.loans));

  // 위쪽 합계 카드들. danger면 값을 위험 색으로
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
        extra={<ButtonLink to="/circulation">대출·반납 데스크 열기</ButtonLink>}
      />
      <Row gutter={[16, 16]}>
        {cards.map((c) => (
          // 화면 폭에 따라 한 줄에 2개(xs)·3개(md)·6개(xl)
          <Col key={c.title} xs={12} md={8} xl={4}>
            <Card className={hudPanel} variant="outlined">
              <Statistic
                title={c.title}
                value={c.value}
                suffix={c.suffix}
                // antd 6의 styles API로 값 글자색만 바꿉니다.
                styles={{ content: { color: c.danger ? "#ffb4a8" : "#effdff" } }}
              />
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]} className={s.row}>
        <Col xs={24} xl={14}>
          <Card title={<CardTitle>최근 14일 대출</CardTitle>} variant="outlined">
            {/* figure + figcaption: 그림(그래프)과 그 설명을 한 덩어리로 묶는 요소 */}
            <figure className={s.figure}>
              {/* 막대 그림은 눈으로만 보는 것이라 스크린리더에서 숨기고, 아래 표로 같은 내용을 읽힙니다. */}
              <div className={s.bars} aria-hidden="true">
                {loansByDay.map((d) => (
                  <div key={d.date} className={s.barCol}>
                    <span className={s.barValue}>{d.count}</span>
                    <span className={s.bar} style={{ height: `${(d.count / maxDay) * 100}%` }} />
                    <span className={s.barLabel}>
                      {/* 날짜만 있는 값에 한국 시간 정오를 붙여, 어느 시간대에서 보든 날짜가 하루 밀리지 않게 합니다. */}
                      {formatShortDate(`${d.date}T12:00:00+09:00`)}
                    </span>
                  </div>
                ))}
              </div>
              {/* 그래프 설명과 스크린리더용 표(화면 밖에 숨김) */}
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
                    {/* 막대 너비 = 대출 수 / 가장 많은 분류 × 100% */}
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
            // 카드 제목에 연체 건수를 넣습니다(받기 전에는 빈칸).
            title={<CardTitle>{`연체 ${overdue.data?.length ?? ""}건`}</CardTitle>}
            variant="outlined"
            // 카드 오른쪽 "모두 보기"는 대출 현황의 연체 탭으로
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
            {/* 순위라 순서 있는 목록(ol)을 씁니다. */}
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
