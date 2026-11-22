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

class _StarfieldState extends State<Starfield> with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(vsync: this, duration: const Duration(seconds: 6));

  @override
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
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Stack(
      fit: StackFit.expand,
      children: [
        ExcludeSemantics(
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
    final r = Random(7);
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
  bool shouldRepaint(_StarPainter old) => old.t != t;
}
