/// 한국 시각 날짜 표시(intl 없이)
DateTime _kst(DateTime d) => d.toUtc().add(const Duration(hours: 9));

String formatDate(DateTime d) {
  final k = _kst(d);
  return '${k.year}년 ${k.month}월 ${k.day}일';
}

String formatTime(DateTime d) {
  final k = _kst(d);
  final h = k.hour;
  final m = k.minute.toString().padLeft(2, '0');
  return '${k.month}/${k.day} ${h < 12 ? '오전' : '오후'} ${h % 12 == 0 ? 12 : h % 12}:$m';
}

/// 반납 예정일까지: D-3, D-DAY, 3일 연체
String dueLabel(DateTime due, [DateTime? now]) {
  int day(DateTime d) => _kst(d).difference(DateTime.utc(1970)).inDays;
  final diff = day(due) - day(now ?? DateTime.now());
  if (diff > 0) return 'D-$diff';
  if (diff == 0) return 'D-DAY';
  return '${-diff}일 연체';
}
