import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../app/theme.dart';
import '../../controllers/shelf_controller.dart';
import '../format.dart';
import '../widgets/hud.dart';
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
      child: RefreshIndicator(
        onRefresh: c.load,
        child: Obx(() {
          final active = c.loans.where((l) => l.active).toList();
          final history = c.loans.where((l) => !l.active).toList();
          return ListView(
            padding: const EdgeInsets.fromLTRB(20, 28, 20, 40),
            children: [
              const WideTitle('My Shelf', size: 22),
              const SizedBox(height: 8),
              if (c.patron.value != null)
                Text(
                  '${c.patron.value!.name}님 · 이용증 ${c.patron.value!.cardNo}',
                  textAlign: TextAlign.center,
                  style: const TextStyle(color: R0Colors.textDim),
                ),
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
                      '${formatDate(l.dueAt)}까지 · ${dueLabel(l.dueAt)}${l.renewBlockReason != null ? ' · ${l.renewBlockReason}' : ''}',
                  late: l.overdueDays > 0,
                  onTap: () => Get.to<void>(() => BookPage(bookId: l.bookId)),
                  action: HudButton(
                    label: '연장',
                    semanticLabel: '연장: 「${l.title}」',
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
          if (action != null) ...[const SizedBox(width: 12), action!],
        ],
      ),
    );
  }
}
