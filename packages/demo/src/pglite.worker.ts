// PGlite를 Web Worker에서 돌린다(wasm 준비·SQL 실행이 화면 스레드를 막지 않게).
import { PGlite } from "@electric-sql/pglite";
import { worker } from "@electric-sql/pglite/worker";

// PGlite 워커 도우미: 화면 쪽 PGliteWorker의 요청을 받아 이 워커 안의 PGlite로 실행합니다.
void worker({
  async init(options) {
    return new PGlite({ dataDir: options.dataDir });
  },
});
