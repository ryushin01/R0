import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it } from "vitest";

import { ButtonLink } from "./ButtonLink.tsx";

describe("버튼 모양 링크", () => {
  it("링크 하나만 있고(안에 버튼이 없음) 누르면 화면을 옮긴다", async () => {
    render(
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<ButtonLink to="/acquisitions">도서 들이기</ButtonLink>} />
          <Route path="/acquisitions" element={<p>들이기 화면</p>} />
        </Routes>
      </MemoryRouter>,
    );
    const link = screen.getByRole("link", { name: "도서 들이기" });
    expect(link).toHaveAttribute("href", "/acquisitions");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    await userEvent.click(link);
    expect(screen.getByText("들이기 화면")).toBeInTheDocument();
  });
});
