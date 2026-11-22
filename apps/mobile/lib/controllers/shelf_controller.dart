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
      final results = await Future.wait([api.myLoans(), api.myReservations(), api.me()]);
      loans.assignAll(results[0] as List<Loan>);
      reservations.assignAll(results[1] as List<Reservation>);
      patron.value = results[2] as Patron;
    } catch (e) {
      message.value = e is ApiException ? e.message : '내 서재를 불러오지 못했습니다.';
    } finally {
      loading.value = false;
    }
  }

  Future<void> renew(Loan loan) async {
    try {
      await api.renew(loan.id);
      message.value = '「${loan.title}」 반납 예정일을 7일 늘렸습니다.';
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
