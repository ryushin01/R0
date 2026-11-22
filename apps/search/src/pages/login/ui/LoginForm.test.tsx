import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renderWithBackend } from "@/shared/lib/test-utils.tsx";

import { LoginForm } from "./LoginForm.tsx";

const session = {
  token: "t",
  expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
  user: { id: "patron-01", name: "이하늘", role: "patron", cardNo: "20260001" },
};

describe("이용자 로그인", () => {
  it("빈 칸으로 보내면 칸마다 오류를 잇고 첫 칸으로 초점을 옮긴다", async () => {
    renderWithBackend(<LoginForm showDemo={false} onDone={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "로그인" }));
    const card = screen.getByRole("textbox", { name: "이용증 번호" });
    expect(card).toHaveAttribute("aria-invalid", "true");
    expect(card).toHaveAccessibleDescription(/숫자 8자리/);
    expect(card).toHaveFocus();
  });

  it("서버가 거절하면 그 문구를 알린다", async () => {
    renderWithBackend(<LoginForm showDemo={false} onDone={vi.fn()} />, {
      "POST /api/auth/patron": () => [
        401,
        { error: { code: "unauthorized", message: "이용증 번호나 비밀번호가 맞지 않습니다." } },
      ],
    });
    await userEvent.type(screen.getByRole("textbox", { name: "이용증 번호" }), "20260001");
    await userEvent.type(screen.getByLabelText("비밀번호"), "9999");
    await userEvent.click(screen.getByRole("button", { name: "로그인" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("맞지 않습니다");
  });

  it("데모에서는 '이용자로 둘러보기'로 바로 들어간다", async () => {
    const onDone = vi.fn();
    const { sessions } = renderWithBackend(<LoginForm showDemo onDone={onDone} />, {
      "POST /api/auth/demo": () => [200, session],
    });
    await userEvent.click(screen.getByRole("button", { name: "이용자로 둘러보기" }));
    await vi.waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(sessions.get()?.user.name).toBe("이하늘");
  });
});
