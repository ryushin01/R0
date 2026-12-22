// [파일 설명] 사서와의 대화 화면: 말풍선 목록(실시간), 사진 보내기, 입력줄
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:image_picker/image_picker.dart';

import '../../app/theme.dart';
import '../../controllers/dm_controller.dart';
import '../../data/models.dart';
import '../format.dart';
import '../widgets/hud.dart';
import '../widgets/refreshable.dart';

/// 사서와의 대화(DM). 사진은 image_picker로 고른다.
class DmPage extends StatefulWidget {
  const DmPage({super.key});

  @override
  State<DmPage> createState() => _DmPageState();
}

class _DmPageState extends State<DmPage> {
  // 입력칸 글자와 스크롤 위치를 다루는 컨트롤러(화면이 사라질 때 dispose로 정리)
  final _text = TextEditingController();
  final _scroll = ScrollController();
  // 머리글의 "새로 고침" 버튼이 목록 쪽 새로 고침을 부르려고 들고 있습니다.
  final _refresh = GlobalKey<RefreshableState>();

  @override
  void dispose() {
    _text.dispose();
    _scroll.dispose();
    super.dispose();
  }

  Future<void> _send(DmController c) async {
    if (_text.text.trim().isEmpty) return;
    if (await c.send(_text.text)) _text.clear();
  }

  Future<void> _photo(DmController c) async {
    // 갤러리에서 사진을 고르고, 올리기 전에 기기에서 1600px·품질 80으로 줄입니다.
    final file = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 1600, imageQuality: 80);
    if (file == null) return;
    await c.send('', image: await file.readAsBytes(), filename: file.name);
  }

  @override
  Widget build(BuildContext context) {
    final c = Get.find<DmController>();
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 12, 8, 0),
          child: Row(
            children: [
              const Expanded(child: LogHeader('Channel · 사서와 대화')),
              RefreshButton(onPressed: () => _refresh.currentState?.refresh()),
            ],
          ),
        ),
        Expanded(
          // 입력칸(여러 줄)의 스크롤이 새로 고침을 일으키지 않게 대화 목록만 감쌉니다.
          child: Refreshable(
            key: _refresh,
            onRefresh: c.load,
            error: () => c.error.value,
            builder: (context, _) => Obx(() {
              // 그린 직후(다음 프레임)에 맨 아래로 스크롤해 새 메시지가 보이게 합니다.
              WidgetsBinding.instance.addPostFrameCallback((_) {
                if (_scroll.hasClients) _scroll.jumpTo(_scroll.position.maxScrollExtent);
              });
              return Semantics(
                // liveRegion: 새 메시지가 붙으면 스크린리더가 읽어 줍니다.
                liveRegion: true,
                label: '대화 내용',
                // ListView.builder: 화면에 보이는 말풍선만 만들어 긴 대화도 가볍습니다.
                child: ListView.builder(
                  controller: _scroll,
                  // 대화가 짧아도 당길 수 있게 합니다(controller를 주면 기본값이 "넘칠 때만 스크롤"이라 직접 지정).
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: const EdgeInsets.all(16),
                  itemCount: c.messages.length,
                  itemBuilder: (context, i) => _Bubble(message: c.messages[i]),
                ),
              );
            }),
          ),
        ),
        Obx(
          () => c.error.value == null
              ? const SizedBox.shrink()
              : Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Text(c.error.value!, style: const TextStyle(color: R0Colors.danger)),
                ),
        ),
        SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 8, 12, 12),
            child: Row(
              children: [
                // tooltip이 아이콘 버튼의 이름(스크린리더)도 됩니다.
                IconButton(tooltip: '사진 보내기', icon: const Icon(Icons.photo_outlined), onPressed: () => _photo(c)),
                Expanded(
                  child: TextField(
                    controller: _text,
                    minLines: 1,
                    maxLines: 4,
                    // 1000자까지(서버 규칙과 같음). counterText: ''로 글자 수 표시는 숨깁니다.
                    maxLength: 1000,
                    decoration: const InputDecoration(labelText: '보낼 메시지', counterText: ''),
                    onSubmitted: (_) => _send(c),
                  ),
                ),
                const SizedBox(width: 8),
                Obx(() => HudButton(label: '보내기', onPressed: c.sending.value ? null : () => _send(c))),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _Bubble extends StatelessWidget {
  const _Bubble({required this.message});

  final ChatMessage message;

  @override
  Widget build(BuildContext context) {
    final mine = message.mine;
    final url = message.imageUrl;
    Widget? image;
    if (url != null) {
      // 데모의 data: 주소면 base64를 풀어 메모리에서, 아니면 네트워크에서 그림을 받습니다.
      image = url.startsWith('data:image')
          ? Image.memory(base64Decode(url.substring(url.indexOf(',') + 1)), width: 200, semanticLabel: '보낸 사진')
          : Image.network(url, width: 200, semanticLabel: '보낸 사진');
    }
    return Align(
      alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 300),
        child: Column(
          crossAxisAlignment: mine ? CrossAxisAlignment.end : CrossAxisAlignment.start,
          children: [
            Container(
              margin: const EdgeInsets.only(top: 12),
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              decoration: BoxDecoration(
                color: mine ? const Color(0x247FDCF0) : R0Colors.panel,
                border: Border.all(color: mine ? const Color(0x737FDCF0) : R0Colors.line),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // ?image: Dart 3.8의 null 인식 요소. image가 null이 아닐 때만 목록에 넣습니다.
                  ?image,
                  if (message.body.isNotEmpty)
                    Text(message.body, style: const TextStyle(color: R0Colors.textBright, height: 1.5)),
                ],
              ),
            ),
            const SizedBox(height: 4),
            Text(
              '${message.senderName} · ${formatTime(message.createdAt)}${mine && message.readAt != null ? ' · 읽음' : ''}',
              style: const TextStyle(fontSize: 12, color: R0Colors.textDim),
            ),
          ],
        ),
      ),
    );
  }
}
