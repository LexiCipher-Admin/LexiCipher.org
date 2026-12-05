import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // eslint-config-next 16 adds the React Compiler rule set as errors. This app
    // does not use the React Compiler, and these four rules flag eight existing
    // places in the reading-test state logic (app/test, app/lexiview,
    // lib/hooks/useReadingSettings). Reported as warnings until that code is
    // reworked in its own change.
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/preserve-manual-memoization": "warn",
    },
  },
  globalIgnores([
    "node_modules/**",
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "ios/**",
    "public/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
