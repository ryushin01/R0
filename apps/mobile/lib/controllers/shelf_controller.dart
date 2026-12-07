// [파일 설명] 내 서재(빌린 책·예약·내 정보) 상태와 연장·취소·예약 동작(GetX 컨트롤러)
import 'package:get/get.dart';

import '../data/library_api.dart';
import '../data/models.dart';

/// 내 서재: 빌린 책(연장)·예약(취소)·지난 대출
class ShelfController extends GetxController {
  ShelfController(this.api);

  final LibraryApi api;
  final loans = <Loan>[].obs;
  final reservations = <Reservation>[].obs;
  final patron = Rxn<Patron>();
  final loading = true.obs;
  final message = RxnString();

  @override
  void onInit() {
    super.onInit();
    load();
  }

  Future<void> load() async {
    loading.value = true;
    try {
      // Dart 3 레코드의 .wait: 세 요청을 동시에 보내고 모두 끝나면 각각의 타입 그대로 구조 분해해 받습니다(as 형 변환 없음).
      final (myLoans, myReservations, me) = await (api.myLoans(), api.myReservations(), api.me()).wait;
      loans.assignAll(myLoans);
      reservations.assignAll(myReservations);
      patron.value = me;
    } catch (e) {
      message.value = errorText(e, '내 서재를 불러오지 못했습니다.');
    } finally {
      loading.value = false;
    }
  }

  Future<void> renew(Loan loan) async {
    try {
      await api.renew(loan.id);
      message.value = '「${loan.title}」 반납 예정일을 7일 늘렸습니다.';
      // 바뀐 반납일·예약 상태를 보이려고 다시 불러옵니다.
      await load();
    } on ApiException catch (e) {
      message.value = e.message;
    }
  }

  Future<void> cancel(Reservation r) async {
    try {
      await api.cancelReservation(r.id);
      message.value = '「${r.title}」 예약을 취소했습니다.';
      await load();
    } on ApiException catch (e) {
      message.value = e.message;
    }
  }

  // 예약 결과 문구를 돌려주어 책 상세 화면이 바로 안내합니다.
  Future<String> reserve(String bookId) async {
    try {
      final r = await api.reserve(bookId);
      await load();
      return '예약했습니다. 대기 ${r.position ?? 1}번째입니다.';
    } on ApiException catch (e) {
      return e.message;
    }
  }
}
