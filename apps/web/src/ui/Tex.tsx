import { useEffect, useState } from "react";

type Katex = typeof import("katex").default;
let loading: Promise<Katex> | null = null;

function loadKatex(): Promise<Katex> {
  loading ??= Promise.all([
    import("katex"),
    import("katex/dist/katex.min.css"),
  ]).then(([module]) => module.default);
  return loading;
}

/** KaTeX dimuat malas; sebelum siap, sumber LaTeX tampil sebagai teks. */
export function Tex({ source }: { source: string }) {
  const [html, setHtml] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void loadKatex().then((katex) => {
      if (alive)
        setHtml(
          katex.renderToString(source, {
            throwOnError: false,
            displayMode: true,
          }),
        );
    });
    return () => {
      alive = false;
    };
  }, [source]);
  return html === null ? (
    <code className="math-block">{source}</code>
  ) : (
    <div
      className="math-block"
      tabIndex={0}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
