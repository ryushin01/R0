// PGlite를 Web Worker에서 돌린다(wasm 준비·SQL 실행이 화면 스레드를 막지 않게).
import { PGlite } from "@electric-sql/pglite";
import { worker } from "@electric-sql/pglite/worker";

void worker({
  async init(options) {
    return new PGlite({ dataDir: options.dataDir });
  },
});
