import { ESLint } from "eslint";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const repositoryRoot = resolve(import.meta.dirname, "../../..");
const eslint = new ESLint({ cwd: repositoryRoot, ignore: false });

async function ruleIds(relativePath: string): Promise<string[]> {
  const [result] = await eslint.lintFiles([
    resolve(repositoryRoot, relativePath),
  ]);
  return (result?.messages ?? []).flatMap((message) =>
    message.ruleId === null ? [] : [message.ruleId],
  );
}

describe("architecture ESLint rules", () => {
  it("rejects nondeterministic and browser APIs in engine", async () => {
    const ids = await ruleIds(
      "packages/engine/test/fixtures/restricted-apis.ts",
    );

    expect(ids.filter((id) => id === "no-restricted-globals")).toHaveLength(7);
    expect(ids.filter((id) => id === "no-restricted-properties")).toHaveLength(
      2,
    );
    expect(ids).toContain("no-restricted-imports");
  });

  it("rejects runtime imports from engine in content", async () => {
    const ids = await ruleIds(
      "packages/content/test/fixtures/engine-runtime-import.ts",
    );

    expect(ids).toContain("boundaries/dependencies");
  });

  it("allows content to import engine-types as a type", async () => {
    const ids = await ruleIds(
      "packages/content/test/fixtures/engine-types-type-import.ts",
    );

    expect(ids).not.toContain("boundaries/dependencies");
  });

  it("rejects circular imports", async () => {
    const ids = await ruleIds("packages/engine/test/fixtures/cycle-a.ts");

    expect(ids).toContain("import/no-cycle");
  });
});
