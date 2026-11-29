import js from "@eslint/js";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

/**
 * Lint policy. Type-aware rules (strictTypeChecked) catch unsafe `any`, floating promises and
 * impossible conditions; the size budgets keep every function small enough to read in one screen.
 * Inline `eslint-disable` comments are switched off, so every exception is listed in this file.
 */

/** Size budgets for application code. Components get more lines per function for their JSX. */
const SIZE_LIMITS = {
  complexity: ["error", 8],
  "max-lines": ["error", { max: 150, skipBlankLines: true, skipComments: true }],
  "max-lines-per-function": ["error", { max: 40, skipBlankLines: true, skipComments: true }],
  "max-params": ["error", 3],
  "max-depth": ["error", 3],
  "max-nested-callbacks": ["error", 3],
};

export default tseslint.config(
  { ignores: ["dist", "coverage", "node_modules"] },
  { linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: "error" } },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { "react-hooks": reactHooks, "jsx-a11y": jsxA11y },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.flatConfigs.strict.rules,
      ...SIZE_LIMITS,
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
      "no-warning-comments": ["error", { terms: ["todo", "fixme", "xxx", "hack"] }],
      "no-nested-ternary": "error",
      "no-else-return": "error",
      "no-param-reassign": "error",
      "prefer-const": "error",
      eqeqeq: "error",
      "no-console": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/explicit-module-boundary-types": "error",
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      "@typescript-eslint/no-confusing-void-expression": ["error", { ignoreArrowShorthand: true }],
    },
  },
  {
    // JSX markup is long but flat; components get 60 lines per function instead of 40.
    files: ["src/client/**/*.tsx"],
    rules: {
      "max-lines-per-function": ["error", { max: 60, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    // Express recognises an error handler by its four parameters, so this one needs all four.
    files: ["src/server/routes/error-handler.ts"],
    rules: { "max-params": ["error", 4] },
  },
  {
    // The logger is the only module allowed to write to the console.
    files: ["src/server/logger.ts"],
    rules: { "no-console": "off" },
  },
  {
    files: ["tests/**/*.{ts,tsx}"],
    rules: {
      "max-lines": "off",
      "max-lines-per-function": "off",
      "max-nested-callbacks": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
      "@typescript-eslint/require-await": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-call": "off",
      "@typescript-eslint/explicit-module-boundary-types": "off",
      "@typescript-eslint/unbound-method": "off",
      // Tests read mocked calls and fixtures whose types the test itself knows.
      "@typescript-eslint/consistent-type-assertions": "off",
      "no-warning-comments": "off",
      complexity: "off",
      "max-params": "off",
    },
  },
  { files: ["**/*.{js,mjs}"], ...tseslint.configs.disableTypeChecked },
);
