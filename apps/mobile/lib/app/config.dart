// 빌드할 때 정하는 설정(--dart-define). 비밀값은 넣지 않는다.
class AppConfig {
  const AppConfig({
    required this.apiUrl,
    required this.demo,
    required this.searchUrl,
    required this.adminUrl,
    required this.firebase,
  });

  /// API 서버 주소(예: http://10.0.2.2:4000). 비우면 앱에 든 데모 데이터로 동작한다.
  final String apiUrl;

  /// true면 서버가 있어도 데모 모드(공개 데모 빌드)
  final bool demo;
  final String searchUrl;
  final String adminUrl;

  /// Firebase 푸시 설정. 값이 모두 있어야 켜진다.
  final FirebaseConfig? firebase;

  // static: 객체 없이 AppConfig.fromEnvironment()로 부르는 함수
  static AppConfig fromEnvironment() {
    // String.fromEnvironment: 빌드할 때 --dart-define으로 넘긴 값을 상수로 읽습니다(실행 중에는 바뀌지 않음).
    const apiKey = String.fromEnvironment('R0_FIREBASE_API_KEY');
    const appId = String.fromEnvironment('R0_FIREBASE_APP_ID');
    const senderId = String.fromEnvironment('R0_FIREBASE_SENDER_ID');
    const projectId = String.fromEnvironment('R0_FIREBASE_PROJECT_ID');
    const vapidKey = String.fromEnvironment('R0_FIREBASE_VAPID_KEY');
    // 푸시 설정 네 개가 모두 있어야 켭니다(하나라도 비면 null).
    final complete = [apiKey, appId, senderId, projectId].every((v) => v.isNotEmpty);
    return AppConfig(
      apiUrl: const String.fromEnvironment('R0_API_URL'),
      demo: const bool.fromEnvironment('R0_DEMO'),
      searchUrl: const String.fromEnvironment('R0_SEARCH_URL', defaultValue: 'https://r0-search-ryushin01.pages.dev/'),
      adminUrl: const String.fromEnvironment('R0_ADMIN_URL', defaultValue: 'https://r0-admin-ryushin01.pages.dev/'),
      firebase: complete
          ? const FirebaseConfig(
              apiKey: apiKey,
              appId: appId,
              senderId: senderId,
              projectId: projectId,
              vapidKey: vapidKey,
            )
          : null,
    );
  }
}

class FirebaseConfig {
  const FirebaseConfig({
    required this.apiKey,
    required this.appId,
    required this.senderId,
    required this.projectId,
    required this.vapidKey,
  });

  final String apiKey;
  final String appId;
  final String senderId;
  final String projectId;
  final String vapidKey;
}

/// 로고 출처(무료 라이선스 저작자 표기)
const logoCredit = '로고: Designed by Freepik(Magnific)';
const logoCreditUrl =
    'https://www.magnific.com/free-vector/branding-identity-corporate-vector-logo-r-design_23214892.htm';
