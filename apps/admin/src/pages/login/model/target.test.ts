import { describe, expect, it } from "vitest";

import { loginTarget } from "./target.ts";

describe("로그인한 뒤 돌아갈 화면", () => {
  it("보호된 화면에서 넘어왔으면 그 화면으로 돌아간다", () => {
    expect(loginTarget({ from: "/loans?status=overdue" })).toBe("/loans?status=overdue");
  });

  it("값이 없거나 바깥 주소·로그인 화면이면 대시보드로 간다", () => {
    expect(loginTarget(null)).toBe("/");
    expect(loginTarget({ from: 3 })).toBe("/");
    expect(loginTarget({ from: "//evil.example" })).toBe("/");
    expect(loginTarget({ from: "https://evil.example/" })).toBe("/");
    expect(loginTarget({ from: "/login" })).toBe("/");
  });
});
