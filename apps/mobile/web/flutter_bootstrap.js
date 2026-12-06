{{flutter_js}}
{{flutter_build_config}}

// 글꼴(Varela Round·Pretendard)은 앱에 들어 있으므로 Google Fonts(gstatic)에서 대체 글꼴을 받지 않는다.
// 오프라인에서도 바깥 요청이 생기지 않게 대체 글꼴 주소를 앱 안의 빈 폴더로 돌린다.
_flutter.loader.load({
  config: { fontFallbackBaseUrl: "fallback-fonts/" },
});
