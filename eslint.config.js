import spellware from "@spellware/eslint-config";
import globals from "globals";

const browserAndNodeGlobals = {
  ...globals.browser,
  ...globals.node,
};

const sharedE2eConfig = spellware.find((config) => {
  return Array.isArray(config.files)
    && config.files.includes("e2e/**/*.spec.ts");
});

const sharedPlugins = { ...sharedE2eConfig?.plugins };
delete sharedPlugins.playwright;

const sharedRules = {
  ...Object.fromEntries(
    Object.entries(sharedE2eConfig?.rules ?? {}).filter(([name]) => {
      return !name.startsWith("playwright/");
    }),
  ),
  // TypeScript and the DOM lib already resolve browser globals in the playground.
  "no-undef": "off",
  // Standard DOM naming such as className starts with the class keyword.
  "unicorn/no-keyword-prefix": "off",
};

const playgroundConfig = sharedE2eConfig === undefined
  ? []
  : [
    {
      files: ["playground/**/*.ts", "docs/**/*.ts"],
      languageOptions: {
        ...sharedE2eConfig.languageOptions,
        globals: browserAndNodeGlobals,
        parserOptions: { ...sharedE2eConfig.languageOptions.parserOptions },
      },
      plugins: sharedPlugins,
      rules: sharedRules,
    },
  ];

export default [
  { ignores: ["prod/**", "coverage/**", "*.config.ts", "*.config.js"] },
  ...spellware,
  ...playgroundConfig,
  {
    files: ["src/**/*.ts"],
    languageOptions: {
      globals: globals.browser,
    },
  },
];
