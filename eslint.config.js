import tsParser from "@typescript-eslint/parser";
import boundaries from "eslint-plugin-boundaries";
import importPlugin from "eslint-plugin-import";

const packageElements = [
  { type: "engine-types", pattern: "packages/engine-types/**" },
  { type: "engine", pattern: "packages/engine/**" },
  { type: "content", pattern: "packages/content/**" },
  { type: "content-tools", pattern: "packages/content-tools/**" },
  { type: "web", pattern: "apps/web/**" },
];

const selfDependencyPolicies = [
  "engine-types",
  "engine",
  "content",
  "content-tools",
  "web",
].map((type) => ({
  from: { element: { type } },
  allow: { to: { element: { type } } },
}));

const boundaryPolicies = [
  ...selfDependencyPolicies,
  {
    from: { element: { type: "engine" } },
    allow: { to: { element: { type: "engine-types" } } },
  },
  {
    from: { element: { type: "content" } },
    allow: {
      to: { element: { type: "engine-types" } },
      dependency: { kind: "type" },
    },
  },
  {
    from: { element: { type: "content-tools" } },
    allow: {
      to: { element: { types: ["engine-types", "engine", "content"] } },
    },
  },
  {
    from: { element: { type: "web" } },
    allow: { to: { element: { types: ["engine", "content"] } } },
  },
  {
    from: { element: { type: "web" } },
    allow: {
      to: { element: { type: "engine-types" } },
      dependency: { kind: "type" },
    },
  },
];

const deterministicRestrictions = [
  { name: "window", message: "Engine code must not access browser globals." },
  { name: "document", message: "Engine code must not access browser globals." },
  {
    name: "localStorage",
    message: "Engine code must not access browser storage.",
  },
  { name: "Date", message: "Engine code must remain deterministic." },
  { name: "Intl", message: "Engine code must remain deterministic." },
  { name: "eval", message: "Dynamic evaluation is forbidden." },
  { name: "Function", message: "Dynamic evaluation is forbidden." },
];

export default [
  {
    ignores: [
      "**/dist/**",
      "**/dist-preview/**",
      "**/node_modules/**",
      "**/coverage/**",
      "**/test/fixtures/**",
    ],
  },
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "module",
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: { boundaries, import: importPlugin },
    settings: {
      "boundaries/elements": packageElements,
      "import/resolver": {
        typescript: { project: "./tsconfig.eslint.json" },
        node: true,
      },
      "import/parsers": { "@typescript-eslint/parser": [".ts", ".tsx"] },
    },
    rules: {
      "no-debugger": "error",
      "no-duplicate-imports": "error",
      "no-unreachable": "error",
      "import/no-cycle": "error",
      "boundaries/dependencies": [
        "error",
        { default: "disallow", policies: boundaryPolicies },
      ],
    },
  },
  {
    files: ["packages/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "react",
              message: "React is only allowed in apps/web.",
            },
            {
              name: "react-dom",
              message: "React is only allowed in apps/web.",
            },
          ],
          patterns: [
            {
              group: ["react/*", "react-dom/*"],
              message: "React is only allowed in apps/web.",
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      "packages/engine/**/*.{ts,tsx}",
      "packages/engine-types/**/*.{ts,tsx}",
    ],
    rules: {
      "no-restricted-globals": ["error", ...deterministicRestrictions],
      "no-restricted-properties": [
        "error",
        {
          object: "Math",
          property: "random",
          message: "Engine code must remain deterministic.",
        },
        {
          property: "toLocaleString",
          message: "Engine formatting must not depend on the host locale.",
        },
      ],
    },
  },
  {
    files: ["**/*.{js,mjs}"],
    languageOptions: { ecmaVersion: "latest", sourceType: "module" },
    plugins: { import: importPlugin },
    rules: {
      "no-debugger": "error",
      "no-duplicate-imports": "error",
      "no-unreachable": "error",
      "import/no-cycle": "error",
    },
  },
];
