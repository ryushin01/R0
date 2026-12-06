import 'package:flutter/material.dart';

/// R0 색: 깊은 우주의 검은 바탕, 얼음빛 글자, 빛 번짐(웹과 같은 토큰)
abstract final class R0Colors {
  static const bg = Color(0xFF05080B);
  static const bgRaised = Color(0xFF0B0F14);
  static const panel = Color(0x14AEF4FB);
  static const text = Color(0xFFC6F5FF);
  static const textBright = Color(0xFFEFFDFF);
  static const textDim = Color(0xFFD9CDCA);
  static const line = Color(0x38E9E6E2);
  static const lineStrong = Color(0x8CC6F5FF);
  static const accent = Color(0xFFF0B49A);
  static const glow = Color(0xFF2EA0D2);
  static const ok = Color(0xFF9FF0C4);
  static const warn = Color(0xFFFFD88A);
  static const danger = Color(0xFFFFB4A8);
}

const _body = 'VarelaRound';
const _fallback = ['Pretendard'];

/// 글자 빛 번짐(웹의 log 그림자를 단순화)
const glowShadows = [Shadow(color: Color(0x60A0F0FF), blurRadius: 4), Shadow(color: Color(0x463CB4FF), blurRadius: 14)];

ThemeData buildTheme() {
  final base = ThemeData(
    useMaterial3: true,
    brightness: Brightness.dark,
    scaffoldBackgroundColor: R0Colors.bg,
    fontFamily: _body,
    fontFamilyFallback: _fallback,
    colorScheme: const ColorScheme.dark(
      primary: Color(0xFF7FDCF0),
      onPrimary: R0Colors.bg,
      secondary: R0Colors.accent,
      onSecondary: R0Colors.bg,
      surface: R0Colors.bgRaised,
      onSurface: R0Colors.textBright,
      error: R0Colors.danger,
      onError: R0Colors.bg,
    ),
  );
  return base.copyWith(
    textTheme: base.textTheme.apply(
      fontFamily: _body,
      fontFamilyFallback: _fallback,
      bodyColor: R0Colors.textBright,
      displayColor: R0Colors.text,
    ),
    appBarTheme: const AppBarTheme(
      backgroundColor: Color(0xE605080B),
      foregroundColor: R0Colors.text,
      elevation: 0,
      centerTitle: false,
      titleTextStyle: TextStyle(
        fontFamily: _body,
        fontFamilyFallback: _fallback,
        fontSize: 16,
        letterSpacing: 5,
        color: R0Colors.text,
      ),
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: const Color(0xFF070A0E),
      indicatorColor: const Color(0x297FDCF0),
      height: 68,
      labelTextStyle: WidgetStateProperty.resolveWith(
        (states) => TextStyle(
          fontFamily: _body,
          fontFamilyFallback: _fallback,
          fontSize: 12,
          letterSpacing: 1.2,
          color: states.contains(WidgetState.selected) ? R0Colors.textBright : R0Colors.textDim,
        ),
      ),
      iconTheme: WidgetStateProperty.resolveWith(
        (states) =>
            IconThemeData(color: states.contains(WidgetState.selected) ? R0Colors.textBright : R0Colors.textDim),
      ),
    ),
    inputDecorationTheme: const InputDecorationTheme(
      filled: true,
      fillColor: Color(0xB305080B),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.zero,
        borderSide: BorderSide(color: R0Colors.line),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.zero,
        borderSide: BorderSide(color: R0Colors.line),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.zero,
        borderSide: BorderSide(color: R0Colors.text, width: 1.5),
      ),
      labelStyle: TextStyle(fontFamily: _body, fontFamilyFallback: _fallback, color: R0Colors.text, letterSpacing: 1.5),
      hintStyle: TextStyle(fontFamily: _body, fontFamilyFallback: _fallback, color: Color(0x99C6F5FF)),
    ),
    chipTheme: const ChipThemeData(
      shape: RoundedRectangleBorder(side: BorderSide(color: R0Colors.line)),
      backgroundColor: Colors.transparent,
      selectedColor: Color(0x297FDCF0),
      labelStyle: TextStyle(fontFamily: _body, fontFamilyFallback: _fallback, color: R0Colors.textBright),
    ),
    dividerTheme: const DividerThemeData(color: R0Colors.line, space: 1),
    snackBarTheme: const SnackBarThemeData(
      backgroundColor: R0Colors.bgRaised,
      contentTextStyle: TextStyle(color: R0Colors.textBright, fontFamily: _body, fontFamilyFallback: _fallback),
      shape: RoundedRectangleBorder(side: BorderSide(color: R0Colors.lineStrong)),
      behavior: SnackBarBehavior.floating,
    ),
  );
}
