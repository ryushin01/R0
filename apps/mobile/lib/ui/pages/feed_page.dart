import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../app/theme.dart';
import '../../controllers/feed_controller.dart';
import '../format.dart';
import '../widgets/hud.dart';
import '../widgets/starfield.dart';
import 'book_page.dart';

/// 피드: 공지·행사·새로 들어온 책(사서가 어드민에서 올린 소식)
class FeedPage extends StatelessWidget {
  const FeedPage({super.key});

  @override
  Widget build(BuildContext context) {
    final c = Get.find<FeedController>();
    return Starfield(
      child: RefreshIndicator(
        onRefresh: c.load,
        child: Obx(() {
          if (c.loading.value && c.items.isEmpty) {
            return Center(child: Semantics(liveRegion: true, child: const Text('소식을 불러오는 중')));
          }
          return ListView(
            padding: const EdgeInsets.fromLTRB(20, 28, 20, 40),
            children: [
              const WideTitle('Feed', size: 22),
              const SizedBox(height: 8),
              const Text(
                '도서관 소식',
                textAlign: TextAlign.center,
                style: TextStyle(color: R0Colors.textDim),
              ),
              const SizedBox(height: 24),
              if (c.error.value != null) Text(c.error.value!, style: const TextStyle(color: R0Colors.danger)),
              for (final (i, item) in c.items.indexed) ...[
                _FeedCard(
                  index: i,
                  total: c.items.length,
                  title: item.title,
                  body: item.body,
                  kind: item.kindLabel,
                  date: formatDate(item.publishedAt),
                  bookId: item.bookId,
                ),
                const SizedBox(height: 18),
              ],
            ],
          );
        }),
      ),
    );
  }
}

class _FeedCard extends StatelessWidget {
  const _FeedCard({
    required this.index,
    required this.total,
    required this.title,
    required this.body,
    required this.kind,
    required this.date,
    required this.bookId,
  });

  final int index;
  final int total;
  final String title;
  final String body;
  final String kind;
  final String date;
  final String? bookId;

  @override
  Widget build(BuildContext context) {
    final content = Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: R0Colors.panel,
        border: Border.all(color: R0Colors.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          LogHeader('Log ${(index + 1).toString().padLeft(2, '0')}/${total.toString().padLeft(2, '0')} · $kind'),
          const SizedBox(height: 10),
          const HatchRail(),
          const SizedBox(height: 12),
          Semantics(
            header: true,
            child: Text(
              '[$kind] $title',
              style: const TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w700,
                color: R0Colors.textBright,
                shadows: glowShadows,
              ),
            ),
          ),
          const SizedBox(height: 8),
          Text(body, style: const TextStyle(fontSize: 15, height: 1.6, color: R0Colors.text)),
          const SizedBox(height: 10),
          Text(date, style: const TextStyle(fontSize: 12, color: R0Colors.textDim)),
        ],
      ),
    );
    final id = bookId;
    if (id == null) return content;
    return Semantics(
      button: true,
      hint: '책 정보 열기',
      child: InkWell(
        onTap: () => Get.to<void>(() => BookPage(bookId: id)),
        child: content,
      ),
    );
  }
}
