// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { createKeyHandler, register } from "../src/shortcuts/manager.js";

let clean = () => {};
afterEach(() => clean());

function setup(enabled = true) {
  let time = 0;
  const run = vi.fn();
  const go = vi.fn();
  clean = register(
    { id: "t.k", group: "Global", keys: ["k"], description: "", run },
    { id: "t.gh", group: "Global", keys: ["g", "h"], description: "", run: go },
  );
  const handler = createKeyHandler({ enabled: () => enabled, now: () => time });
  const press = (
    key: string,
    target: Element = document.body,
    init: KeyboardEventInit = {},
  ) => {
    const event = new KeyboardEvent("keydown", {
      key,
      cancelable: true,
      ...init,
    });
    Object.defineProperty(event, "target", { value: target });
    handler(event);
    return event;
  };
  return { run, go, press, wait: (ms: number) => (time += ms) };
}

describe("shortcut manager", () => {
  it("tidak aktif saat mengetik, dengan Ctrl, atau bila dimatikan", () => {
    const { press, run } = setup();
    press("k", document.createElement("input"));
    press("k", document.body, { ctrlKey: true });
    expect(run).not.toHaveBeenCalled();
    expect(press("k").defaultPrevented).toBe(true);
    clean();
    const off = setup(false);
    off.press("k");
    expect(off.run).not.toHaveBeenCalled();
  });

  it("urutan dua tombol berlaku dalam 800 ms saja", () => {
    const { press, wait, go } = setup();
    press("g");
    wait(900);
    press("h");
    expect(go).not.toHaveBeenCalled();
    press("g");
    wait(100);
    press("h");
    expect(go).toHaveBeenCalledTimes(1);
  });
});
