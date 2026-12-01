import js from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";

/**
 * Deliberately narrow.
 *
 * This repo had no linting at all, so turning on a full recommended set would
 * produce hundreds of findings in code that already works and bury the ones
 * that matter. The rules enabled here are the ones that catch bugs rather than
 * style: style is Prettier's job, and formatting is not enforced in CI.
 *
 * Widen it over time; the point for now is that CI can fail on a real mistake.
 */
export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/.vite/**",
      "apps/web/attached_assets/**",
      // Pre-restructure leftovers that nothing imports.
      "apps/web/App.tsx",
      "apps/web/components/**",
      "apps/web/contexts/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
    },
    rules: {
      // Style and unused-code noise: off, so a real finding is visible.
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-empty-object-type": "off",
      "no-empty": "off",

      // The Express global augmentation in auth.ts is the documented way to
      // type req.user; there is no module-syntax equivalent.
      "@typescript-eslint/no-namespace": "off",

      // Genuine mistakes.
      "no-const-assign": "error",
      "no-dupe-keys": "error",
      "no-duplicate-case": "error",
      "no-unreachable": "error",
      "no-fallthrough": "error",
      "no-self-compare": "error",
      "no-unsafe-negation": "error",
      "require-atomic-updates": "error",
      "@typescript-eslint/no-misused-new": "error",
      "@typescript-eslint/no-unnecessary-type-constraint": "error",

      // Security-relevant.
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      "no-script-url": "error",
    },
  },
  {
    // Registered so the inline disable comments in the React code resolve to a
    // known rule. Enabling exhaustive-deps on an existing app would be a
    // separate cleanup; this is about making the lint gate meaningful, not
    // about rewriting hooks today.
    files: ["apps/web/**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: { "react-hooks/exhaustive-deps": "off", "react-hooks/rules-of-hooks": "error" },
  },
  {
    // Build configs legitimately use require() for plugin resolution.
    files: ["**/*.config.{ts,js}"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  {
    // Test files legitimately poke at internals.
    files: ["**/*.test.ts"],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
);
