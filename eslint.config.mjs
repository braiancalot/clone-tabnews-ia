import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import prettier from "eslint-config-prettier/flat";
import vitest from "@vitest/eslint-plugin";

const noMocks = "Os testes acessam o servidor e o banco de verdade, sem mocks.";

const eslintConfig = defineConfig([
  {
    files: ["**/*.{js,jsx,mjs,cjs}"],
    plugins: { js },
    extends: ["js/recommended"],
  },
  ...nextVitals,
  {
    files: ["tests/**"],
    extends: [vitest.configs.recommended],
    rules: {
      "vitest/no-restricted-vi-methods": [
        "error",
        {
          mock: noMocks,
          doMock: noMocks,
          importMock: noMocks,
          mockObject: noMocks,
          fn: noMocks,
          spyOn: noMocks,
          stubGlobal: noMocks,
        },
      ],
    },
  },
  prettier,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
