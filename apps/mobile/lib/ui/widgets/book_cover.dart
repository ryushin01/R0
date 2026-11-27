import 'package:flutter/material.dart';

import '../../app/theme.dart';
import '../../data/models.dart';
import 'cover_design.dart';

/// 표지: 표지 주소가 있으면 그림(출처 표기), 없거나 받지 못하면 R0가 그리는 생성 표지
/// (분류·분야 색, 책마다 다른 무늬, 제목·저자). 웹과 같은 계산(`cover_design.dart`)을 쓴다.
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
    final design = coverDesign(seed: book.isbn13, kdc: book.kdc, category: book.category);
    final hue = design.hue.toDouble();
    final content = Padding(
      padding: EdgeInsets.all(width * 0.1),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            'KDC ${book.kdc}',
            style: TextStyle(fontSize: width * 0.09, letterSpacing: 1.5, color: R0Colors.text),
          ),
          // 생성 표지 아이콘: 도서는 펼친 책, 음반은 디스크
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
    final cover = Container(
      width: width,
      height: height,
      clipBehavior: Clip.hardEdge,
      decoration: BoxDecoration(
        border: Border.all(color: R0Colors.line),
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [HSLColor.fromAHSL(1, hue, 0.45, 0.16).toColor(), HSLColor.fromAHSL(1, hue, 0.5, 0.06).toColor()],
        ),
      ),
      child: Stack(
        fit: StackFit.expand,
        children: [
          Opacity(opacity: 0.32, child: CustomPaint(painter: CoverPatternPainter(design))),
          // 아래쪽을 어둡게 눌러 제목·저자가 무늬 위에서도 잘 읽히게 한다.
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                stops: [0.3, 0.78],
                colors: [Color(0x00000000), Color(0xB8000000)],
              ),
            ),
          ),
          content,
        ],
      ),
    );
    return decorative
        ? ExcludeSemantics(child: cover)
        : Semantics(
            image: true,
            label: '「${book.title}」 생성 표지',
            child: ExcludeSemantics(child: cover),
          );
  }
}

/// 생성 표지의 무늬. 웹(`BookCover`의 SVG)과 같은 200×300 좌표에 그리고 크기에 맞춰 늘인다.
class CoverPatternPainter extends CustomPainter {
  CoverPatternPainter(this.design);

  final CoverDesign design;

  @override
  void paint(Canvas canvas, Size size) {
    // 웹의 preserveAspectRatio="xMidYMid slice"와 같게: 2:3 표지라 비율 그대로 늘인다.
    final scale = size.width / 200 > size.height / 300 ? size.width / 200 : size.height / 300;
    canvas.save();
    canvas.translate((size.width - 200 * scale) / 2, (size.height - 300 * scale) / 2);
    canvas.scale(scale);
    final color = HSLColor.fromAHSL(1, design.accentHue.toDouble(), 0.7, 0.62).toColor();
    final v = design.variant;
    final stroke = Paint()
      ..color = color
      ..style = PaintingStyle.stroke;
    final fill = Paint()..color = color;
    void rotate() {
      canvas.translate(100, 150);
      canvas.rotate(design.angle * 3.141592653589793 / 180);
      canvas.translate(-100, -150);
    }

    switch (design.pattern) {
      case CoverPattern.stripes:
        rotate();
        stroke.strokeWidth = 3 + v * 2.0;
        for (var i = 0; i < 9; i++) {
          final y = i * (34 + v * 6.0) - 20;
          canvas.drawLine(Offset(-100, y), Offset(300, y), stroke);
        }
      case CoverPattern.rings:
        rotate();
        stroke.strokeWidth = 2;
        for (var i = 0; i < 7; i++) {
          canvas.drawCircle(Offset(v.isOdd ? 190 : 10, v < 2 ? 40 : 200), 18 + i * (16 + v * 3.0), stroke);
        }
      case CoverPattern.grid:
        rotate();
        final side = 8 + v * 3.0;
        for (var i = 0; i < 49; i++) {
          canvas.drawRect(Rect.fromLTWH((i % 7) * 34.0 - 20, (i ~/ 7) * 34.0 + 10, side, side), fill);
        }
      case CoverPattern.waves:
        stroke.strokeWidth = 2.5;
        canvas.translate((design.angle % 50) - 25, 0);
        for (var i = 0; i < 8; i++) {
          final y = 20 + i * 36.0;
          final a = 10 + v * 5.0;
          // SVG의 Q·T(이어지는 2차 곡선)와 같은 모양
          final path = Path()
            ..moveTo(-10, y)
            ..quadraticBezierTo(40, y - a, 90, y)
            ..quadraticBezierTo(140, y + a, 190, y)
            ..quadraticBezierTo(240, y - a, 290, y);
          canvas.drawPath(path, stroke);
        }
      case CoverPattern.band:
        rotate();
        canvas.drawRect(Rect.fromLTWH(-100, 60 + v * 30.0, 400, 44 + v * 8.0), fill);
        canvas.drawRect(Rect.fromLTWH(-100, 124 + v * 34.0, 400, 6), fill);
      case CoverPattern.dots:
        rotate();
        for (var i = 0; i < 60; i++) {
          final cx = (i % 6) * 38.0 + ((i ~/ 6) % 2) * 19 + 5;
          final cy = (i ~/ 6) * 32.0 + 8;
          canvas.drawCircle(Offset(cx, cy), 2 + ((i + v) % 4).toDouble(), fill);
        }
    }
    canvas.restore();
  }

  @override
  bool shouldRepaint(CoverPatternPainter oldDelegate) => oldDelegate.design != design;
}
