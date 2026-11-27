// 장서 확대(1.2.0)에 넣을 도서·음반 목록. 사람이 정하는 것은 제목·저자(또는 아티스트)·분류뿐이고,
// ISBN·바코드·출판사·연도·쪽수는 build-expansion.mts가 Open Library·MusicBrainz(모두 CC0)에서 찾아 채운다.
// 두 곳에 없는 도서만 YES24 Open API 검색 결과(서지·상품 링크)를 쓴다. 찾지 못하면 스냅숏에서 뺀다.

export interface BookPick {
  title: string;
  author: string;
  /** KDC 주류(000~900) */
  kdc: string;
  /** 화면에 보일 분야(장르) */
  category: string;
  /** Open Library·YES24 저자 칸과 대조할 표기(| 로 여럿) */
  match: string;
  /** 국내 판의 제목이 다를 때 YES24에서 찾을 제목(예: 미스트본 → 마지막 제국) */
  alt?: string;
}

export interface AlbumPick {
  title: string;
  artist: string;
  /** 화면에 보일 분야(장르). 음반은 KDC 600(예술·음악)으로 둔다. */
  category: string;
  /** MusicBrainz 아티스트 이름과 대조할 표기(| 로 여럿) */
  match: string;
}

const book =
  (kdc: string, category: string) =>
  (title: string, author: string, match: string, alt?: string): BookPick => ({
    title,
    author,
    kdc,
    category,
    match,
    ...(alt ? { alt } : {}),
  });

const mystery = book("800", "추리소설");
const fantasy = book("800", "판타지소설");
const sf = book("800", "SF소설");
const lightNovel = book("800", "라이트노벨");
const japanese = book("800", "일본소설");
const english = book("800", "영미소설");
const european = book("800", "유럽소설");
const korean = book("800", "한국소설");
const classicKo = book("800", "한국고전");
const chinese = book("800", "중국소설");
const martial = book("800", "무협소설");
const horror = book("800", "호러소설");
const youth = book("800", "청소년·동화");
const essay = book("800", "에세이");
const poem = book("800", "한국시");
const comics = book("600", "만화");
const philosophy = book("100", "서양철학");
const social = book("300", "사회과학");
const economy = book("300", "경제경영");
const selfHelp = book("100", "자기계발");
const science = book("400", "교양과학");
const computer = book("000", "컴퓨터");
const history = book("900", "역사");

export const bookPicks: BookPick[] = [
  // 추리소설
  mystery("그리고 아무도 없었다", "애거서 크리스티", "christie|크리스티"),
  mystery("애크로이드 살인사건", "애거서 크리스티", "christie|크리스티"),
  mystery("오리엔트 특급 살인", "애거서 크리스티", "christie|크리스티"),
  mystery("나일 강의 죽음", "애거서 크리스티", "christie|크리스티"),
  mystery("ABC 살인 사건", "애거서 크리스티", "christie|크리스티"),
  mystery("주홍색 연구", "아서 코난 도일", "doyle|도일"),
  mystery("바스커빌가의 개", "아서 코난 도일", "doyle|도일"),
  mystery("괴도 신사 아르센 뤼팽", "모리스 르블랑", "leblanc|르블랑"),
  mystery("모르그 가의 살인", "에드거 앨런 포", "poe|포"),
  mystery("Y의 비극", "엘러리 퀸", "queen|퀸"),
  mystery("환상의 여인", "윌리엄 아이리시", "irish|아이리시"),
  mystery("몰타의 매", "대실 해밋", "hammett|해밋"),
  mystery("빅 슬립", "레이먼드 챈들러", "chandler|챈들러"),
  mystery("기나긴 이별", "레이먼드 챈들러", "chandler|챈들러"),
  mystery("장미의 이름", "움베르토 에코", "eco|에코"),
  mystery("양들의 침묵", "토머스 해리스", "harris|해리스"),
  mystery("다빈치 코드", "댄 브라운", "brown|브라운"),
  mystery("밀레니엄 1", "스티그 라르손", "larsson|라르손"),
  mystery("나를 찾아줘", "길리언 플린", "flynn|플린"),
  mystery("시인", "마이클 코넬리", "connelly|코넬리"),
  mystery("용의자 X의 헌신", "히가시노 게이고", "higashino|히가시노"),
  mystery("백야행", "히가시노 게이고", "higashino|히가시노"),
  mystery("악의", "히가시노 게이고", "higashino|히가시노"),
  mystery("붉은 손가락", "히가시노 게이고", "higashino|히가시노"),
  mystery("화차", "미야베 미유키", "miyabe|미야베"),
  mystery("모방범", "미야베 미유키", "miyabe|미야베"),
  mystery("점과 선", "마쓰모토 세이초", "matsumoto|마쓰모토|마츠모토"),
  mystery("고백", "미나토 가나에", "minato|미나토"),
  mystery("십각관의 살인", "아야쓰지 유키토", "ayatsuji|아야쓰지|아야츠지"),
  mystery("13계단", "다카노 가즈아키", "takano|다카노"),
  mystery("제노사이드", "다카노 가즈아키", "takano|다카노"),
  mystery("우부메의 여름", "교고쿠 나쓰히코", "kyogoku|kyōgoku|교고쿠"),
  mystery("7년의 밤", "정유정", "정유정|chŏng yu|jeong yu"),
  mystery("비블리아 고서당 사건수첩", "미카미 엔", "mikami|미카미"),
  // 판타지소설
  fantasy("왕좌의 게임", "조지 R. R. 마틴", "martin|마틴"),
  fantasy("바람의 이름", "패트릭 로스퍼스", "rothfuss|로스퍼스"),
  fantasy("미스트본", "브랜던 샌더슨", "sanderson|샌더슨", "마지막 제국"),
  fantasy("아메리칸 갓", "닐 게이먼", "gaiman|게이먼"),
  fantasy("네버웨어", "닐 게이먼", "gaiman|게이먼"),
  fantasy("끝없는 이야기", "미하엘 엔데", "ende|엔데"),
  fantasy("모모", "미하엘 엔데", "ende|엔데"),
  fantasy("이상한 나라의 앨리스", "루이스 캐럴", "carroll|캐럴|캐롤"),
  fantasy("오즈의 마법사", "L. 프랭크 바움", "baum|바움"),
  fantasy("피터 팬", "J. M. 배리", "barrie|배리"),
  fantasy("황금 나침반", "필립 풀먼", "pullman|풀먼"),
  fantasy("퍼시 잭슨과 번개 도둑", "릭 라이어던", "riordan|라이어던"),
  fantasy("하울의 움직이는 성", "다이애나 윈 존스", "jones|존스"),
  fantasy("실마릴리온", "J. R. R. 톨킨", "tolkien|톨킨"),
  fantasy("에라곤", "크리스토퍼 파올리니", "paolini|파올리니"),
  fantasy("해리 포터와 비밀의 방", "J. K. 롤링", "rowling|롤링"),
  fantasy("해리 포터와 아즈카반의 죄수", "J. K. 롤링", "rowling|롤링"),
  fantasy("십이국기", "오노 후유미", "ono|오노"),
  fantasy("피를 마시는 새", "이영도", "이영도|yi yŏng|lee young"),
  fantasy("퓨처 워커", "이영도", "이영도|yi yŏng|lee young"),
  fantasy("룬의 아이들", "전민희", "전민희|chŏn min|jeon min"),
  fantasy("세월의 돌", "전민희", "전민희|chŏn min|jeon min"),
  fantasy("보건교사 안은영", "정세랑", "정세랑|chŏng se|chung se"),
  fantasy("나미야 잡화점의 기적", "히가시노 게이고", "higashino|히가시노"),
  fantasy("전지적 독자 시점", "싱숑", "싱숑"),
  fantasy("나 혼자만 레벨업", "추공", "추공"),
  fantasy("달빛 조각사", "남희성", "남희성"),
  fantasy("위저드 베이커리", "구병모", "구병모|ku pyŏng|gu byeong"),
  // SF소설
  sf("1984", "조지 오웰", "orwell|오웰"),
  sf("멋진 신세계", "올더스 헉슬리", "huxley|헉슬리"),
  sf("화씨 451", "레이 브래드버리", "bradbury|브래드버리"),
  sf("안드로이드는 전기양의 꿈을 꾸는가", "필립 K. 딕", "dick|딕"),
  sf("뉴로맨서", "윌리엄 깁슨", "gibson|깁슨"),
  sf("어둠의 왼손", "어슐러 K. 르 귄", "le guin|르 귄|르귄"),
  sf("빼앗긴 자들", "어슐러 K. 르 귄", "le guin|르 귄|르귄"),
  sf("솔라리스", "스타니스와프 렘", "lem|렘"),
  sf("2001 스페이스 오디세이", "아서 C. 클라크", "clarke|클라크"),
  sf("유년기의 끝", "아서 C. 클라크", "clarke|클라크"),
  sf("아이, 로봇", "아이작 아시모프", "asimov|아시모프"),
  sf("당신 인생의 이야기", "테드 창", "chiang|창"),
  sf("숨", "테드 창", "chiang|창"),
  sf("마션", "앤디 위어", "weir|위어"),
  sf("프로젝트 헤일메리", "앤디 위어", "weir|위어"),
  sf("레디 플레이어 원", "어니스트 클라인", "cline|클라인"),
  sf("프랑켄슈타인", "메리 셸리", "shelley|셸리"),
  sf("해저 2만 리", "쥘 베른", "verne|베른"),
  sf("타임머신", "H. G. 웰스", "wells|웰스"),
  sf("우주 전쟁", "H. G. 웰스", "wells|웰스"),
  sf("하이페리온", "댄 시먼스", "simmons|시먼스", "히페리온"),
  sf("스노 크래시", "닐 스티븐슨", "stephenson|스티븐슨"),
  sf("나를 보내지 마", "가즈오 이시구로", "ishiguro|이시구로"),
  sf("클라라와 태양", "가즈오 이시구로", "ishiguro|이시구로"),
  sf("시녀 이야기", "마거릿 애트우드", "atwood|애트우드"),
  sf("종이 동물원", "켄 리우", "liu|리우"),
  sf("은하영웅전설 1", "다나카 요시키", "tanaka|다나카"),
  sf("시간을 달리는 소녀", "쓰쓰이 야스타카", "tsutsui|쓰쓰이|츠츠이"),
  sf("방금 떠나온 세계", "김초엽", "김초엽|kim cho"),
  sf("천 개의 파랑", "천선란", "천선란"),
  sf("저주토끼", "정보라", "정보라|chung bora|chŏng bo"),
  // 라이트노벨(일본)
  lightNovel("늑대와 향신료 1", "하세쿠라 이스나", "hasekura|하세쿠라"),
  lightNovel("작안의 샤나 1", "다카하시 야시치로", "takahashi|타카하시|다카하시"),
  lightNovel("어떤 마술의 금서목록 1", "카마치 카즈마", "kamachi|카마치|가마치"),
  lightNovel("역시 내 청춘 러브코메디는 잘못됐다 1", "와타리 와타루", "watari|와타리"),
  lightNovel("바케모노가타리", "니시오 이신", "nisio|nishio|니시오"),
  lightNovel("키노의 여행 1", "시구사와 케이이치", "sigsawa|shigusawa|시구사와"),
  lightNovel("마법과고교의 열등생 1", "사토 츠토무", "sato|사토"),
  lightNovel("데이트 어 라이브 1", "타치바나 코우시", "tachibana|타치바나|다치바나"),
  lightNovel("노 게임 노 라이프 1", "카미야 유우", "kamiya|카미야|가미야", "노게임 노라이프 1"),
  lightNovel("전생했더니 슬라임이었던 건에 대하여 1", "후세", "fuse|후세"),
  lightNovel("무직전생 1", "리후진나 마고노테", "rifujin|리후진나"),
  lightNovel("제로의 사역마 1", "야마구치 노보루", "yamaguchi|야마구치"),
  lightNovel("풀 메탈 패닉! 1", "가토 쇼지", "gatoh|gato|가토|가토우"),
  lightNovel("문학소녀와 죽고 싶은 광대", "노무라 미즈키", "nomura|노무라"),
  lightNovel("86 에이티식스 1", "아사토 아사토", "asato|아사토"),
  lightNovel("던전에서 만남을 추구하면 안 되는 걸까 1", "오모리 후지노", "omori|ōmori|오모리"),
  lightNovel("약사의 혼잣말 1", "휴우가 나츠", "hyuuga|hyūga|휴우가|휴가"),
  lightNovel("스파이 교실 1", "타케마치", "takemachi|타케마치|다케마치"),
  lightNovel(
    "청춘 돼지는 바니걸 선배의 꿈을 꾸지 않는다",
    "카모시다 하지메",
    "kamoshida|카모시다|가모시다",
  ),
  lightNovel("사쿠라장의 애완그녀 1", "카모시다 하지메", "kamoshida|카모시다|가모시다"),
  lightNovel("너의 췌장을 먹고 싶어", "스미노 요루", "sumino|스미노"),
  lightNovel("하이스쿨 DxD 1", "이시부미 이치에이", "ishibumi|이시부미"),
  // 일본소설
  japanese("노르웨이의 숲", "무라카미 하루키", "murakami|무라카미"),
  japanese("1Q84 1", "무라카미 하루키", "murakami|무라카미"),
  japanese("인간 실격", "다자이 오사무", "dazai|다자이"),
  japanese("설국", "가와바타 야스나리", "kawabata|가와바타"),
  japanese("나는 고양이로소이다", "나쓰메 소세키", "natsume|나쓰메|나츠메"),
  japanese("키친", "요시모토 바나나", "yoshimoto|요시모토"),
  japanese("냉정과 열정 사이 Rosso", "에쿠니 가오리", "ekuni|에쿠니"),
  japanese("편의점 인간", "무라타 사야카", "murata|무라타"),
  japanese("츠바키 문구점", "오가와 이토", "ogawa|오가와"),
  japanese("라쇼몬", "아쿠타가와 류노스케", "akutagawa|아쿠타가와"),
  japanese("금각사", "미시마 유키오", "mishima|미시마"),
  japanese("박사가 사랑한 수식", "오가와 요코", "ogawa|오가와"),
  // 영미소설
  english("제인 에어", "샬럿 브론테", "brontë|bronte|브론테"),
  english("호밀밭의 파수꾼", "J. D. 샐린저", "salinger|샐린저"),
  english("앵무새 죽이기", "하퍼 리", "lee|리"),
  english("동물농장", "조지 오웰", "orwell|오웰"),
  english("모비 딕", "허먼 멜빌", "melville|멜빌"),
  english("작은 아씨들", "루이자 메이 올콧", "alcott|올콧|올컷"),
  english("빨강 머리 앤", "루시 모드 몽고메리", "montgomery|몽고메리"),
  english("가재가 노래하는 곳", "델리아 오언스", "owens|오언스"),
  english("파친코", "이민진", "lee|이민진"),
  english("미 비포 유", "조조 모예스", "moyes|모예스"),
  english("셜록 홈즈의 모험", "아서 코난 도일", "doyle|도일"),
  english("햄릿", "윌리엄 셰익스피어", "shakespeare|셰익스피어"),
  // 유럽·러시아·중남미 소설
  european("죄와 벌", "표도르 도스토옙스키", "dostoevsky|dostoyevsky|도스토"),
  european("카라마조프가의 형제들", "표도르 도스토옙스키", "dostoevsky|dostoyevsky|도스토"),
  european("안나 카레니나", "레프 톨스토이", "tolstoy|톨스토이"),
  european("변신", "프란츠 카프카", "kafka|카프카"),
  european("이방인", "알베르 카뮈", "camus|카뮈|까뮈"),
  european("페스트", "알베르 카뮈", "camus|카뮈|까뮈"),
  european("데미안", "헤르만 헤세", "hesse|헤세"),
  european("수레바퀴 아래서", "헤르만 헤세", "hesse|헤세"),
  european("젊은 베르테르의 슬픔", "요한 볼프강 폰 괴테", "goethe|괴테"),
  european("파우스트", "요한 볼프강 폰 괴테", "goethe|괴테"),
  european("돈키호테", "미겔 데 세르반테스", "cervantes|세르반테스"),
  european("레 미제라블", "빅토르 위고", "hugo|위고"),
  european("마담 보바리", "귀스타브 플로베르", "flaubert|플로베르"),
  european("그리스인 조르바", "니코스 카잔차키스", "kazantzakis|카잔차키스"),
  european("백년의 고독", "가브리엘 가르시아 마르케스", "garcía|garcia|마르케스"),
  // 한국소설
  korean("아몬드", "손원평", "손원평|son won"),
  korean("불편한 편의점", "김호연", "김호연|kim ho"),
  korean("쇼코의 미소", "최은영", "최은영|ch'oe ŭn|choi eun"),
  korean("밝은 밤", "최은영", "최은영|ch'oe ŭn|choi eun"),
  korean("시선으로부터", "정세랑", "정세랑|chŏng se|chung se"),
  korean("피프티 피플", "정세랑", "정세랑|chŏng se|chung se"),
  korean("완득이", "김려령", "김려령|kim ryŏ|kim ryeo"),
  korean("파과", "구병모", "구병모|ku pyŏng|gu byeong"),
  korean("난장이가 쏘아올린 작은 공", "조세희", "조세희|cho se"),
  korean("광장", "최인훈", "최인훈|ch'oe in|choi in"),
  korean("하얼빈", "김훈", "김훈|kim hun"),
  korean("대도시의 사랑법", "박상영", "박상영|pak sang|park sang"),
  korean("이토록 평범한 미래", "김연수", "김연수|kim yŏn|kim yeon"),
  korean("구의 증명", "최진영", "최진영|ch'oe chin|choi jin"),
  korean("토지 1", "박경리", "박경리|pak kyŏng|park kyung"),
  korean("메밀꽃 필 무렵", "이효석", "이효석|yi hyo|lee hyo"),
  korean("운수 좋은 날", "현진건", "현진건|hyŏn chin|hyun jin"),
  // 한국 고전·중국 고전 소설·무협
  classicKo("홍길동전", "허균", "허균|hŏ kyun|heo gyun"),
  classicKo("구운몽", "김만중", "김만중|kim man"),
  classicKo("춘향전", "작자 미상", "__none__"),
  classicKo("열하일기", "박지원", "박지원|pak chi|park ji"),
  chinese("삼국지 1", "나관중", "나관중|luo guanzhong|이문열"),
  chinese("서유기 1", "오승은", "오승은|wu cheng"),
  chinese("수호지 1", "시내암", "시내암|shi nai"),
  chinese("아Q정전", "루쉰", "lu xun|루쉰|노신"),
  martial("사조영웅전 1", "김용", "jin yong|김용|진융"),
  martial("의천도룡기 1", "김용", "jin yong|김용|진융"),
  martial("소오강호 1", "김용", "jin yong|김용|진융"),
  martial("묵향 1", "전동조", "전동조"),
  martial("화산귀환 1", "비가", "비가"),
  // 호러소설
  horror("그것", "스티븐 킹", "king|킹"),
  horror("샤이닝", "스티븐 킹", "king|킹"),
  horror("드라큘라", "브램 스토커", "stoker|스토커"),
  horror("링", "스즈키 고지", "suzuki|스즈키"),
  horror("검은 집", "기시 유스케", "kishi|기시"),
  // 청소년·동화
  youth("마당을 나온 암탉", "황선미", "황선미|hwang sŏn|hwang sun"),
  youth("샬롯의 거미줄", "E. B. 화이트", "white|화이트"),
  youth("갈매기의 꿈", "리처드 바크", "bach|바크"),
  youth("찰리와 초콜릿 공장", "로알드 달", "dahl|달"),
  youth("마틸다", "로알드 달", "dahl|달"),
  youth("소피의 세계", "요슈타인 가아더", "gaarder|가아더"),
  // 에세이·시
  essay("언어의 온도", "이기주", "이기주"),
  essay("월든", "헨리 데이비드 소로", "thoreau|소로"),
  essay("나는 나로 살기로 했다", "김수현", "김수현"),
  essay("보통의 존재", "이석원", "이석원"),
  poem("하늘과 바람과 별과 시", "윤동주", "윤동주|yun tong|yun dong"),
  poem("님의 침묵", "한용운", "한용운|han yong"),
  poem("입 속의 검은 잎", "기형도", "기형도|ki hyŏng|ki hyeong"),
  // 만화·그래픽노블
  comics("쥐", "아트 슈피겔만", "spiegelman|슈피겔만"),
  comics("페르세폴리스", "마르잔 사트라피", "satrapi|사트라피"),
  comics("미생 1", "윤태호", "윤태호"),
  comics("원피스 1", "오다 에이치로", "oda|오다"),
  comics("드래곤볼 1", "토리야마 아키라", "toriyama|토리야마|도리야마"),
  comics("진격의 거인 1", "이사야마 하지메", "isayama|이사야마"),
  comics("강철의 연금술사 1", "아라카와 히로무", "arakawa|아라카와"),
  comics("조선왕조실록 1", "박시백", "박시백"),
  // 인문·사회·과학·컴퓨터
  philosophy("국가", "플라톤", "plato|플라톤"),
  philosophy("니코마코스 윤리학", "아리스토텔레스", "aristotle|아리스토텔레스"),
  philosophy("차라투스트라는 이렇게 말했다", "프리드리히 니체", "nietzsche|니체"),
  philosophy("군주론", "니콜로 마키아벨리", "machiavelli|마키아벨리"),
  social("팩트풀니스", "한스 로슬링", "rosling|로슬링"),
  social("호모 데우스", "유발 하라리", "harari|하라리"),
  social("지적 대화를 위한 넓고 얕은 지식", "채사장", "채사장"),
  social("역사란 무엇인가", "E. H. 카", "carr|카"),
  economy("부자 아빠 가난한 아빠", "로버트 기요사키", "kiyosaki|기요사키"),
  economy("돈의 속성", "김승호", "김승호"),
  economy("부의 추월차선", "엠제이 드마코", "demarco|드마코"),
  selfHelp("아주 작은 습관의 힘", "제임스 클리어", "clear|클리어"),
  selfHelp("원씽", "게리 켈러", "keller|켈러"),
  science("침묵의 봄", "레이첼 카슨", "carson|카슨"),
  science("물고기는 존재하지 않는다", "룰루 밀러", "miller|밀러"),
  science("페르마의 마지막 정리", "사이먼 싱", "singh|싱"),
  science("파인만씨 농담도 잘하시네요", "리처드 파인만", "feynman|파인만"),
  science("엔드 오브 타임", "브라이언 그린", "greene|그린"),
  computer("실용주의 프로그래머", "데이비드 토머스", "thomas|토머스"),
  computer("객체지향의 사실과 오해", "조영호", "조영호"),
  computer("모던 자바스크립트 Deep Dive", "이웅모", "이웅모"),
  computer("헤드 퍼스트 디자인 패턴", "에릭 프리먼", "freeman|프리먼"),
  computer("함께 자라기", "김창준", "김창준"),
  computer("데이터 중심 애플리케이션 설계", "마틴 클레프만", "kleppmann|클레프만"),
  history("거꾸로 읽는 세계사", "유시민", "유시민|yu si"),
  history("역사의 역사", "유시민", "유시민|yu si"),
  history("열두 발자국", "정재승", "정재승"),
];

/**
 * 검색으로 고른 판이 분야와 맞지 않아 빼는 ISBN(어학 교재·만화판·원문판·미니북·여러 작품 합본 등).
 * 이 ISBN은 건너뛰고 다음 결과를 고른다.
 */
export const excludedIsbns = new Set([
  "9791175243347", // 주홍색 연구 미니미니북
  "9791175242500", // 인간 실격 미니미니북
  "9791138434560", // 전생했더니 슬라임… 외전 만화
  "9788926312674", // 제로의 사역마 만화판
  "9788926793237", // 사쿠라장의 애완 그녀 만화판
  "9791143023193", // 도스토옙스키 네 작품 해설 합본
  "9791127277574", // 아Q정전 중국어 원문
  "9788917237801", // 레 미제라블 영어 학습판
]);

const album = (category: string) => (title: string, artist: string, match: string) => ({
  title,
  artist,
  category,
  match,
});
const kpop = album("가요");
const indie = album("인디·록");
const pop = album("팝");
const rock = album("록");
const jazz = album("재즈");
const classical = album("클래식");
const ost = album("OST");
const hiphop = album("힙합");
const jpop = album("J-POP");

export const albumPicks: AlbumPick[] = [
  // 마크툽(MAKTUB) Red Moon 연작
  kpop("Red Moon: To You My Light", "마크툽", "maktub|마크툽"),
  kpop("Red Moon: Supernova", "마크툽", "maktub|마크툽"),
  kpop("Red Moon: Beyond The Light", "마크툽", "maktub|마크툽"),
  // 가요
  kpop("Palette", "아이유", "iu|아이유"),
  kpop("LILAC", "아이유", "iu|아이유"),
  kpop("MAP OF THE SOUL : PERSONA", "방탄소년단", "bts|방탄소년단"),
  kpop("BE", "방탄소년단", "bts|방탄소년단"),
  kpop("Get Up", "뉴진스", "newjeans|뉴진스"),
  kpop("I've IVE", "아이브", "ive|아이브"),
  kpop("UNFORGIVEN", "르세라핌", "le sserafim|르세라핌"),
  kpop("THE ALBUM", "블랙핑크", "blackpink|블랙핑크"),
  kpop("BORN PINK", "블랙핑크", "blackpink|블랙핑크"),
  kpop("MADE", "빅뱅", "bigbang|빅뱅"),
  kpop("MIROTIC", "동방신기", "tvxq|동방신기"),
  kpop("XOXO", "엑소", "exo|엑소"),
  kpop("Formula of Love: O+T=<3", "트와이스", "twice|트와이스"),
  kpop("Perfect Velvet", "레드벨벳", "red velvet|레드벨벳"),
  kpop("The Book of Us : Gravity", "데이식스", "day6|데이식스"),
  kpop("END THEORY", "윤하", "younha|윤하"),
  kpop("PLAY", "악뮤", "akmu|악뮤|akdong"),
  kpop("Red Planet", "볼빨간사춘기", "bolbbalgan4|볼빨간사춘기"),
  kpop("Hello", "조용필", "cho yong|조용필"),
  kpop("눈썹달", "이소라", "lee so|이소라"),
  kpop("사랑하기 때문에", "유재하", "yoo jae|유재하"),
  kpop("들국화", "들국화", "deulgukhwa|들국화"),
  kpop("Seotaiji and Boys", "서태지와 아이들", "seo taiji|서태지"),
  kpop("Home", "넥스트", "n.ex.t|next|넥스트"),
  // 인디·록
  indie("TEAM BABY", "검정치마", "the black skirts|검정치마"),
  indie("23", "혁오", "hyukoh|혁오"),
  indie("전설", "잔나비", "jannabi|잔나비"),
  indie("별일 없이 산다", "장기하와 얼굴들", "kiha|장기하"),
  indie("졸업", "브로콜리너마저", "broccoli|브로콜리너마저"),
  indie("POWER ANDRE 99", "실리카겔", "silica gel|실리카겔"),
  indie("비적응", "새소년", "se so neon|새소년"),
  indie("Every letter I sent you.", "백예린", "yerin baek|백예린"),
  indie("Frame", "국카스텐", "guckkasten|국카스텐"),
  indie("Remapping the Human Soul", "에픽하이", "epik high|에픽하이"),
  // 팝
  pop("Thriller", "Michael Jackson", "michael jackson"),
  pop("21", "Adele", "adele"),
  pop("1989", "Taylor Swift", "taylor swift"),
  pop("folklore", "Taylor Swift", "taylor swift"),
  pop("Random Access Memories", "Daft Punk", "daft punk"),
  pop("WHEN WE ALL FALL ASLEEP, WHERE DO WE GO?", "Billie Eilish", "billie eilish"),
  pop("Rumours", "Fleetwood Mac", "fleetwood mac"),
  pop("A Night at the Opera", "Queen", "queen"),
  // 록
  rock("The Dark Side of the Moon", "Pink Floyd", "pink floyd"),
  rock("Wish You Were Here", "Pink Floyd", "pink floyd"),
  rock("Sgt. Pepper's Lonely Hearts Club Band", "The Beatles", "beatles"),
  rock("Revolver", "The Beatles", "beatles"),
  rock("Nevermind", "Nirvana", "nirvana"),
  rock("OK Computer", "Radiohead", "radiohead"),
  rock("A Rush of Blood to the Head", "Coldplay", "coldplay"),
  rock("(What's the Story) Morning Glory?", "Oasis", "oasis"),
  rock("Highway 61 Revisited", "Bob Dylan", "bob dylan"),
  rock("The Rise and Fall of Ziggy Stardust and the Spiders From Mars", "David Bowie", "bowie"),
  // 재즈
  jazz("A Love Supreme", "John Coltrane", "coltrane"),
  jazz("Waltz for Debby", "Bill Evans Trio", "bill evans"),
  jazz("Time Out", "The Dave Brubeck Quartet", "brubeck"),
  jazz("Chet Baker Sings", "Chet Baker", "chet baker"),
  jazz("Come Away With Me", "Norah Jones", "norah jones"),
  jazz("Ella and Louis", "Ella Fitzgerald & Louis Armstrong", "ella fitzgerald"),
  // 클래식
  classical("Bach: The Goldberg Variations", "Glenn Gould", "glenn gould"),
  classical("Vivaldi: The Four Seasons", "Il Giardino Armonico", "giardino armonico"),
  classical("Chopin: Études", "임윤찬", "yunchan lim|임윤찬"),
  classical("Chopin: Nocturnes", "Maria João Pires", "pires"),
  // OST
  ost("La La Land", "Justin Hurwitz", "hurwitz"),
  ost("Interstellar", "Hans Zimmer", "hans zimmer"),
  ost("千と千尋の神隠し サウンドトラック", "久石譲", "久石|hisaishi"),
  // 힙합
  hiphop("To Pimp a Butterfly", "Kendrick Lamar", "kendrick lamar"),
  hiphop("The Miseducation of Lauryn Hill", "Lauryn Hill", "lauryn hill"),
  // J-POP
  jpop("First Love", "宇多田ヒカル", "宇多田|utada"),
  jpop("THE BOOK", "YOASOBI", "yoasobi"),
];
