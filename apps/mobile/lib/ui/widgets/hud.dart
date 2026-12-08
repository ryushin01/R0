// [파일 설명] 앱 공통 HUD 위젯: 꺾쇠 버튼, LOG 머리글, 빗금 막대, 안내 띠, 로고, 넓은 자간 제목(웹 @r0/ui와 같은 연출)
import 'package:flutter/material.dart';

import '../../app/theme.dart';

/// HUD 버튼: 반투명 유리판, 왼쪽 위·오른쪽 아래 꺾쇠. 누르거나 초점을 받으면 꺾쇠가 테두리 전체로 자란다.
class HudButton extends StatefulWidget {
  const HudButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.accent = false,
    this.expand = false,
    this.semanticLabel,
  });

  final String label;
  final VoidCallback? onPressed;
  final bool accent;
  final bool expand;
  final String? semanticLabel;

  @override
  State<HudButton> createState() => _HudButtonState();
}

class _HudButtonState extends State<HudButton> {
  // 꺾쇠가 자라난 상태(눌림·초점·마우스 올림)
  bool _active = false;

  @override
  Widget build(BuildContext context) {
    // 꺼진 버튼은 흐린 색, 강조 버튼은 주황, 그 밖은 하늘색
    final color = widget.onPressed == null ? R0Colors.textDim : (widget.accent ? R0Colors.accent : R0Colors.text);
    final reduce = MediaQuery.of(context).disableAnimations;
    // 안쪽 글자 대신 버튼 하나로 읽히게 하고, 꺼졌으면 "사용 불가"로 알립니다.
    return Semantics(
      button: true,
      enabled: widget.onPressed != null,
      label: widget.semanticLabel ?? widget.label,
      excludeSemantics: true,
      // FocusableActionDetector: 키보드 초점·마우스 올림을 감지하고, Enter·Space(ActivateIntent)로도 누를 수 있게 합니다.
      child: FocusableActionDetector(
        enabled: widget.onPressed != null,
        onShowFocusHighlight: (v) => setState(() => _active = v),
        onShowHoverHighlight: (v) => setState(() => _active = v),
        actions: {ActivateIntent: CallbackAction<ActivateIntent>(onInvoke: (_) => widget.onPressed?.call())},
        child: GestureDetector(
          onTap: widget.onPressed,
          onTapDown: (_) => setState(() => _active = true),
          onTapCancel: () => setState(() => _active = false),
          onTapUp: (_) => setState(() => _active = false),
          child: ConstrainedBox(
            // 누르는 영역을 48px 이상으로(조작 크기 기준)
            constraints: BoxConstraints(minHeight: 48, minWidth: widget.expand ? double.infinity : 48),
            child: Opacity(
              opacity: widget.onPressed == null ? 0.45 : 1,
              // 0→1로 부드럽게 바뀌는 값으로 꺾쇠 길이를 그립니다. "동작 줄이기"면 바로 바뀝니다.
              child: TweenAnimationBuilder<double>(
                tween: Tween(end: _active ? 1 : 0),
                duration: reduce ? Duration.zero : const Duration(milliseconds: 300),
                curve: const Cubic(0.2, 0.7, 0.3, 1),
                builder: (context, v, child) => CustomPaint(painter: _CornerPainter(color, v), child: child),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 13),
                  decoration: BoxDecoration(
                    color: const Color(0x17AEF4FB),
                    border: Border.all(color: R0Colors.line),
                  ),
                  alignment: widget.expand ? Alignment.center : null,
                  child: Text(
                    // 웹과 같이 대문자·넓은 자간(한글은 그대로)
                    widget.label.toUpperCase(),
                    textAlign: TextAlign.center,
                    style: TextStyle(color: color, fontSize: 14, fontWeight: FontWeight.w500, letterSpacing: 3.5),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _CornerPainter extends CustomPainter {
  _CornerPainter(this.color, this.grow);

  final Color color;
  final double grow;

  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()
      ..color = color
      ..strokeWidth = 2
      ..style = PaintingStyle.stroke;
    // grow가 0이면 12px 꺾쇠, 1이면 테두리 전체
    final w = 12 + (size.width - 12) * grow;
    final h = 12 + (size.height - 12) * grow;
    canvas.drawPath(
      Path()
        ..moveTo(0, h)
        ..lineTo(0, 0)
        ..lineTo(w, 0),
      p,
    );
    canvas.drawPath(
      Path()
        ..moveTo(size.width - w, size.height)
        ..lineTo(size.width, size.height)
        ..lineTo(size.width, size.height - h),
      p,
    );
  }

  @override
  bool shouldRepaint(_CornerPainter old) => old.grow != grow || old.color != color;
}

/// LOG 머리글: 빛나는 네모 점 + 넓은 자간 대문자. 장식이라 화면 낭독기에서는 숨긴다.
class LogHeader extends StatelessWidget {
  const LogHeader(this.label, {super.key, this.heading});

  final String label;

  /// 화면 낭독기에 읽힐 제목(예: '빌린 책 3/5권'). 비우면 장식으로 숨긴다.
  final String? heading;

  @override
  Widget build(BuildContext context) {
    // 장식 머리글은 숨기고, 제목(heading)을 주면 그 글을 제목으로 읽힙니다.
    final row = ExcludeSemantics(
      child: Row(
        children: [
          Container(
            width: 8,
            height: 8,
            decoration: const BoxDecoration(
              color: R0Colors.text,
              boxShadow: [BoxShadow(color: R0Colors.text, blurRadius: 6)],
            ),
          ),
          const SizedBox(width: 10),
          Flexible(
            child: Text(
              label.toUpperCase(),
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 11, letterSpacing: 3.5, color: R0Colors.text),
            ),
          ),
        ],
      ),
    );
    final h = heading;
    return h == null ? row : Semantics(header: true, label: h, child: row);
  }
}

/// 빗금 막대(로그 패널 옆 장식)
class HatchRail extends StatelessWidget {
  const HatchRail({super.key});

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: CustomPaint(size: const Size(double.infinity, 7), painter: _HatchPainter()),
  );
}

class _HatchPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()
      ..strokeWidth = 2
      ..color = R0Colors.text.withValues(alpha: 0.35);
    for (double x = 0; x < size.width; x += 7) {
      // 가운데는 진하고 양 끝으로 갈수록 옅어지게(웹의 마스크와 같은 효과)
      final fade = 1 - ((x / size.width) - 0.5).abs() * 1.6;
      p.color = R0Colors.text.withValues(alpha: (0.45 * fade).clamp(0.05, 0.45));
      canvas.drawLine(Offset(x, size.height), Offset(x + 5, 0), p);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

/// 화면 위 안내 띠(데모·오프라인). 바뀌면 화면 낭독기가 읽는다.
class StatusBanner extends StatelessWidget {
  const StatusBanner(this.text, {super.key});

  final String text;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      // liveRegion: 안내가 바뀌면 스크린리더가 읽습니다(웹의 role="status").
      liveRegion: true,
      container: true,
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        decoration: const BoxDecoration(
          color: Color(0x1AF0B49A),
          border: Border(bottom: BorderSide(color: R0Colors.line)),
        ),
        child: Row(
          children: [
            Container(width: 8, height: 8, color: R0Colors.accent),
            const SizedBox(width: 10),
            Expanded(
              child: Text(text, style: const TextStyle(fontSize: 13, color: R0Colors.textBright)),
            ),
          ],
        ),
      ),
    );
  }
}

/// R0 로고(흰 리본 R, 투명 바탕)
class R0Logo extends StatelessWidget {
  const R0Logo({super.key, this.size = 48, this.semanticLabel});

  final double size;
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    return Image.asset(
      'assets/brand/logo-mark.png',
      width: size,
      height: size,
      semanticLabel: semanticLabel,
      // 이름이 없으면 장식으로 숨깁니다.
      excludeFromSemantics: semanticLabel == null,
    );
  }
}

/// 넓은 자간의 큰 제목(CRT 번짐 대신 빛 번짐 그림자)
class WideTitle extends StatelessWidget {
  const WideTitle(this.text, {super.key, this.size = 26});

  final String text;
  final double size;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      header: true,
      child: Text(
        text.toUpperCase(),
        textAlign: TextAlign.center,
        style: TextStyle(
          fontFamily: 'VarelaRound',
          fontFamilyFallback: const ['Pretendard'],
          fontSize: size,
          letterSpacing: size * 0.42,
          color: R0Colors.text,
          shadows: const [
            // 빨강·파랑 그림자를 좌우로 1.2px 밀어 웹의 CRT 번짐을 흉내 냅니다.
            Shadow(color: Color(0x8CFF3C3C), offset: Offset(-1.2, 0)),
            Shadow(color: Color(0x993C8CFF), offset: Offset(1.2, 0)),
            ...glowShadows,
          ],
        ),
      ),
    );
  }
}
