// 장서 다양화 시드: 분류별로 고른 대표 도서·음반을 YES24 Open API로 찾아 src/snapshot/yes24-books.json에 쓴다.
// 서지 정보(제목·저자·출판사·출간 연도·쪽수·식별번호)와 표지·상품 주소만 담고 책소개 글은 넣지 않는다.
// 분류(KDC·세부 분류)는 아래 표가 정한다. 호출은 분류별 1~2회 수준의 소량이다(YES24 약관: 전체 수집 금지).
// 실행: YES24_API_KEY=… pnpm snapshot:yes24 (네트워크 필요, 요청 사이 0.2초 쉼)
import { writeFile } from "node:fs/promises";
import path from "node:path";

import * as z from "zod/mini";

const apiKey = process.env["YES24_API_KEY"];
if (!apiKey) throw new Error("YES24_API_KEY 환경 변수가 필요합니다.");
const key: string = apiKey;

type Kind = "book" | "music";
interface Pick {
  kind: Kind;
  kdc: string;
  category: string;
  /** 검색어 */
  query: string;
  /** 결과 제목에 들어 있어야 하는 말(다른 책을 고르지 않도록) */
  must: string;
  /** 결과 저자에 들어 있어야 하는 말(같은 제목의 다른 책을 고르지 않도록) */
  by?: string;
}

const b = (kdc: string, category: string, query: string, must = query, by?: string): Pick => ({
  kind: "book",
  kdc,
  category,
  query,
  must,
  ...(by ? { by } : {}),
});
const m = (category: string, query: string, must = query): Pick => ({
  kind: "music",
  kdc: "600",
  category,
  query,
  must,
});

const PICKS: Pick[] = [
  // 000 총류: 독서·컴퓨터
  b("000", "총류", "독서의 기술"),
  b("000", "컴퓨터", "클린 코드"),
  b("000", "컴퓨터", "이펙티브 자바", "이펙티브"),
  b("000", "컴퓨터", "혼자 공부하는 파이썬", "파이썬"),
  b("000", "컴퓨터", "리팩터링"),
  b("000", "컴퓨터", "프로그래머의 길 멘토에게 묻다", "프로그래머"),
  b("000", "컴퓨터", "Do it 점프 투 파이썬", "파이썬"),
  // 100 철학·심리
  b("100", "서양철학", "정의란 무엇인가"),
  b("100", "서양철학", "소크라테스 익스프레스", "소크라테스"),
  b("100", "동양철학", "논어 공자 번역", "논어"),
  b("100", "심리학", "미움받을 용기"),
  b("100", "심리학", "생각에 관한 생각"),
  b("100", "심리학", "죽음의 수용소에서"),
  // 200 종교
  b("200", "불교", "금강경"),
  b("200", "불교", "법구경"),
  b("200", "기독교", "순전한 기독교 C.S. 루이스", "순전한 기독교"),
  b("200", "종교", "달라이 라마의 행복론", "행복"),
  // 300 사회과학
  b("300", "경제학", "국부론"),
  b("300", "경제학", "21세기 자본"),
  b("300", "경제학", "넛지"),
  b("300", "경제학", "경제학 콘서트", "경제학"),
  b("300", "정치학", "정치학 입문", "정치"),
  b("300", "사회학", "사회학적 상상력", "사회학"),
  b("300", "경영학", "린 스타트업", "스타트업"),
  b("300", "경영학", "제로 투 원"),
  // 400 자연과학
  b("400", "천문학", "코스모스 칼 세이건", "코스모스", "세이건"),
  b("400", "생물학", "이기적 유전자"),
  b("400", "물리학", "시간의 역사"),
  b("400", "물리학", "엘러건트 유니버스", "유니버스"),
  b("400", "수학", "수학의 정석", "수학"),
  b("400", "생물학", "다윈 종의 기원 인류의 기원", "종의 기원", "다윈"),
  b("400", "화학", "화학 이야기", "화학"),
  b("400", "과학", "과학혁명의 구조"),
  // 500 기술과학
  b("500", "요리", "백종원의 집밥 메뉴", "백종원"),
  b("500", "요리", "한식 요리 레시피", "요리"),
  b("500", "건강", "건강하게 나이 든다는 것", "건강"),
  b("500", "건축", "나는 건축가다", "건축"),
  b("500", "건축", "어디서 살 것인가 유현준", "어디서 살 것인가"),
  b("500", "공학", "공학 입문", "공학"),
  b("500", "의학", "의학의 역사", "의학"),
  b("500", "농업", "텃밭 가꾸기", "텃밭"),
  // 600 예술
  b("600", "미술", "서양미술사"),
  b("600", "미술", "미술관에 간 화학자", "미술관"),
  b("600", "음악", "클래식 수업", "클래식"),
  b("600", "영화", "영화 연출론", "영화"),
  b("600", "만화", "슬램덩크 1", "슬램덩크"),
  b("600", "사진", "사진 잘 찍는 법", "사진"),
  // 700 언어
  b("700", "일본어", "일본어 첫걸음", "일본어"),
  b("700", "중국어", "중국어 첫걸음", "중국어"),
  b("700", "영어", "영어 회화 100일의 기적", "영어"),
  b("700", "영어", "영어 단어 암기", "영어"),
  b("700", "국어", "우리말 어원 사전", "우리말"),
  b("700", "국어", "한글 맞춤법", "맞춤법"),
  // 800 문학: 판타지·SF·라이트 노벨
  b("800", "판타지소설", "해리 포터와 마법사의 돌", "해리 포터"),
  b("800", "판타지소설", "반지의 제왕", "반지의 제왕"),
  b("800", "판타지소설", "호빗"),
  b("800", "판타지소설", "나니아 연대기", "나니아"),
  b("800", "판타지소설", "어스시의 마법사", "어스시"),
  b("800", "판타지소설", "눈물을 마시는 새", "눈물을 마시는 새"),
  b("800", "판타지소설", "드래곤 라자", "드래곤"),
  b("800", "판타지소설", "달러구트 꿈 백화점 1", "달러구트"),
  b("800", "SF소설", "듄 프랭크 허버트", "듄", "허버트"),
  b("800", "SF소설", "파운데이션", "파운데이션"),
  b("800", "SF소설", "삼체"),
  b("800", "SF소설", "지구 끝의 온실", "지구 끝의 온실"),
  b("800", "SF소설", "우리가 빛의 속도로 갈 수 없다면", "빛의 속도"),
  b("800", "SF소설", "엔더의 게임", "엔더"),
  b("800", "SF소설", "은하수를 여행하는 히치하이커를 위한 안내서", "히치하이커"),
  b("800", "SF소설", "화성 연대기", "화성"),
  b("800", "라이트노벨", "소드 아트 온라인 1", "소드 아트 온라인"),
  b("800", "라이트노벨", "스즈미야 하루히의 우울", "하루히"),
  b("800", "라이트노벨", "오버로드 1", "오버로드"),
  b("800", "라이트노벨", "이 멋진 세계에 축복을 1", "축복"),
  b("800", "라이트노벨", "Re 제로부터 시작하는 이세계 생활 1 소설", "제로부터"),
  b("800", "라이트노벨", "여동생만 있으면 돼 1", "여동생만"),
  // 900 역사·여행
  b("900", "세계사", "사피엔스"),
  b("900", "세계사", "총 균 쇠", "총"),
  b("900", "한국사", "난중일기"),
  b("900", "한국사", "한국사 이야기", "한국사"),
  b("900", "세계사", "세계사 편력", "세계사"),
  b("900", "기행", "일본 여행 가이드북", "일본"),
  // 음반(KDC 600 예술, 음악)
  m("가요", "아이유", "아이유"),
  m("가요", "뉴진스", "뉴진스"),
  m("가요", "방탄소년단", "방탄소년단"),
  m("가요", "김광석", "김광석"),
  m("가요", "봄여름가을겨울", "봄여름가을겨울"),
  m("팝", "Queen Greatest Hits", "Queen"),
  m("팝", "The Beatles Abbey Road", "Beatles"),
  m("재즈", "Miles Davis Kind of Blue", "Miles Davis"),
  m("클래식", "조성진 쇼팽", "조성진"),
  m("클래식", "베토벤 교향곡 9번", "베토벤"),
  m("클래식", "정경화 바이올린", "정경화"),
  m("OST", "겨울연가 OST", "OST"),
];

const itemSchema = z.object({
  title: z._default(z.string(), ""),
  author: z._default(z.string(), ""),
  publisher: z._default(z.string(), ""),
  isbn13: z._default(z.string(), ""),
  publishDate: z._default(z.string(), ""),
  pages: z._default(z.nullable(z.number()), null),
  cover: z._default(z.string(), ""),
  link: z._default(z.string(), ""),
  goodsSortNm: z._default(z.string(), ""),
  goodsType: z._default(z.string(), ""),
});
const listSchema = z.object({ data: z.object({ items: z._default(z.array(itemSchema), []) }) });

const compact = (s: string) => s.replace(/[\s·.,:;'"「」『』()[\]!?-]/g, "").toLowerCase();

/** 저자 칸의 역할 표시(저·역·글·그림)를 걷어 낸다. */
function cleanAuthor(author: string): string {
  return author
    .split(",")
    .map((a) =>
      a
        .replace(/\([^)]*\)/g, "")
        .replace(/\s+(저|역|글|그림|지음|옮김|엮음|감수|공저|편저|편)$/, "")
        .trim(),
    )
    .filter(Boolean)
    .slice(0, 2)
    .join(", ");
}

const out: unknown[] = [];
const seen = new Set<string>();
const misses: string[] = [];
for (const pick of PICKS) {
  const url = new URL("https://apis.yes24.com/v1/goods/itemList");
  url.search = new URLSearchParams({
    query: pick.query,
    category: pick.kind === "music" ? "MUSIC" : "BOOK",
    sort: "RELATION",
    pageSize: "20",
    detail: "Y",
  }).toString();
  const res = await fetch(url, { headers: { "X-Api-Key": key } });
  await new Promise((r) => setTimeout(r, 200));
  const items = res.ok ? listSchema.parse(await res.json()).data.items : [];
  const hit = items.find(
    (i) =>
      compact(i.title).includes(compact(pick.must)) &&
      /^\d{13}$/.test(i.isbn13) &&
      (pick.kind === "music" || /^97[89]/.test(i.isbn13)) &&
      i.cover.startsWith("https://") &&
      !seen.has(i.isbn13) &&
      (!pick.by || compact(i.author).includes(compact(pick.by))) &&
      // 음반은 CD·LP만(캘린더·굿즈 제외), 세트·한정판·어린이용·만화판은 건너뛴다
      (pick.kind === "book" || /^(CD|LP)/i.test(i.goodsType)) &&
      !/세트|한정판|박스|패키지|굿즈|캘린더|백팩|포스터|어린이|열 살|코믹|만화로/.test(i.title),
  );
  if (!hit) {
    misses.push(`${pick.category}/${pick.query}`);
    continue;
  }
  seen.add(hit.isbn13);
  out.push({
    kind: pick.kind,
    isbn13: hit.isbn13,
    title: hit.title.trim(),
    // 음반은 아티스트 칸이 비는 일이 있어 검색한 이름으로 채운다.
    author: cleanAuthor(hit.author) || (pick.kind === "music" ? pick.must : "저자 미상"),
    publisher: hit.publisher || (pick.kind === "music" ? "발매사 미상" : "출판사 미상"),
    pubYear: Number(hit.publishDate.slice(0, 4)) || 2000,
    pages: hit.pages && hit.pages > 0 ? hit.pages : null,
    kdc: pick.kdc,
    category: pick.category,
    coverUrl: hit.cover,
    coverCredit: "표지: YES24",
    source: "yes24",
    sourceUrl: hit.link || null,
  });
}

const file = path.join(import.meta.dirname, "../src/snapshot/yes24-books.json");
await writeFile(file, `${JSON.stringify(out, null, 2)}\n`);
console.info(`YES24 시드 ${out.length}/${PICKS.length}종`);
if (misses.length > 0) console.info("못 찾음:", misses.join(", "));
