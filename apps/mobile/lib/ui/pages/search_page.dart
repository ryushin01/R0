// [파일 설명] 검색 화면: 검색어(초성 가능)·분야·분류·출판 연도·대출 가능·정렬 조건과 결과 목록(더 보기)
import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../../app/theme.dart';
import '../../controllers/search_controller.dart';
import '../../data/models.dart';
import '../widgets/book_cover.dart';
import '../widgets/hud.dart';
import '../widgets/refreshable.dart';
import 'book_page.dart';

// 정렬 값과 화면 문구(웹과 같은 값)
const _sorts = {'relevance': '정확도순', 'popular': '많이 빌린 순', 'newest': '최신 출판순', 'oldest': '오래된 출판순', 'title': '제목순'};

/// 검색: 검색어(초성 가능)·분야(장르)·분류·연도·대출 가능·정렬
class SearchPage extends StatefulWidget {
  const SearchPage({super.key});

  @override
  State<SearchPage> createState() => _SearchPageState();
}

class _SearchPageState extends State<SearchPage> {
  // 검색어·연도 입력칸 컨트롤러(화면이 사라질 때 dispose로 정리)
  final _q = TextEditingController();
  final _from = TextEditingController();
  final _to = TextEditingController();
  String? _yearError;

  @override
  void dispose() {
    _q.dispose();
    _from.dispose();
    _to.dispose();
    super.dispose();
  }

  // 검색 실행: 연도를 확인하고, 맞으면 조건을 바꿔 첫 쪽부터 다시 찾습니다.
  void _submit(BookSearchController c) {
    // 빈칸이면 null, 숫자가 아니면 null(tryParse)
    int? parse(String v) => v.trim().isEmpty ? null : int.tryParse(v.trim());
    final from = parse(_from.text);
    final to = parse(_to.text);
    final bad = (_from.text.trim().isNotEmpty && from == null) || (_to.text.trim().isNotEmpty && to == null);
    setState(
      () => _yearError = bad
          ? '연도는 숫자로 적어 주세요.'
          : (from != null && to != null && from > to)
          ? '시작 연도가 끝 연도보다 늦습니다.'
          : null,
    );
    if (_yearError != null) return;
    // yearFrom: () => from: copyWith에서 "null로 바꾸기"와 "그대로 두기"를 구별하려고 값을 함수로 넘깁니다.
    c.run(c.query.value.copyWith(q: _q.text.trim(), yearFrom: () => from, yearTo: () => to, page: 1));
  }

  @override
  Widget build(BuildContext context) {
    final c = Get.find<BookSearchController>();
    // 아래로 당기면(또는 "새로 고침" 버튼) 지금 조건 그대로 첫 쪽부터 다시 찾습니다.
    return Refreshable(
      onRefresh: () => c.run(c.query.value.copyWith(page: 1)),
      error: () => c.error.value,
      builder: (context, refresh) => _content(c, refresh),
    );
  }

  Widget _content(BookSearchController c, VoidCallback refresh) {
    return Obx(() {
      final q = c.query.value;
      // CustomScrollView + Sliver: 조건 영역과 결과 목록을 하나의 스크롤로 잇고, 결과는 보이는 만큼만 그립니다.
      return CustomScrollView(
        // 결과가 적어도 당길 수 있게 합니다.
        physics: const AlwaysScrollableScrollPhysics(),
        slivers: [
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(20, 24, 20, 8),
            sliver: SliverList.list(
              children: [
                Row(
                  children: [
                    const Expanded(child: LogHeader('Archive · Search')),
                    RefreshButton(onPressed: refresh),
                  ],
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: _q,
                  textInputAction: TextInputAction.search,
                  onSubmitted: (_) => _submit(c),
                  decoration: InputDecoration(
                    labelText: '장서 검색',
                    hintText: '제목·저자·출판사·ISBN·초성',
                    suffixIcon: IconButton(tooltip: '검색', icon: const Icon(Icons.search), onPressed: () => _submit(c)),
                  ),
                ),
                const SizedBox(height: 14),
                DropdownButtonFormField<String>(
                  // 고른 분야가 바뀌면 key가 달라져 선택 상자를 새로 만들어 초기값을 맞춥니다.
                  key: ValueKey('category-${q.category}'),
                  initialValue: q.category,
                  isExpanded: true,
                  decoration: const InputDecoration(labelText: '분야(장르)'),
                  items: [
                    const DropdownMenuItem(value: '', child: Text('전체 분야')),
                    // 고른 분야가 지금 결과에 없어도 선택지에 남겨 둔다
                    if (q.category.isNotEmpty && !c.categories.any((e) => e.name == q.category))
                      DropdownMenuItem(value: q.category, child: Text('${q.category} (0)')),
                    for (final e in c.categories)
                      DropdownMenuItem(value: e.name, child: Text('${e.name} (${e.count})')),
                  ],
                  onChanged: (v) => c.setCategory(v ?? ''),
                ),
                const SizedBox(height: 14),
                // 칩 묶음에 "분류(KDC)"라는 이름을 붙여 스크린리더가 묶음으로 읽게 합니다.
                Semantics(
                  container: true,
                  label: '분류(KDC)',
                  child: Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      for (final e in kdcNames.entries)
                        FilterChip(
                          label: Text('${e.key} ${e.value}'),
                          selected: q.kdc.contains(e.key),
                          onSelected: (_) => c.toggleKdc(e.key),
                        ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _from,
                        keyboardType: TextInputType.number,
                        // 연도 오류를 칸 아래에 보이고 스크린리더에도 오류로 알립니다.
                        decoration: InputDecoration(labelText: '출판 연도부터', errorText: _yearError),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: TextField(
                        controller: _to,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(labelText: '까지'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('지금 빌릴 수 있는 책만'),
                  value: q.available,
                  onChanged: (v) => c.run(q.copyWith(available: v, page: 1)),
                ),
                DropdownButtonFormField<String>(
                  initialValue: q.sort,
                  decoration: const InputDecoration(labelText: '정렬'),
                  items: [for (final e in _sorts.entries) DropdownMenuItem(value: e.key, child: Text(e.value))],
                  onChanged: (v) => c.run(q.copyWith(sort: v, page: 1)),
                ),
                const SizedBox(height: 12),
                HudButton(label: '검색', expand: true, onPressed: () => _submit(c)),
                const SizedBox(height: 18),
                // 결과 수가 바뀌면 스크린리더가 읽어 줍니다.
                Semantics(
                  liveRegion: true,
                  child: Text(
                    c.loading.value && c.items.isEmpty ? '찾는 중…' : '검색 결과 ${c.total.value}권',
                    style: const TextStyle(fontSize: 15, letterSpacing: 1.2, color: R0Colors.text),
                  ),
                ),
                if (c.error.value != null) Text(c.error.value!, style: const TextStyle(color: R0Colors.danger)),
                const Divider(color: R0Colors.lineStrong),
              ],
            ),
          ),
          SliverList.builder(
            itemCount: c.items.length,
            itemBuilder: (context, i) => _BookTile(book: c.items[i]),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(20),
              // 더 받을 결과가 있을 때만 "더 보기". 받는 중에는 버튼을 꺼 같은 쪽을 두 번 받지 않습니다.
              child: c.hasMore
                  ? HudButton(label: '더 보기', expand: true, onPressed: c.loading.value ? null : c.more)
                  : const SizedBox.shrink(),
            ),
          ),
        ],
      );
    });
  }
}

class _BookTile extends StatelessWidget {
  const _BookTile({required this.book});

  final BookSummary book;

  @override
  Widget build(BuildContext context) {
    final ok = book.availableCopies > 0;
    // 한 줄 전체를 버튼 하나로 묶고, 제목·저자·출판·대출 가능 여부를 한 문장으로 읽게 합니다.
    return Semantics(
      button: true,
      label: '${book.title}, ${book.author}, ${book.publisher} ${book.pubYear}, ${book.availabilityLabel}',
      excludeSemantics: true,
      child: InkWell(
        onTap: () => Get.to<void>(() => BookPage(bookId: book.id)),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
          decoration: const BoxDecoration(
            border: Border(bottom: BorderSide(color: R0Colors.line)),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              BookCover(book: book, width: 56),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${book.kdc} ${book.kdcName} · ${book.category}',
                      style: const TextStyle(fontSize: 11, letterSpacing: 2, color: R0Colors.text),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      book.title,
                      style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: R0Colors.textBright),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '${book.author} · ${book.publisher} · ${book.pubYear}',
                      style: const TextStyle(fontSize: 13, color: R0Colors.textDim),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      book.availabilityLabel,
                      style: TextStyle(fontSize: 13, color: ok ? R0Colors.ok : R0Colors.warn),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
