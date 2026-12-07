// [파일 설명] 로그인·로그아웃과 토큰 보관(서버: OAuth 코드 + PKCE, 데모: 둘러보기 입장)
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
    // 저장소를 넘기지 않으면 기기의 보안 저장소(iOS 키체인·Android 키스토어)를 씁니다. 테스트에서는 가짜를 넣습니다.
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
      // 만료된 로그인은 되살리지 않습니다.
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
    // base64url이 아닌 문자 없이 RFC 7636이 허용하는 글자만 씁니다.
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
    // 암호용 난수(Random.secure)
    final r = random ?? Random.secure();
    final verifier = List.generate(64, (_) => chars[r.nextInt(chars.length)]).join();
    // 검증 값의 SHA-256을 base64url로, 끝의 = 채움은 뺍니다(서버의 pkceChallenge와 같은 계산).
    final challenge = base64UrlEncode(sha256.convert(utf8.encode(verifier)).bytes).replaceAll('=', '');
    // Dart 3 레코드로 두 값을 이름과 함께 돌려줍니다.
    return (verifier: verifier, challenge: challenge);
  }

  Future<Session> loginWithLibrary() async {
    final p = pkce();
    // state: 돌아온 응답이 내가 시작한 로그인의 것인지 확인하는 무작위 값(위조 요청 방지)
    final state = pkce().verifier.substring(0, 16);
    // 웹은 같은 주소의 auth.html로, 앱은 r0app:// 주소로 돌아옵니다.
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
    // 브라우저(앱 안의 인증 창)로 로그인 화면을 열고, 돌아갈 주소로 넘어오면 그 주소를 결과로 받습니다.
    final result = await FlutterWebAuth2.authenticate(
      url: url.toString(),
      callbackUrlScheme: kIsWeb ? 'https' : 'r0app',
    );
    final back = Uri.parse(result);
    // 보낸 state와 다르면 거절합니다.
    if (back.queryParameters['state'] != state) throw ApiException('로그인 응답이 맞지 않습니다. 다시 시도해 주세요.');
    final code = back.queryParameters['code'];
    if (code == null) throw ApiException('로그인을 마치지 못했습니다.');
    // 코드와 처음 만든 검증 값을 서버에 보내 토큰으로 바꿉니다.
    return _save(await api.exchangeCode(code: code, verifier: p.verifier, redirectUri: redirectUri));
  }

  Future<void> logout() async {
    api.token = null;
    await _storage.delete(key: _key);
  }
}
