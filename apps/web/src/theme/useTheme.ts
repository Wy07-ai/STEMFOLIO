import { useLayoutEffect } from "react";
import { useData } from "../state/stores.js";

const THEME_COLOR = { krem: "#efe6d0", putih: "#f1f1ee", gelap: "#141317" };

export function useTheme(): void {
  const settings = useData((s) => s.settings);
  useLayoutEffect(() => {
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    const apply = () => {
      const theme =
        settings.theme === "auto"
          ? media?.matches
            ? "gelap"
            : "krem"
          : settings.theme;
      Object.assign(document.documentElement.dataset, {
        theme,
        paper: settings.paper,
        margin: settings.margin ? "on" : "off",
        spacing: settings.ruleSpacing,
        font: settings.noteFont,
        speed: settings.writeSpeed,
      });
      document.documentElement.style.fontSize = `${settings.textScale}%`;
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", THEME_COLOR[theme]);
    };
    apply();
    media?.addEventListener("change", apply);
    return () => media?.removeEventListener("change", apply);
  }, [settings]);
}
