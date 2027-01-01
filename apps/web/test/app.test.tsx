// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.js";

afterEach(cleanup);

describe("alur utama", () => {
  it("menavigasi Jenjang → Kelas → Mapel → Skenario lalu menghitung", async () => {
    window.scrollTo = vi.fn(() =>
      Promise.resolve(),
    ) as unknown as typeof window.scrollTo;
    HTMLElement.prototype.scrollIntoView = vi.fn();
    render(<App />);
    fireEvent.click(screen.getByRole("link", { name: /^SD/ }));
    fireEvent.click(await screen.findByRole("link", { name: "Kelas 5" }));
    fireEvent.click(await screen.findByRole("link", { name: "Matematika" }));
    fireEvent.click(
      await screen.findByRole("link", { name: /Volume bak mandi/ }),
    );
    fireEvent.click(await screen.findByRole("button", { name: "Hitung" }));
    expect(
      await screen.findByText("Jadi, air di dalam bak adalah 180 liter."),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Simpan catatan" }));
    expect(localStorage.getItem("mipafolio:v1:notes")).toContain("volume-bak");
  });
});
