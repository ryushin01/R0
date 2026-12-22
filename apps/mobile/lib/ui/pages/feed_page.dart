// [파일 설명] 피드 화면: 도서관 소식(공지·행사·신착)을 로그 카드로 보이고, 신착 카드는 책 상세로 이어집니다.
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../app/theme.dart';
import '../../controllers/feed_controller.dart';
import '../format.dart';
import '../widgets/hud.dart';
import '../widgets/refreshable.dart';
import '../widgets/starfield.dart';
import 'book_page.dart';

/// 피드: 공지·행사·새로 들어온 책(사서가 어드민에서 올린 소식)
class FeedPage extends StatelessWidget {
  const FeedPage({super.key});

  @override
  Widget build(BuildContext context) {
    final c = Get.find<FeedController>();
    return Starfield(
      // 아래로 당기면 새로 불러옵니다.
      child: Refreshable(
        onRefresh: c.load,
        error: () => c.error.value,
        builder: (context, refresh) => Obx(() {
          if (c.loading.value && c.items.isEmpty) {
            // 불러오는 중 안내를 스크린리더가 읽게 합니다.
            return Center(child: Semantics(liveRegion: true, child: const Text('소식을 불러오는 중')));
          }
          return ListView(
            // 소식이 적어 화면을 채우지 못해도 당길 수 있게 합니다.
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(20, 28, 20, 40),
            children: [
              // 제목은 가운데 그대로 두고, 오른쪽 끝에 당김과 같은 일을 하는 버튼을 겹쳐 둡니다.
              Stack(
                alignment: Alignment.center,
                children: [
                  const WideTitle('Feed', size: 22),
                  Align(
                    alignment: Alignment.centerRight,
                    child: RefreshButton(onPressed: refresh),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              const Text(
                '도서관 소식',
                textAlign: TextAlign.center,
                style: TextStyle(color: R0Colors.textDim),
              ),
              const SizedBox(height: 24),
              if (c.error.value != null) Text(c.error.value!, style: const TextStyle(color: R0Colors.danger)),
              // indexed: (순번, 항목) 레코드로 돌며 순번을 "Log 01/04" 머리글에 씁니다. ...[]는 목록 펼치기입니다.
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
            // header: true로 스크린리더의 제목 탐색에 잡히게 합니다.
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
    // 책과 이어진 소식(신착)만 누를 수 있게 합니다.
    if (id == null) return content;
    // 카드 전체를 버튼으로 알리고, 무엇이 열리는지 hint로 알려 줍니다.
    return Semantics(
      button: true,
      hint: '책 정보 열기',
      child: InkWell(
        // GetX로 책 상세 화면을 엽니다(뒤로 가기로 돌아옴).
        onTap: () => Get.to<void>(() => BookPage(bookId: id)),
        child: content,
      ),
    );
  }
}
