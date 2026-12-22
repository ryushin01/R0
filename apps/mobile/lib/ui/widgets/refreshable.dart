// [파일 설명] 당겨서 새로 고침 공통 위젯: 당김(RefreshIndicator)과 같은 일을 하는 "새로 고침" 버튼, 스크린리더 알림
import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart';

/// 당겨서 새로 고침. 맨 위에서 아래로 당기거나 [refresh](버튼 대안)를 부르면 [onRefresh]로 다시 불러온다.
class Refreshable extends StatefulWidget {
  const Refreshable({super.key, required this.onRefresh, required this.builder, this.error});

  /// 화면의 데이터를 다시 불러오는 함수
  final Future<void> Function() onRefresh;

  /// 다시 불러온 뒤의 오류 문구(없으면 null). 있으면 "새로 고쳤습니다" 대신 이 문구를 알린다.
  final String? Function()? error;

  /// 안쪽 스크롤 화면을 만든다. refresh는 당김과 같은 일을 하므로 버튼에 연결한다.
  final Widget Function(BuildContext context, VoidCallback refresh) builder;

  @override
  State<Refreshable> createState() => RefreshableState();
}

class RefreshableState extends State<Refreshable> {
  // 버튼으로 불러도 당겼을 때와 같은 진행 표시가 나오게 RefreshIndicator를 직접 엽니다.
  final _indicator = GlobalKey<RefreshIndicatorState>();

  /// 버튼 대안: 진행 표시를 보이며 새로 고칩니다(당김 제스처를 쓸 수 없는 키보드·스크린리더용).
  void refresh() => _indicator.currentState?.show();

  void _announce(String message) {
    // 화면에 보이는 진행 표시는 스크린리더가 읽지 못하므로 시작·끝을 말로 알립니다(웹의 role="status").
    SemanticsService.sendAnnouncement(View.of(context), message, Directionality.of(context));
  }

  Future<void> _run() async {
    _announce('새로 고치는 중');
    await widget.onRefresh();
    // 기다리는 동안 화면을 떠났으면 알리지 않습니다.
    if (!mounted) return;
    _announce(widget.error?.call() ?? '새로 고쳤습니다');
  }

  @override
  Widget build(BuildContext context) {
    return RefreshIndicator(key: _indicator, onRefresh: _run, child: widget.builder(context, refresh));
  }
}

/// "새로 고침" 아이콘 버튼(당김 제스처의 버튼 대안). 조작 크기는 IconButton 기본 48px이다.
class RefreshButton extends StatelessWidget {
  const RefreshButton({super.key, required this.onPressed});

  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    // tooltip이 버튼의 이름(스크린리더)도 됩니다.
    return IconButton(tooltip: '새로 고침', icon: const Icon(Icons.refresh), onPressed: onPressed);
  }
}
