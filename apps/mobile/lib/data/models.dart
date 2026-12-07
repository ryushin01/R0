// API 응답 모델. 서버·데모 응답은 외부 입력이므로 칸마다 형식을 확인하고, 틀리면 FormatException을 던진다.

// typedef: JSON 객체 타입에 짧은 이름을 붙입니다.
typedef Json = Map<String, dynamic>;

// 꼭 있어야 하는 칸을 원하는 타입(T)으로 꺼냅니다. 타입이 다르면 FormatException(웹의 zod 검증과 같은 역할)
T _req<T>(Json json, String key) {
  final value = json[key];
  if (value is T) return value;
  throw FormatException('응답 형식이 맞지 않습니다: $key');
}

// 없어도 되는 칸: null이면 null, 있으면 타입을 확인합니다.
T? _opt<T>(Json json, String key) {
  final value = json[key];
  if (value == null) return null;
  if (value is T) return value;
  throw FormatException('응답 형식이 맞지 않습니다: $key');
}

// 숫자 칸: 서버(PostgreSQL)가 큰 수를 글자로 줄 때도 받아 정수로 바꿉니다.
int _int(Json json, String key) {
  final value = json[key];
  if (value is int) return value;
  if (value is num) return value.toInt();
  if (value is String && int.tryParse(value) != null) return int.parse(value);
  throw FormatException('응답 형식이 맞지 않습니다: $key');
}

DateTime _date(Json json, String key) => DateTime.parse(_req<String>(json, key));
DateTime? _optDate(Json json, String key) {
  final v = _opt<String>(json, key);
  return v == null ? null : DateTime.parse(v);
}

List<Json> jsonList(Object? value) {
  if (value is! List) throw const FormatException('목록 형식이 아닙니다.');
  // 목록 안 항목도 모두 객체인지 확인합니다.
  return value.map((e) => e is Json ? e : throw const FormatException('목록 항목 형식이 아닙니다.')).toList();
}

Json jsonObject(Object? value) {
  if (value is Json) return value;
  throw const FormatException('객체 형식이 아닙니다.');
}

/// KDC 주류 이름
const kdcNames = {
  '000': '총류',
  '100': '철학',
  '200': '종교',
  '300': '사회과학',
  '400': '자연과학',
  '500': '기술과학',
  '600': '예술',
  '700': '언어',
  '800': '문학',
  '900': '역사',
};

class BookSummary {
  BookSummary({
    required this.id,
    required this.isbn13,
    required this.title,
    required this.author,
    required this.publisher,
    required this.pubYear,
    required this.kdc,
    required this.category,
    required this.coverUrl,
    required this.coverCredit,
    required this.totalCopies,
    required this.availableCopies,
    required this.waitingReservations,
    required this.loanCount,
    required this.addedAt,
    this.pages,
    this.kind = 'book',
  });

  // factory fromJson: JSON 하나를 받아 칸마다 확인하며 객체를 만듭니다(틀리면 여기서 예외).
  factory BookSummary.fromJson(Json j) => BookSummary(
    id: _req<String>(j, 'id'),
    // 모르는 값은 도서로 봅니다.
    kind: j['kind'] == 'music' ? 'music' : 'book',
    isbn13: _req<String>(j, 'isbn13'),
    title: _req<String>(j, 'title'),
    author: _req<String>(j, 'author'),
    publisher: _req<String>(j, 'publisher'),
    pubYear: _int(j, 'pubYear'),
    pages: j['pages'] == null ? null : _int(j, 'pages'),
    kdc: _req<String>(j, 'kdc'),
    category: _req<String>(j, 'category'),
    coverUrl: _opt<String>(j, 'coverUrl'),
    coverCredit: _opt<String>(j, 'coverCredit'),
    totalCopies: _int(j, 'totalCopies'),
    availableCopies: _int(j, 'availableCopies'),
    waitingReservations: _int(j, 'waitingReservations'),
    loanCount: _int(j, 'loanCount'),
    addedAt: _date(j, 'addedAt'),
  );

  final String id;

  /// 자료 유형: 'book'(도서) 또는 'music'(음반)
  final String kind;
  final String isbn13;
  final String title;
  final String author;
  final String publisher;
  final int pubYear;
  final int? pages;
  final String kdc;
  final String category;
  final String? coverUrl;
  final String? coverCredit;
  final int totalCopies;
  final int availableCopies;
  final int waitingReservations;
  final int loanCount;
  final DateTime addedAt;

  bool get isMusic => kind == 'music';

  String get kdcName => kdcNames[kdc] ?? '총류';

  String get availabilityLabel {
    if (totalCopies == 0) return '소장 복본 없음';
    if (availableCopies > 0) return '대출 가능 $availableCopies/$totalCopies';
    return '모두 대출 중${waitingReservations > 0 ? ' · 예약 $waitingReservations명' : ''}';
  }
}

class Copy {
  Copy({required this.id, required this.callNumber, required this.location, required this.status, this.dueAt});

  factory Copy.fromJson(Json j) => Copy(
    id: _req<String>(j, 'id'),
    callNumber: _req<String>(j, 'callNumber'),
    location: _req<String>(j, 'location'),
    status: _req<String>(j, 'status'),
    dueAt: _optDate(j, 'dueAt'),
  );

  final String id;
  final String callNumber;
  final String location;
  final String status;
  final DateTime? dueAt;

  // Dart 3 switch 식으로 상태 값을 화면 문구로 바꿉니다(_는 모르는 값).
  String get statusLabel => switch (status) {
    'available' => '서가에 있음',
    'on_loan' => '대출 중',
    'held' => '예약자에게 보관 중',
    'repair' => '수리 중',
    'lost' => '분실',
    _ => status,
  };
}

class BookDetail {
  BookDetail({required this.summary, required this.copies});

  factory BookDetail.fromJson(Json j) =>
      BookDetail(summary: BookSummary.fromJson(j), copies: jsonList(j['copies']).map(Copy.fromJson).toList());

  final BookSummary summary;
  final List<Copy> copies;
}

class SearchPage {
  SearchPage({required this.items, required this.total, required this.page, this.categories = const []});

  factory SearchPage.fromJson(Json j) {
    final facets = j['facets'];
    return SearchPage(
      items: jsonList(j['items']).map(BookSummary.fromJson).toList(),
      total: _int(j, 'total'),
      page: _int(j, 'page'),
      // is Map<String, dynamic>: 타입 확인과 동시에 좁혀, 아래에서 facets를 Map으로 씁니다.
      // 분야(장르)별 권수. 예전 서버는 보내지 않으므로 없으면 빈 목록
      categories: facets is Map<String, dynamic>
          ? jsonList(facets['categories']).map(CategoryCount.fromJson).toList()
          : const [],
    );
  }

  final List<BookSummary> items;
  final int total;
  final int page;
  final List<CategoryCount> categories;
}

/// 분야(장르)와 그 권수
class CategoryCount {
  const CategoryCount(this.name, this.count);

  factory CategoryCount.fromJson(Json j) => CategoryCount(_req<String>(j, 'name'), _int(j, 'count'));

  final String name;
  final int count;
}

class Loan {
  Loan({
    required this.id,
    required this.copyId,
    required this.bookId,
    required this.title,
    required this.author,
    required this.loanedAt,
    required this.dueAt,
    required this.returnedAt,
    required this.renewCount,
    required this.overdueDays,
    required this.reserved,
  });

  factory Loan.fromJson(Json j) => Loan(
    id: _req<String>(j, 'id'),
    copyId: _req<String>(j, 'copyId'),
    bookId: _req<String>(j, 'bookId'),
    title: _req<String>(j, 'title'),
    author: _req<String>(j, 'author'),
    loanedAt: _date(j, 'loanedAt'),
    dueAt: _date(j, 'dueAt'),
    returnedAt: _optDate(j, 'returnedAt'),
    renewCount: _int(j, 'renewCount'),
    overdueDays: _int(j, 'overdueDays'),
    reserved: _req<bool>(j, 'reserved'),
  );

  final String id;
  final String copyId;
  final String bookId;
  final String title;
  final String author;
  final DateTime loanedAt;
  final DateTime dueAt;
  final DateTime? returnedAt;
  final int renewCount;
  final int overdueDays;
  final bool reserved;

  bool get active => returnedAt == null;

  // 웹·서버의 renewBlockReason(@r0/domain)과 같은 순서·문구로 옮긴 것입니다.
  /// 연장할 수 없는 까닭(없으면 null)
  String? get renewBlockReason {
    if (overdueDays > 0) return '연체 중인 책은 연장할 수 없습니다.';
    if (renewCount >= 1) return '연장은 1번까지 할 수 있습니다.';
    if (reserved) return '다른 이용자가 예약한 책이라 연장할 수 없습니다.';
    return null;
  }
}

class Reservation {
  Reservation({
    required this.id,
    required this.bookId,
    required this.title,
    required this.status,
    required this.position,
    required this.createdAt,
    required this.readyUntil,
  });

  factory Reservation.fromJson(Json j) => Reservation(
    id: _req<String>(j, 'id'),
    bookId: _req<String>(j, 'bookId'),
    title: _req<String>(j, 'title'),
    status: _req<String>(j, 'status'),
    position: j['position'] == null ? null : _int(j, 'position'),
    createdAt: _date(j, 'createdAt'),
    readyUntil: _optDate(j, 'readyUntil'),
  );

  final String id;
  final String bookId;
  final String title;
  final String status;
  final int? position;
  final DateTime createdAt;
  final DateTime? readyUntil;
}

class FeedItem {
  FeedItem({
    required this.id,
    required this.kind,
    required this.title,
    required this.body,
    required this.bookId,
    required this.publishedAt,
  });

  factory FeedItem.fromJson(Json j) => FeedItem(
    id: _req<String>(j, 'id'),
    kind: _req<String>(j, 'kind'),
    title: _req<String>(j, 'title'),
    body: _req<String>(j, 'body'),
    bookId: _opt<String>(j, 'bookId'),
    publishedAt: _date(j, 'publishedAt'),
  );

  final String id;
  final String kind;
  final String title;
  final String body;
  final String? bookId;
  final DateTime publishedAt;

  String get kindLabel => switch (kind) {
    'notice' => '공지',
    'event' => '행사',
    'new_arrival' => '신착',
    _ => '소식',
  };
}

class ChatMessage {
  ChatMessage({
    required this.id,
    required this.sender,
    required this.senderName,
    required this.body,
    required this.imageUrl,
    required this.createdAt,
    required this.readAt,
  });

  factory ChatMessage.fromJson(Json j) => ChatMessage(
    id: _req<String>(j, 'id'),
    sender: _req<String>(j, 'sender'),
    senderName: _req<String>(j, 'senderName'),
    body: _req<String>(j, 'body'),
    imageUrl: _opt<String>(j, 'imageUrl'),
    createdAt: _date(j, 'createdAt'),
    readAt: _optDate(j, 'readAt'),
  );

  final String id;
  final String sender;
  final String senderName;
  final String body;
  final String? imageUrl;
  final DateTime createdAt;
  final DateTime? readAt;

  // 앱은 이용자만 쓰므로 이용자가 보낸 글이 "내 글"입니다.
  bool get mine => sender == 'patron';
}

class Patron {
  Patron({
    required this.id,
    required this.name,
    required this.cardNo,
    required this.status,
    required this.suspendedUntil,
  });

  factory Patron.fromJson(Json j) => Patron(
    id: _req<String>(j, 'id'),
    name: _req<String>(j, 'name'),
    cardNo: _req<String>(j, 'cardNo'),
    status: _req<String>(j, 'status'),
    suspendedUntil: _optDate(j, 'suspendedUntil'),
  );

  final String id;
  final String name;
  final String cardNo;
  final String status;
  final DateTime? suspendedUntil;
}

class Session {
  Session({required this.token, required this.name, required this.cardNo, required this.expiresAt});

  factory Session.fromJson(Json j) {
    final user = jsonObject(j['user']);
    return Session(
      token: _req<String>(j, 'token'),
      name: _req<String>(user, 'name'),
      cardNo: _req<String>(user, 'cardNo'),
      expiresAt: _date(j, 'expiresAt'),
    );
  }

  final String token;
  final String name;
  final String cardNo;
  final DateTime expiresAt;

  // 기기 저장소에 넣을 모양(Session.fromJson이 다시 읽을 수 있는 모양)
  Json toJson() => {
    'token': token,
    'expiresAt': expiresAt.toIso8601String(),
    'user': {'name': name, 'cardNo': cardNo},
  };
}

// 불변(const) 조건 객체. 바꿀 때는 copyWith로 새 객체를 만들어 GetX가 바뀐 것을 알아채게 합니다.
/// 검색 조건
class SearchQuery {
  const SearchQuery({
    this.q = '',
    this.kdc = const {},
    this.category = '',
    this.yearFrom,
    this.yearTo,
    this.available = false,
    this.sort = 'relevance',
    this.page = 1,
  });

  final String q;
  final Set<String> kdc;

  /// 분야(장르). 빈 값은 전체
  final String category;
  final int? yearFrom;
  final int? yearTo;
  final bool available;
  final String sort;
  final int page;

  SearchQuery copyWith({
    String? q,
    Set<String>? kdc,
    String? category,
    // 함수로 받는 까닭: 인자를 안 주면(null) 그대로 두고, () => null을 주면 연도를 지울 수 있게 구별합니다.
    int? Function()? yearFrom,
    int? Function()? yearTo,
    bool? available,
    String? sort,
    int? page,
  }) => SearchQuery(
    q: q ?? this.q,
    kdc: kdc ?? this.kdc,
    category: category ?? this.category,
    yearFrom: yearFrom == null ? this.yearFrom : yearFrom(),
    yearTo: yearTo == null ? this.yearTo : yearTo(),
    available: available ?? this.available,
    sort: sort ?? this.sort,
    page: page ?? this.page,
  );
}
