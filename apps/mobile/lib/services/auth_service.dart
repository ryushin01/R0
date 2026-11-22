import 'dart:convert';
import 'dart:math';

import 'package:crypto/crypto.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_web_auth_2/flutter_web_auth_2.dart';

import '../data/library_api.dart';
import '../data/models.dart';

/// 로그인: 서버가 있으면 도서관 로그인 화면(flutter_web_auth_2, OAuth 코드 + PKCE),
/// 데모면 '이용자로 둘러보기'. 토큰은 flutter_secure_storage에 둔다.
class AuthService {
  AuthService(this.api, this.baseUrl, {FlutterSecureStorage? storage})
    : _storage = storage ?? const FlutterSecureStorage();

  final LibraryApi api;
  final String baseUrl;
  final FlutterSecureStorage _storage;
  static const _key = 'r0.session';

  Future<Session?> restore() async {
    try {
      final raw = await _storage.read(key: _key);
      if (raw == null) return null;
      final session = Session.fromJson(jsonObject(jsonDecode(raw)));
      if (session.expiresAt.isBefore(DateTime.now())) return null;
      api.token = session.token;
      return session;
    } catch (_) {
      // 저장된 값이 깨졌으면 지운다.
      await _storage.delete(key: _key);
      return null;
    }
  }

  Future<Session> _save(Session session) async {
    api.token = session.token;
    await _storage.write(key: _key, value: jsonEncode(session.toJson()));
    return session;
  }

  Future<Session> loginDemo() async => _save(await api.loginDemo());

  /// PKCE: 64자 무작위 검증 값과 그 SHA-256(base64url)
  static ({String verifier, String challenge}) pkce([Random? random]) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
    final r = random ?? Random.secure();
    final verifier = List.generate(64, (_) => chars[r.nextInt(chars.length)]).join();
    final challenge = base64UrlEncode(sha256.convert(utf8.encode(verifier)).bytes).replaceAll('=', '');
    return (verifier: verifier, challenge: challenge);
  }

  Future<Session> loginWithLibrary() async {
    final p = pkce();
    final state = pkce().verifier.substring(0, 16);
    final redirectUri = kIsWeb
        ? '${Uri.base.origin}${Uri.base.path.replaceAll(RegExp(r'[^/]*$'), '')}auth.html'
        : 'r0app://auth';
    final url = Uri.parse('${baseUrl.replaceAll(RegExp(r'/$'), '')}/oauth/authorize').replace(
      queryParameters: {
        'redirect_uri': redirectUri,
        'code_challenge': p.challenge,
        'code_challenge_method': 'S256',
        'state': state,
      },
    );
    final result = await FlutterWebAuth2.authenticate(
      url: url.toString(),
      callbackUrlScheme: kIsWeb ? 'https' : 'r0app',
    );
    final back = Uri.parse(result);
    if (back.queryParameters['state'] != state) throw ApiException('로그인 응답이 맞지 않습니다. 다시 시도해 주세요.');
    final code = back.queryParameters['code'];
    if (code == null) throw ApiException('로그인을 마치지 못했습니다.');
    return _save(await api.exchangeCode(code: code, verifier: p.verifier, redirectUri: redirectUri));
  }

  Future<void> logout() async {
    api.token = null;
    await _storage.delete(key: _key);
  }
}
