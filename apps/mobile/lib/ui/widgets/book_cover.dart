import 'package:flutter/material.dart';

import '../../app/theme.dart';
import '../../data/models.dart';

const _kdcHue = {
  '000': 210,
  '100': 265,
  '200': 35,
  '300': 160,
  '400': 190,
  '500': 225,
  '600': 320,
  '700': 95,
  '800': 200,
  '900': 15,
};

/// 표지: 표지 주소가 있으면 그림(출처 표기), 없으면 R0가 그리는 기본 썸네일(분류별 색)
class BookCover extends StatelessWidget {
  const BookCover({super.key, required this.book, this.width = 72, this.decorative = true});

  final BookSummary book;
  final double width;
  final bool decorative;

  @override
  Widget build(BuildContext context) {
    final height = width * 1.5;
    final url = book.coverUrl;
    if (url != null && url.startsWith('https://')) {
      return Image.network(
        url,
        width: width,
        height: height,
        fit: BoxFit.cover,
        semanticLabel: decorative ? null : '「${book.title}」 표지',
        excludeFromSemantics: decorative,
        errorBuilder: (_, _, _) => _textCover(height),
      );
    }
    return _textCover(height);
  }

  Widget _textCover(double height) {
    final hue = (_kdcHue[book.kdc] ?? 195).toDouble();
    final cover = Container(
      width: width,
      height: height,
      padding: EdgeInsets.all(width * 0.1),
      decoration: BoxDecoration(
        border: Border.all(color: R0Colors.line),
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [HSLColor.fromAHSL(1, hue, 0.45, 0.16).toColor(), HSLColor.fromAHSL(1, hue, 0.5, 0.06).toColor()],
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            'KDC ${book.kdc}',
            style: TextStyle(fontSize: width * 0.09, letterSpacing: 1.5, color: R0Colors.text),
          ),
          // 기본 썸네일 아이콘: 도서는 펼친 책, 음반은 디스크
          Align(
            alignment: Alignment.center,
            child: Icon(
              book.isMusic ? Icons.album_outlined : Icons.menu_book_outlined,
              size: width * 0.28,
              color: R0Colors.textBright.withValues(alpha: 0.55),
            ),
          ),
          Text(
            book.title,
            maxLines: 4,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: width * 0.14,
              fontWeight: FontWeight.w700,
              height: 1.25,
              color: R0Colors.textBright,
            ),
          ),
          Text(
            book.author,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(fontSize: width * 0.1, color: R0Colors.text),
          ),
        ],
      ),
    );
    return decorative
        ? ExcludeSemantics(child: cover)
        : Semantics(
            image: true,
            label: '「${book.title}」 기본 표지',
            child: ExcludeSemantics(child: cover),
          );
  }
}
