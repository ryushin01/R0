import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:web_socket_channel/web_socket_channel.dart';

import 'library_api.dart';
import 'models.dart';

/// R0 API 서버와 HTTP·WebSocket으로 이야기한다. 응답은 모델에서 형식을 확인한다.
class HttpLibraryApi implements LibraryApi {
  HttpLibraryApi(this.baseUrl, {Dio? dio})
    : _dio =
          dio ??
          Dio(
            BaseOptions(
              baseUrl: '${baseUrl.replaceAll(RegExp(r'/$'), '')}/api',
              connectTimeout: const Duration(seconds: 4),
              receiveTimeout: const Duration(seconds: 10),
            ),
          );

  final String baseUrl;
  final Dio _dio;
  String? _token;
  WebSocketChannel? _channel;
  final _incoming = StreamController<ChatMessage>.broadcast();

  /// 서버가 2.5초 안에 답하는지(아니면 앱 데이터로 대신한다)
  static Future<bool> probe(String baseUrl) async {
    try {
      final dio = Dio(
        BaseOptions(
          connectTimeout: const Duration(milliseconds: 2500),
          receiveTimeout: const Duration(milliseconds: 2500),
        ),
      );
      final res = await dio.get<Object>('${baseUrl.replaceAll(RegExp(r'/$'), '')}/api/health');
      return res.statusCode == 200;
    } catch (_) {
      return false;
    }
  }

  @override
  String get mode => 'server';

  @override
  set token(String? value) {
    _token = value;
    _channel?.sink.close();
    _channel = null;
    if (value != null) _connect(value);
  }

  void _connect(String token) {
    final ws = baseUrl.replaceFirst(RegExp(r'^http'), 'ws').replaceAll(RegExp(r'/$'), '');
    final channel = WebSocketChannel.connect(Uri.parse('$ws/ws?token=${Uri.encodeComponent(token)}'));
    _channel = channel;
    channel.stream.listen(
      (data) {
        try {
          final event = jsonObject(jsonDecode('$data'));
          if (event['type'] == 'message.new') _incoming.add(ChatMessage.fromJson(jsonObject(event['message'])));
        } on FormatException {
          // 형식이 틀린 실시간 메시지는 버린다.
        }
      },
      onError: (_) {},
      cancelOnError: false,
    );
  }

  Future<Object?> _call(String method, String path, {Object? data, Map<String, Object?>? query}) async {
    try {
      final res = await _dio.request<Object>(
        path,
        data: data,
        queryParameters: query,
        options: Options(method: method, headers: _token == null ? null : {'authorization': 'Bearer $_token'}),
      );
      return res.data;
    } on DioException catch (e) {
      final body = e.response?.data;
      if (body is Map && body['error'] is Map && (body['error'] as Map)['message'] is String) {
        throw ApiException('${(body['error'] as Map)['message']}', status: e.response?.statusCode ?? 0);
      }
      throw ApiException('서버에 닿지 않습니다. 잠시 후 다시 시도해 주세요.');
    }
  }

  @override
  Future<SearchPage> search(SearchQuery q) async => SearchPage.fromJson(
    jsonObject(
      await _call(
        'GET',
        '/books',
        query: {
          if (q.q.isNotEmpty) 'q': q.q,
          if (q.kdc.isNotEmpty) 'kdc': q.kdc.join(','),
          if (q.category.isNotEmpty) 'category': q.category,
          if (q.yearFrom != null) 'yearFrom': q.yearFrom,
          if (q.yearTo != null) 'yearTo': q.yearTo,
          if (q.available) 'available': '1',
          'sort': q.sort,
          'page': q.page,
          'size': 20,
        },
      ),
    ),
  );

  @override
  Future<BookDetail> book(String id) async => BookDetail.fromJson(jsonObject(await _call('GET', '/books/$id')));

  @override
  Future<List<BookSummary>> related(String id) async =>
      jsonList(await _call('GET', '/books/$id/related')).map(BookSummary.fromJson).toList();

  @override
  Future<List<FeedItem>> feed() async => jsonList(await _call('GET', '/feed')).map(FeedItem.fromJson).toList();

  @override
  Future<Session> loginDemo() async =>
      Session.fromJson(jsonObject(await _call('POST', '/auth/demo', data: {'role': 'patron'})));

  @override
  Future<Session> exchangeCode({required String code, required String verifier, required String redirectUri}) async =>
      Session.fromJson(
        jsonObject(
          await _call('POST', '/auth/token', data: {'code': code, 'verifier': verifier, 'redirectUri': redirectUri}),
        ),
      );

  @override
  Future<Patron> me() async => Patron.fromJson(jsonObject(await _call('GET', '/me')));

  @override
  Future<List<Loan>> myLoans() async =>
      jsonList(await _call('GET', '/me/loans', query: {'status': 'all'})).map(Loan.fromJson).toList();

  @override
  Future<Loan> renew(String loanId) async => Loan.fromJson(jsonObject(await _call('POST', '/me/loans/$loanId/renew')));

  @override
  Future<List<Reservation>> myReservations() async =>
      jsonList(await _call('GET', '/me/reservations')).map(Reservation.fromJson).toList();

  @override
  Future<Reservation> reserve(String bookId) async =>
      Reservation.fromJson(jsonObject(await _call('POST', '/reservations', data: {'bookId': bookId})));

  @override
  Future<Reservation> cancelReservation(String id) async =>
      Reservation.fromJson(jsonObject(await _call('DELETE', '/reservations/$id')));

  @override
  Future<List<ChatMessage>> messages() async =>
      jsonList(await _call('GET', '/me/messages')).map(ChatMessage.fromJson).toList();

  @override
  Future<ChatMessage> send(String body, {String? imageUrl}) async =>
      ChatMessage.fromJson(jsonObject(await _call('POST', '/me/messages', data: {'body': body, 'imageUrl': imageUrl})));

  @override
  Future<void> markRead() async => _call('POST', '/me/messages/read');

  @override
  Future<String> uploadImage(Uint8List bytes, String filename) async {
    final form = FormData.fromMap({
      'file': MultipartFile.fromBytes(
        bytes,
        filename: filename,
        contentType: DioMediaType('image', filename.toLowerCase().endsWith('.png') ? 'png' : 'jpeg'),
      ),
    });
    final data = jsonObject(await _call('POST', '/uploads', data: form, query: {'kind': 'chat'}));
    final url = data['url'];
    if (url is! String) throw const FormatException('업로드 응답 형식이 아닙니다.');
    return url.startsWith('/') ? '${baseUrl.replaceAll(RegExp(r'/$'), '')}$url' : url;
  }

  @override
  Stream<ChatMessage> get incoming => _incoming.stream;

  @override
  Future<void> registerDevice(String token, String platform) async =>
      _call('POST', '/me/devices', data: {'token': token, 'platform': platform});
}
