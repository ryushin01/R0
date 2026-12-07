import 'dart:async';
import 'dart:typed_data';

import 'models.dart';

/// 업무 오류(서버가 돌려준 한국어 문구)
class ApiException implements Exception {
  ApiException(this.message, {this.status = 0});

  final String message;
  final int status;

  @override
  String toString() => message;
}

/// 화면에 보일 오류 문구: 서버가 보낸 한국어 문구가 있으면 그것을, 없으면 [fallback]
String errorText(Object? error, String fallback) => error is ApiException ? error.message : fallback;

/// 앱이 쓰는 도서관 API. 서버(HTTP)와 앱에 든 데모 데이터가 같은 모양을 따른다.
abstract interface class LibraryApi {
  /// 'server' | 'demo' | 'fallback'
  String get mode;

  Future<SearchPage> search(SearchQuery query);
  Future<BookDetail> book(String id);
  Future<List<BookSummary>> related(String id);
  Future<List<FeedItem>> feed();

  Future<Session> loginDemo();
  Future<Session> exchangeCode({required String code, required String verifier, required String redirectUri});
  set token(String? value);

  Future<Patron> me();
  Future<List<Loan>> myLoans();
  Future<Loan> renew(String loanId);
  Future<List<Reservation>> myReservations();
  Future<Reservation> reserve(String bookId);
  Future<Reservation> cancelReservation(String id);

  Future<List<ChatMessage>> messages();
  Future<ChatMessage> send(String body, {String? imageUrl});
  Future<void> markRead();

  /// 사진을 올리고 주소를 돌려준다(데모는 data URL)
  Future<String> uploadImage(Uint8List bytes, String filename);

  /// 새 메시지(실시간)
  Stream<ChatMessage> get incoming;

  Future<void> registerDevice(String token, String platform);
}
