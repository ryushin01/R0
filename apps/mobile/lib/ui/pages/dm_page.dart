import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:image_picker/image_picker.dart';

import '../../app/theme.dart';
import '../../controllers/dm_controller.dart';
import '../../data/models.dart';
import '../format.dart';
import '../widgets/hud.dart';

/// 사서와의 대화(DM). 사진은 image_picker로 고른다.
class DmPage extends StatefulWidget {
  const DmPage({super.key});

  @override
  State<DmPage> createState() => _DmPageState();
}

class _DmPageState extends State<DmPage> {
  final _text = TextEditingController();
  final _scroll = ScrollController();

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
    final file = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 1600, imageQuality: 80);
    if (file == null) return;
    await c.send('', image: await file.readAsBytes(), filename: file.name);
  }

  @override
  Widget build(BuildContext context) {
    final c = Get.find<DmController>();
    return Column(
      children: [
        const Padding(padding: EdgeInsets.fromLTRB(20, 20, 20, 8), child: LogHeader('Channel · 사서와 대화')),
        Expanded(
          child: Obx(() {
            WidgetsBinding.instance.addPostFrameCallback((_) {
              if (_scroll.hasClients) _scroll.jumpTo(_scroll.position.maxScrollExtent);
            });
            return Semantics(
              liveRegion: true,
              label: '대화 내용',
              child: ListView.builder(
                controller: _scroll,
                padding: const EdgeInsets.all(16),
                itemCount: c.messages.length,
                itemBuilder: (context, i) => _Bubble(message: c.messages[i]),
              ),
            );
          }),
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
                IconButton(tooltip: '사진 보내기', icon: const Icon(Icons.photo_outlined), onPressed: () => _photo(c)),
                Expanded(
                  child: TextField(
                    controller: _text,
                    minLines: 1,
                    maxLines: 4,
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
