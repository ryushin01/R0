// [파일 설명] 내 서재 화면: 빌린 책(연장)·예약(취소)·지난 대출. 줄을 누르면 책 상세로 갑니다.
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../app/theme.dart';
import '../../controllers/shelf_controller.dart';
import '../format.dart';
import '../widgets/hud.dart';
import '../widgets/refreshable.dart';
import '../widgets/starfield.dart';
import 'book_page.dart';

/// 내 서재: 빌린 책(연장), 예약(취소), 지난 대출
class ShelfPage extends StatelessWidget {
  const ShelfPage({super.key});

  @override
  Widget build(BuildContext context) {
    final c = Get.find<ShelfController>();
    return Starfield(
      horizon: false,
      child: Refreshable(
        onRefresh: c.load,
        builder: (context, refresh) => Obx(() {
          // 반납 전 대출과 지난 대출로 나눕니다.
          final active = c.loans.where((l) => l.active).toList();
          final history = c.loans.where((l) => !l.active).toList();
          return ListView(
            // 목록이 짧아도 당길 수 있게 합니다.
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(20, 28, 20, 40),
            children: [
              // 제목은 가운데 그대로 두고, 오른쪽 끝에 당김과 같은 일을 하는 버튼을 겹쳐 둡니다.
              Stack(
                alignment: Alignment.center,
                children: [
                  const WideTitle('My Shelf', size: 22),
                  Align(
                    alignment: Alignment.centerRight,
                    child: RefreshButton(onPressed: refresh),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              if (c.patron.value != null)
                Text(
                  '${c.patron.value!.name}님 · 이용증 ${c.patron.value!.cardNo}',
                  textAlign: TextAlign.center,
                  style: const TextStyle(color: R0Colors.textDim),
                ),
              // 연장·취소 결과 안내를 스크린리더가 읽게 합니다.
              Semantics(
                liveRegion: true,
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 10),
                  child: Text(c.message.value ?? '', textAlign: TextAlign.center),
                ),
              ),
              LogHeader('Loans · 빌린 책 ${active.length}/5', heading: '빌린 책 ${active.length}/5'),
              const SizedBox(height: 6),
              if (!c.loading.value && active.isEmpty)
                const Text('지금 빌린 책이 없습니다.', style: TextStyle(color: R0Colors.textDim)),
              for (final l in active)
                _Row(
                  title: l.title,
                  subtitle:
                      // 연장할 수 없으면 까닭(웹·서버와 같은 문구)을 함께 보입니다.
                      '${formatDate(l.dueAt)}까지 · ${dueLabel(l.dueAt)}${l.renewBlockReason != null ? ' · ${l.renewBlockReason}' : ''}',
                  late: l.overdueDays > 0,
                  onTap: () => Get.to<void>(() => BookPage(bookId: l.bookId)),
                  action: HudButton(
                    label: '연장',
                    // 버튼 글자는 "연장"뿐이라 어느 책인지 스크린리더용 이름을 따로 붙입니다.
                    semanticLabel: '연장: 「${l.title}」',
                    // 연장할 수 없으면 null을 넘겨 버튼을 끕니다.
                    onPressed: l.renewBlockReason == null ? () => c.renew(l) : null,
                  ),
                ),
              const SizedBox(height: 24),
              LogHeader('Holds · 예약 ${c.reservations.length}/3', heading: '예약 ${c.reservations.length}/3'),
              const SizedBox(height: 6),
              if (!c.loading.value && c.reservations.isEmpty)
                const Text('예약한 책이 없습니다.', style: TextStyle(color: R0Colors.textDim)),
              for (final r in c.reservations)
                _Row(
                  title: r.title,
                  subtitle: r.status == 'ready' && r.readyUntil != null
                      ? '도착했습니다 · ${formatDate(r.readyUntil!)}까지 대출 데스크에서 찾아가세요'
                      : '대기 ${r.position ?? '-'}번째 · ${formatDate(r.createdAt)} 예약',
                  ready: r.status == 'ready',
                  onTap: () => Get.to<void>(() => BookPage(bookId: r.bookId)),
                  action: HudButton(label: '취소', semanticLabel: '취소: 「${r.title}」 예약', onPressed: () => c.cancel(r)),
                ),
              const SizedBox(height: 24),
              const LogHeader('History · 지난 대출', heading: '지난 대출'),
              // 지난 대출은 최근 10권만
              for (final l in history.take(10))
                _Row(
                  title: l.title,
                  subtitle:
                      '${formatDate(l.loanedAt)} 대출 · ${l.returnedAt != null ? formatDate(l.returnedAt!) : ''} 반납',
                  onTap: () => Get.to<void>(() => BookPage(bookId: l.bookId)),
                ),
            ],
          );
        }),
      ),
    );
  }
}

class _Row extends StatelessWidget {
  const _Row({
    required this.title,
    required this.subtitle,
    required this.onTap,
    this.action,
    this.late = false,
    this.ready = false,
  });

  final String title;
  final String subtitle;
  final VoidCallback onTap;
  final Widget? action;
  final bool late;
  final bool ready;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 12),
      decoration: const BoxDecoration(
        border: Border(bottom: BorderSide(color: R0Colors.line)),
      ),
      child: Row(
        children: [
          Expanded(
            child: InkWell(
              onTap: onTap,
              child: ConstrainedBox(
                // 누르는 영역을 48px 이상으로(조작 크기 기준)
                constraints: const BoxConstraints(minHeight: 48),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      title,
                      style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: R0Colors.textBright),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      subtitle,
                      style: TextStyle(
                        fontSize: 13,
                        // 연체면 위험 색, 찾아갈 예약이면 초록, 그 밖은 흐린 색
                        color: late
                            ? R0Colors.danger
                            : ready
                            ? R0Colors.ok
                            : R0Colors.textDim,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          // 동작 버튼이 있을 때만 간격과 버튼을 넣습니다.
          if (action != null) ...[const SizedBox(width: 12), action!],
        ],
      ),
    );
  }
}
