import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

/// 앱 안에서 도서관 검색 웹을 연다(모바일). 웹 빌드는 새 창으로 연다.
class WebViewPage extends StatefulWidget {
  const WebViewPage({super.key, required this.title, required this.url});

  final String title;
  final String url;

  @override
  State<WebViewPage> createState() => _WebViewPageState();
}

class _WebViewPageState extends State<WebViewPage> {
  late final WebViewController _controller = WebViewController()
    ..setJavaScriptMode(JavaScriptMode.unrestricted)
    ..setNavigationDelegate(NavigationDelegate(onWebResourceError: (_) => setState(() => _failed = true)))
    ..loadRequest(Uri.parse(widget.url));
  bool _failed = false;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(widget.title)),
      body: _failed
          ? const Center(
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Text('검색 웹에 닿지 않습니다. 네트워크를 확인해 주세요. 책 정보는 앱에서 계속 볼 수 있습니다.'),
              ),
            )
          : WebViewWidget(controller: _controller),
    );
  }
}
