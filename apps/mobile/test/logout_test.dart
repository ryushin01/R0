// 로그아웃·세션 만료 때 이 기기의 푸시 등록을 지우는지 확인합니다. 네트워크와 Firebase는 부르지 않습니다.
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:r0/app/config.dart';
import 'package:r0/controllers/app_controller.dart';
import 'package:r0/data/library_api.dart';
import 'package:r0/services/auth_service.dart';
import 'package:r0/services/push_service.dart';

// 이 시험이 쓰는 것만 구현한 가짜 API. 부른 순서를 남깁니다.
class _Api implements LibraryApi {
  _Api({this.fail = false});

  final bool fail;
  final calls = <String>[];

  @override
  set token(String? value) => calls.add('token:$value');

  @override
  Future<void> registerDevice(String token, String platform) async => calls.add('register:$token');

  @override
  Future<void> unregisterDevice(String token) async {
    calls.add('unregister:$token');
    if (fail) throw ApiException('서버에 닿지 않습니다.');
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

const _storage = FlutterSecureStorage();

({AppController app, List<String> fcm}) _setup(_Api api, {bool fcmFails = false}) {
  final fcm = <String>[];
  final push = PushService(
    null,
    storage: _storage,
    unregister: () async {
      fcm.add('unregister');
      if (fcmFails) throw StateError('닿지 않음');
    },
  );
  const config = AppConfig(apiUrl: '', demo: false, searchUrl: '', adminUrl: '', firebase: null);
  final app = AppController(
    api: api,
    config: config,
    auth: AuthService(api, '', storage: _storage),
    push: push,
  );
  return (app: app, fcm: fcm);
}

void main() {
  setUp(() => FlutterSecureStorage.setMockInitialValues({}));

  test('로그아웃하면 로그인 토큰이 남아 있을 때 서버 등록을 지우고 FCM 등록도 해제한다', () async {
    final api = _Api();
    final (:app, :fcm) = _setup(api);
    await app.push.deviceRegistered(api, 'device-1', 'android');

    await app.logout();
    await app.push.released;

    expect(api.calls, ['register:device-1', 'unregister:device-1', 'token:null']);
    expect(fcm, ['unregister']);
    expect(await _storage.read(key: 'r0.device'), isNull);
  });

  test('지우는 요청이 모두 실패해도 로그아웃은 되고, 다음에 다시 해제한다', () async {
    final api = _Api(fail: true);
    final (:app, :fcm) = _setup(api, fcmFails: true);
    await app.push.deviceRegistered(api, 'device-1', 'android');

    await app.logout();
    await app.push.released;

    expect(app.session.value, isNull);
    expect(api.calls.last, 'token:null');
    expect(await _storage.read(key: 'r0.device'), 'device-1');
  });

  test('저장한 로그인이 없거나 만료되면 시작할 때 FCM 등록을 해제한다', () async {
    FlutterSecureStorage.setMockInitialValues({'r0.device': 'device-1'});
    final api = _Api();
    final (:app, :fcm) = _setup(api);

    await app.restore();
    await app.push.released;

    // 로그인 토큰이 없어 서버 삭제는 부르지 않습니다(서버는 다음 발송 때 지움).
    expect(api.calls, isEmpty);
    expect(fcm, ['unregister']);
  });

  test('등록한 적이 없으면 아무것도 부르지 않는다', () async {
    final api = _Api();
    final (:app, :fcm) = _setup(api);

    await app.logout();
    await app.push.released;

    expect(api.calls, ['token:null']);
    expect(fcm, isEmpty);
  });
}
