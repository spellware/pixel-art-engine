import spellware from "@spellware/eslint-config";
import globals from "globals";

export default [
  { ignores: ["prod/**", "coverage/**", "*.config.ts", "*.config.js"] },
  ...spellware,
  {
    files: ["src/**/*.ts"],
    languageOptions: {
      globals: globals.browser,
    },
  },
];
