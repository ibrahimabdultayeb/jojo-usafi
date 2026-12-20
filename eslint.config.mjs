import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({ baseDirectory: __dirname });

const eslintConfig = [
  {
    // Exclude build output, local scratch work, installed skills and generated types.
    ignores: [".next/**", "node_modules/**", "preview/**", "tmp/**", ".claude/**", "next-env.d.ts"],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    // The archived QA runners are CommonJS files and load dependencies with require().
    files: ["docs/qa/**/*.cjs"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  {
    // Standalone Vite QA fixtures do not mount a Next router.
    files: ["docs/qa/**/fixture.tsx"],
    rules: { "@next/next/no-html-link-for-pages": "off" },
  },
];

export default eslintConfig;
