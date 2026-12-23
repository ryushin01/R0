// [파일 설명] 앱이 쓰는 도서관 API의 약속(인터페이스)과 오류 타입
import 'dart:async';
import 'dart:typed_data';

import 'models.dart';

// implements Exception: Dart에서 throw할 오류 값임을 나타냅니다.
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

// abstract interface class: 구현은 없고 약속만 있는 클래스. HttpLibraryApi(서버)와 DemoLibraryApi(앱 데이터)가 이 약속을 따르므로 화면은 어느 쪽인지 몰라도 됩니다.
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
  // 로그인한 뒤 요청에 붙일 접근 토큰(setter)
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

  // Stream: 시간이 지나며 여러 값을 차례로 내보내는 흐름. 화면이 listen으로 새 메시지를 받습니다.
  /// 새 메시지(실시간)
  Stream<ChatMessage> get incoming;

  Future<void> registerDevice(String token, String platform);

  /// 로그아웃할 때 이 기기의 푸시 등록을 지운다(본인 것만 지워짐).
  Future<void> unregisterDevice(String token);
}
