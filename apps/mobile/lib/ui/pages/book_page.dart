import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../app/theme.dart';
import '../../controllers/app_controller.dart';
import '../../controllers/shelf_controller.dart';
import '../../data/library_api.dart';
import '../../data/models.dart';
import '../format.dart';
import '../widgets/book_cover.dart';
import '../widgets/hud.dart';
import 'web_view_page.dart';

/// 책 상세: 서지 정보·복본·예약·같은 저자/분류·검색 웹에서 보기
class BookPage extends StatefulWidget {
  const BookPage({super.key, required this.bookId});

  final String bookId;

  @override
  State<BookPage> createState() => _BookPageState();
}

class _BookPageState extends State<BookPage> {
  late Future<(BookDetail, List<BookSummary>)> _future = _load();
  String? _message;

  Future<(BookDetail, List<BookSummary>)> _load() async {
    final api = Get.find<AppController>().api;
    return (await api.book(widget.bookId), await api.related(widget.bookId));
  }

  Future<void> _openWeb() async {
    final url = '${Get.find<AppController>().config.searchUrl}books/${widget.bookId}';
    if (kIsWeb) {
      await launchUrl(Uri.parse(url), webOnlyWindowName: '_blank');
    } else {
      await Get.to<void>(() => WebViewPage(title: '검색 웹', url: url));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('BOOK')),
      body: FutureBuilder(
        future: _future,
        builder: (context, snap) {
          if (snap.hasError) {
            final e = snap.error;
            return Center(child: Text(e is ApiException ? e.message : '책 정보를 불러오지 못했습니다.'));
          }
          final data = snap.data;
          if (data == null) return Center(child: Semantics(liveRegion: true, child: const Text('불러오는 중')));
          final (detail, related) = data;
          final b = detail.summary;
          final onShelf = detail.copies.where((c) => c.status == 'available').firstOrNull;
          return ListView(
            padding: const EdgeInsets.all(20),
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  BookCover(book: b, width: 110, decorative: false),
                  const SizedBox(width: 18),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        LogHeader('KDC ${b.kdc} · ${b.kdcName}'),
                        const SizedBox(height: 10),
                        Semantics(
                          header: true,
                          child: Text(
                            b.title,
                            style: const TextStyle(
                              fontSize: 24,
                              fontWeight: FontWeight.w700,
                              color: R0Colors.textBright,
                            ),
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          b.author,
                          style: const TextStyle(fontSize: 16, color: R0Colors.text, shadows: glowShadows),
                        ),
                        const SizedBox(height: 10),
                        Text(
                          '${b.publisher} · ${b.pubYear}${b.pages != null ? ' · ${b.pages}쪽' : ''}',
                          style: const TextStyle(color: R0Colors.textDim),
                        ),
                        Text('ISBN ${b.isbn13}', style: const TextStyle(color: R0Colors.textDim)),
                        const SizedBox(height: 8),
                        Text(
                          b.availabilityLabel,
                          style: TextStyle(color: b.availableCopies > 0 ? R0Colors.ok : R0Colors.warn),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              if (onShelf != null)
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: const BoxDecoration(
                    color: Color(0x0F9FF0C4),
                    border: Border(left: BorderSide(color: R0Colors.ok, width: 2)),
                  ),
                  child: Text('지금 서가에 있습니다. ${onShelf.location}에서 청구기호 ${onShelf.callNumber}를 찾아 대출 데스크로 가져오세요.'),
                ),
              if (onShelf == null && b.totalCopies > 0)
                HudButton(
                  label: '예약하기',
                  accent: true,
                  expand: true,
                  onPressed: () async {
                    final text = await Get.find<ShelfController>().reserve(b.id);
                    setState(() {
                      _message = text;
                      _future = _load();
                    });
                  },
                ),
              if (_message != null)
                Semantics(
                  liveRegion: true,
                  child: Padding(padding: const EdgeInsets.only(top: 10), child: Text(_message!)),
                ),
              const SizedBox(height: 12),
              HudButton(label: '검색 웹에서 보기', expand: true, onPressed: _openWeb),
              const SizedBox(height: 28),
              const LogHeader('Copies · 소장 정보', heading: '소장 정보'),
              const SizedBox(height: 8),
              for (final c in detail.copies)
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text('${c.id} · ${c.callNumber}'),
                  subtitle: Text(
                    '${c.location} · ${c.statusLabel}${c.dueAt != null ? ' · ${formatDate(c.dueAt!)} 반납 예정' : ''}',
                  ),
                ),
              if (related.isNotEmpty) ...[
                const SizedBox(height: 20),
                const LogHeader('Related · 같은 저자·분류', heading: '같은 저자·분류의 책'),
                const SizedBox(height: 12),
                SizedBox(
                  height: 190,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: related.length,
                    separatorBuilder: (_, _) => const SizedBox(width: 14),
                    itemBuilder: (context, i) {
                      final r = related[i];
                      return Semantics(
                        button: true,
                        label: r.title,
                        excludeSemantics: true,
                        child: InkWell(
                          onTap: () => Get.off<void>(() => BookPage(bookId: r.id), preventDuplicates: false),
                          child: SizedBox(
                            width: 96,
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                BookCover(book: r, width: 96),
                                const SizedBox(height: 6),
                                Text(
                                  r.title,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(fontSize: 13),
                                ),
                              ],
                            ),
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ],
              const SizedBox(height: 24),
              const Text('서지 정보: Open Library (CC0)', style: TextStyle(fontSize: 12, color: R0Colors.textDim)),
            ],
          );
        },
      ),
    );
  }
}
