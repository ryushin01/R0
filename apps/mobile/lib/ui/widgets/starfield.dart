import 'dart:math';

import 'package:flutter/material.dart';

import '../../app/theme.dart';

/// 별 배경과 아래에서 떠오르는 행성 테두리(웹의 Starfield와 같은 연출). 움직임 줄이기면 멈춘다.
class Starfield extends StatefulWidget {
  const Starfield({super.key, this.horizon = true, required this.child});

  final bool horizon;
  final Widget child;

  @override
  State<Starfield> createState() => _StarfieldState();
}

// SingleTickerProviderStateMixin: 애니메이션 컨트롤러가 화면 갱신 신호(vsync)를 받게 합니다(화면이 안 보이면 멈춤).
class _StarfieldState extends State<Starfield> with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(vsync: this, duration: const Duration(seconds: 6));

  @override
  // 접근성 설정(동작 줄이기)이 바뀌면 불리는 곳. 켜져 있으면 반짝임을 멈춥니다.
  void didChangeDependencies() {
    super.didChangeDependencies();
    final reduce = MediaQuery.of(context).disableAnimations;
    if (reduce) {
      _controller.stop();
    } else if (!_controller.isAnimating) {
      _controller.repeat();
    }
  }

  @override
  void dispose() {
    // 컨트롤러를 버리지 않으면 화면이 사라진 뒤에도 갱신 신호를 받아 자원이 샙니다.
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Stack(
      fit: StackFit.expand,
      children: [
        // 배경은 꾸밈이라 스크린리더 트리에서 뺍니다.
        ExcludeSemantics(
          // RepaintBoundary: 별 배경만 따로 다시 그려, 앞의 화면 내용까지 매번 다시 그리지 않게 합니다.
          child: RepaintBoundary(
            child: AnimatedBuilder(
              animation: _controller,
              builder: (context, _) => CustomPaint(painter: _StarPainter(_controller.value, widget.horizon)),
            ),
          ),
        ),
        widget.child,
      ],
    );
  }
}

class _StarPainter extends CustomPainter {
  _StarPainter(this.t, this.horizon);

  final double t;
  final bool horizon;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawRect(Offset.zero & size, Paint()..color = R0Colors.bg);
    // 씨앗이 고정된 난수라 매번 같은 자리에 별을 그립니다(반짝임만 시간에 따라 바뀜).
    final r = Random(7);
    // 화면 넓이에 비례한 별 수(웹과 같은 밀도)
    final count = (size.width * size.height / 1000000 * 260).round();
    final paint = Paint();
    for (var i = 0; i < count; i++) {
      final x = r.nextDouble() * size.width;
      final y = r.nextDouble() * size.height;
      final radius = r.nextDouble() < 0.92 ? 0.3 + r.nextDouble() * 0.7 : 1 + r.nextDouble() * 0.6;
      final base = 0.25 + r.nextDouble() * 0.75;
      final phase = r.nextDouble() * pi * 2;
      final twinkle = 0.65 + 0.35 * sin(phase + t * pi * 2 * (0.5 + r.nextDouble()));
      paint.color = (radius > 1 ? R0Colors.textBright : R0Colors.text).withValues(alpha: (base * twinkle).clamp(0, 1));
      canvas.drawCircle(Offset(x, y), radius, paint);
    }
    if (horizon) {
      // 화면보다 큰 원을 아래에 두어 둥근 지평선처럼 보이게 합니다(빛 테두리 → 검은 행성 순서로 그림).
      final d = max(size.width * 1.6, 900.0);
      final rect = Rect.fromCenter(center: Offset(size.width / 2, size.height * 0.32 + d / 2), width: d, height: d);
      canvas.drawOval(
        rect,
        Paint()
          ..color = const Color(0x3378B4DC)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 3
          ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 8),
      );
      canvas.drawOval(rect, Paint()..color = const Color(0xFF020304));
    }
  }

  @override
  // 시간 값이 바뀔 때만 다시 그립니다.
  bool shouldRepaint(_StarPainter old) => old.t != t;
}
