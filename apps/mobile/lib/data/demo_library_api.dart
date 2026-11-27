import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'library_api.dart';
import 'models.dart';

/// 앱에 든 시드(assets/demo/seed.json)로 도는 데모·오프라인 백엔드.
/// 서버와 같은 규칙(대출 14일, 연장 1번 7일, 예약 3권, 서가에 있으면 예약 대신 대출)을 따른다. 바꾼 내용은 앱을 다시 켜면 처음으로 돌아간다.
class DemoLibraryApi implements LibraryApi {
  DemoLibraryApi._(this._seed, this.mode, this._clock);

  /// [raw]는 seed.json 내용, [mode]는 'demo'(공개 데모) 또는 'fallback'(서버에 닿지 않아 대신함)
  factory DemoLibraryApi.fromJson(String raw, {String mode = 'demo', DateTime Function()? clock}) {
    final now = clock ?? DateTime.now;
    final json = jsonObject(jsonDecode(raw));
    final seededAt = DateTime.parse('${json['seededAt']}');
    // 시드의 날짜를 '지금' 기준으로 옮긴다(언제 열어도 연체·반납 예정이 그럴듯하게).
    final shift = now().difference(seededAt);
    return DemoLibraryApi._(_shiftDates(json, shift), mode, now);
  }

  final Json _seed;
  @override
  final String mode;
  final DateTime Function() _clock;
  final _incoming = StreamController<ChatMessage>.broadcast();
  int _seq = 0;

  late final List<Json> _books = jsonList(_seed['books']);
  late final List<Json> _loans = jsonList(_seed['loans']);
  late final List<Json> _reservations = jsonList(_seed['reservations']);
  late final List<Json> _messages = jsonList(_seed['messages']);

  static Json _shiftDates(Json json, Duration shift) {
    final iso = RegExp(r'^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}');
    Object? walk(Object? v) {
      if (v is String && iso.hasMatch(v)) return DateTime.parse(v).add(shift).toUtc().toIso8601String();
      if (v is Map) return v.map((k, value) => MapEntry('$k', walk(value)));
      if (v is List) return v.map(walk).toList();
      return v;
    }

    return jsonObject(walk(json));
  }

  static final _chosung = RegExp(r'^[ㄱ-ㅎ]+$');
  static String _compact(String s) => s.replaceAll(RegExp(r'\s'), '').toLowerCase();

  Future<T> _later<T>(T value) => Future<T>.delayed(const Duration(milliseconds: 120), () => value);

  @override
  set token(String? value) {}

  @override
  Future<SearchPage> search(SearchQuery query) {
    final q = query.q.trim();
    var hits = _books.where((b) {
      if (q.isNotEmpty) {
        if (_chosung.hasMatch(q)) {
          if (!'${b['initials']}'.contains(q)) return false;
        } else {
          final c = _compact(q);
          final match =
              [b['title'], b['author'], b['publisher'], b['category']].any((f) => _compact('$f').contains(c)) ||
              b['isbn13'] == q.replaceAll('-', '');
          if (!match) return false;
        }
      }
      if (query.kdc.isNotEmpty && !query.kdc.contains(b['kdc'])) return false;
      final year = b['pubYear'];
      if (year is int) {
        if (query.yearFrom != null && year < query.yearFrom!) return false;
        if (query.yearTo != null && year > query.yearTo!) return false;
      }
      if (query.available && (b['availableCopies'] as num? ?? 0) <= 0) return false;
      return true;
    }).toList();
    // 분야(장르)별 권수는 분야 조건을 빼고 센다(서버와 같음). 많은 순, 같으면 이름순
    final counts = <String, int>{};
    for (final b in hits) {
      counts.update('${b['category']}', (n) => n + 1, ifAbsent: () => 1);
    }
    final categories = [for (final e in counts.entries) CategoryCount(e.key, e.value)]
      ..sort((a, b) => b.count != a.count ? b.count - a.count : a.name.compareTo(b.name));
    if (query.category.isNotEmpty) hits = hits.where((b) => b['category'] == query.category).toList();
    int byNum(Json a, Json b, String k) => ((b[k] as num? ?? 0) - (a[k] as num? ?? 0)).toInt();
    int byTitle(Json a, Json b) => '${a['title']}'.compareTo('${b['title']}');
    switch (query.sort) {
      case 'newest':
        hits.sort((a, b) => byNum(a, b, 'pubYear') != 0 ? byNum(a, b, 'pubYear') : byTitle(a, b));
      case 'oldest':
        hits.sort((a, b) => byNum(b, a, 'pubYear') != 0 ? byNum(b, a, 'pubYear') : byTitle(a, b));
      case 'title':
        hits.sort(byTitle);
      default:
        int score(Json b) {
          if (q.isEmpty || _chosung.hasMatch(q)) return 0;
          final t = '${b['title']}';
          return (t == q
                  ? 100
                  : t.startsWith(q)
                  ? 60
                  : t.contains(q)
                  ? 40
                  : 0) +
              ('${b['author']}'.contains(q) ? 25 : 0);
        }
        hits.sort((a, b) {
          final s = score(b) - score(a);
          if (s != 0) return s;
          final l = byNum(a, b, 'loanCount');
          return l != 0 ? l : byTitle(a, b);
        });
    }
    const size = 20;
    final total = hits.length;
    hits = hits.skip((query.page - 1) * size).take(size).toList();
    return _later(
      SearchPage(
        items: hits.map(BookSummary.fromJson).toList(),
        total: total,
        page: query.page,
        categories: categories,
      ),
    );
  }

  Json _book(String id) =>
      _books.firstWhere((b) => b['id'] == id, orElse: () => throw ApiException('찾는 책이 없습니다.', status: 404));

  @override
  Future<BookDetail> book(String id) => _later(BookDetail.fromJson(_book(id)));

  @override
  Future<List<BookSummary>> related(String id) {
    final b = _book(id);
    final list = _books
        .where((x) => x['id'] != id && (x['author'] == b['author'] || x['category'] == b['category']))
        .take(6);
    return _later(list.map(BookSummary.fromJson).toList());
  }

  @override
  Future<List<FeedItem>> feed() => _later(jsonList(_seed['feed']).map(FeedItem.fromJson).toList());

  @override
  Future<Session> loginDemo() {
    final p = jsonObject(_seed['patron']);
    return _later(
      Session(
        token: 'demo',
        name: '${p['name']}',
        cardNo: '${p['cardNo']}',
        expiresAt: _clock().add(const Duration(days: 7)),
      ),
    );
  }

  @override
  Future<Session> exchangeCode({required String code, required String verifier, required String redirectUri}) =>
      Future.error(ApiException('데모에서는 이용증 로그인 대신 "이용자로 둘러보기"를 쓰세요.'));

  @override
  Future<Patron> me() => _later(Patron.fromJson(jsonObject(_seed['patron'])));

  @override
  Future<List<Loan>> myLoans() => _later(_loans.map(Loan.fromJson).toList());

  @override
  Future<Loan> renew(String loanId) {
    final j = _loans.firstWhere((l) => l['id'] == loanId, orElse: () => throw ApiException('연장할 대출을 찾지 못했습니다.'));
    final reason = Loan.fromJson(j).renewBlockReason;
    if (reason != null) return Future.error(ApiException(reason));
    j['dueAt'] = DateTime.parse('${j['dueAt']}').add(const Duration(days: 7)).toUtc().toIso8601String();
    j['renewCount'] = 1;
    return _later(Loan.fromJson(j));
  }

  List<Json> get _activeReservations =>
      _reservations.where((r) => r['status'] == 'waiting' || r['status'] == 'ready').toList();

  @override
  Future<List<Reservation>> myReservations() => _later(_activeReservations.map(Reservation.fromJson).toList());

  @override
  Future<Reservation> reserve(String bookId) {
    final b = _book(bookId);
    if ((b['availableCopies'] as num? ?? 0) > 0) {
      return Future.error(ApiException('서가에 대출 가능한 책이 있습니다. 예약 대신 자료실에서 바로 빌리세요.'));
    }
    if (_loans.any((l) => l['bookId'] == bookId && l['returnedAt'] == null)) {
      return Future.error(ApiException('이미 빌려 간 책입니다.'));
    }
    if (_activeReservations.any((r) => r['bookId'] == bookId)) return Future.error(ApiException('이미 예약한 책입니다.'));
    if (_activeReservations.length >= 3) return Future.error(ApiException('예약은 한 사람이 3권까지 할 수 있습니다.'));
    final waiting = (b['waitingReservations'] as num? ?? 0).toInt() + 1;
    b['waitingReservations'] = waiting;
    final r = <String, dynamic>{
      'id': 'demo-res-${++_seq}',
      'bookId': bookId,
      'title': b['title'],
      'status': 'waiting',
      'position': waiting,
      'createdAt': _clock().toUtc().toIso8601String(),
      'readyUntil': null,
    };
    _reservations.add(r);
    return _later(Reservation.fromJson(r));
  }

  @override
  Future<Reservation> cancelReservation(String id) {
    final r = _reservations.firstWhere((x) => x['id'] == id, orElse: () => throw ApiException('취소할 예약을 찾지 못했습니다.'));
    r['status'] = 'cancelled';
    return _later(Reservation.fromJson(r));
  }

  @override
  Future<List<ChatMessage>> messages() => _later(_messages.map(ChatMessage.fromJson).toList());

  @override
  Future<ChatMessage> send(String body, {String? imageUrl}) {
    if (body.trim().isEmpty && imageUrl == null) return Future.error(ApiException('보낼 내용을 입력하세요.'));
    final p = jsonObject(_seed['patron']);
    final mine = _addMessage('patron', '${p['name']}', body.trim(), imageUrl);
    // 데모: 사서가 잠시 뒤 답한다(실시간 대화처럼)
    Timer(const Duration(seconds: 2), () {
      _incoming.add(_addMessage('librarian', '서윤 사서', '확인했습니다. 곧 도와 드릴게요. (데모 자동 응답)', null));
    });
    return _later(mine);
  }

  ChatMessage _addMessage(String sender, String name, String body, String? imageUrl) {
    final m = <String, dynamic>{
      'id': 'demo-msg-${++_seq}',
      'patronId': 'patron-01',
      'sender': sender,
      'senderName': name,
      'body': body,
      'imageUrl': imageUrl,
      'createdAt': _clock().toUtc().toIso8601String(),
      'readAt': null,
    };
    _messages.add(m);
    return ChatMessage.fromJson(m);
  }

  @override
  Future<void> markRead() => _later(null);

  @override
  Future<String> uploadImage(Uint8List bytes, String filename) {
    if (bytes.length > 3 * 1024 * 1024) return Future.error(ApiException('사진은 3MB까지 보낼 수 있습니다.'));
    final type = filename.toLowerCase().endsWith('.png') ? 'png' : 'jpeg';
    return _later('data:image/$type;base64,${base64Encode(bytes)}');
  }

  @override
  Stream<ChatMessage> get incoming => _incoming.stream;

  @override
  Future<void> registerDevice(String token, String platform) => _later(null);
}
