import js from '@eslint/js';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import prettierConfig from 'eslint-config-prettier/flat';
import globals from 'globals';
import boundaries from 'eslint-plugin-boundaries';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
// The es-tooling fork, until the official eslint-plugin-jsx-a11y supports
// ESLint 10 (#200).
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
import tseslint from 'typescript-eslint';

const parentImportsPattern = {
  group: ['..', '../**'],
  message:
    "Import files outside this folder with the '@/' alias instead of '../'.",
};

const uiAndDataPackages =
  /^(?:@tanstack\/|(?:react|react-dom|i18next|react-i18next)(?:\/|$))/;
const uiAndDataPackagesPattern = { regex: uiAndDataPackages.source };
const srcDirectory = fileURLToPath(new URL('./src', import.meta.url));

const sourceImports = {
  meta: {
    schema: [{ type: 'string' }],
  },
  create(context) {
    const directory = dirname(context.filename);
    const [restrictedPackagesMessage] = context.options;

    function checkImport(node) {
      const { source } = node;
      const specifier =
        source?.type === 'Literal'
          ? source.value
          : source?.type === 'TemplateLiteral'
            ? source.quasis[0].value.cooked
            : null;
      if (typeof specifier !== 'string') return;

      if (specifier.startsWith('@/')) {
        const path = relative(
          directory,
          resolve(srcDirectory, specifier.slice(2)),
        );
        if (path !== '..' && !path.startsWith(`..${sep}`)) {
          context.report({
            node: source,
            message:
              "Import siblings and children with './' instead of the '@/' alias.",
          });
        }
      }

      if (node.type !== 'ImportExpression') return;
      if (specifier === '..' || specifier.startsWith('../')) {
        context.report({ node: source, message: parentImportsPattern.message });
      }
      if (restrictedPackagesMessage && uiAndDataPackages.test(specifier)) {
        context.report({ node: source, message: restrictedPackagesMessage });
      }
    }

    return {
      ImportDeclaration: checkImport,
      ExportNamedDeclaration: checkImport,
      ExportAllDeclaration: checkImport,
      ImportExpression: checkImport,
    };
  },
};

const apiPackagesMessage =
  'api talks to the backend: no React, TanStack or i18next. Hooks wrap it.';
const domainPackagesMessage =
  'domain folders are pure: no React, TanStack or i18next.';
const domainFetchMessage =
  'domain folders do not fetch; the data-access folders do.';

// A layer of the same module as the importing file. Other modules match no
// policy, so they stay disallowed.
const ownModule = (...types) =>
  types.map((type) => ({
    to: {
      element: {
        type,
        captured: { module: '{{from.captured.module}}' },
      },
    },
  }));

const layers = (...types) => ({ to: { element: { types } } });

// One file of a layer, for the few layers that are open only in part.
const fileOf = (type, path) => ({ to: { element: { type }, file: { path } } });

const layerPolicy = (type, ...allow) => ({
  from: { element: { type } },
  allow,
});

const languagesFile = fileOf('locales', 'src/locales/languages.ts');
const sentryFile = fileOf('lib', 'src/lib/sentry.ts');

const boundaryPolicies = [
  layerPolicy('routes', layers('app', 'module-features', 'module-domain')),
  layerPolicy(
    'app',
    layers(
      'module-features',
      'shared-ui',
      'shared-data-access',
      'shared-domain',
      'ui',
      'lib',
      'config',
    ),
    languagesFile,
  ),
  layerPolicy(
    'module-features',
    // The plugin doesn't treat files at different depths of a feature folder
    // as one element, so a feature's access to itself is spelled out.
    {
      to: {
        element: {
          type: 'module-features',
          captured: {
            module: '{{from.captured.module}}',
            feature: '{{from.captured.feature}}',
          },
        },
      },
    },
    ...ownModule('module-ui', 'module-data-access', 'module-domain'),
    layers('shared-ui', 'shared-data-access', 'shared-domain', 'ui', 'config'),
    sentryFile,
    languagesFile,
  ),
  layerPolicy(
    'module-ui',
    ...ownModule('module-domain'),
    layers('shared-ui', 'shared-domain', 'ui', 'config'),
    languagesFile,
  ),
  layerPolicy(
    'module-data-access',
    ...ownModule('module-api', 'module-domain'),
    layers('shared-data-access', 'shared-domain', 'config'),
    sentryFile,
  ),
  layerPolicy(
    'module-api',
    ...ownModule('module-domain'),
    layers('shared-api', 'shared-domain', 'db', 'config'),
  ),
  layerPolicy('module-domain', layers('shared-domain')),
  layerPolicy(
    'shared-ui',
    layers('shared-domain', 'ui', 'config'),
    languagesFile,
  ),
  layerPolicy(
    'shared-data-access',
    layers('shared-api', 'shared-domain', 'config'),
    sentryFile,
  ),
  layerPolicy('shared-api', layers('shared-domain', 'db', 'config')),
  layerPolicy('lib', layers('config', 'locales')),
  {
    allow: {
      to: { module: { origin: ['external', 'core'] } },
    },
  },
  {
    disallow: {
      to: {
        module: {
          origin: ['external', 'core'],
          source: '@supabase/supabase-js',
        },
      },
    },
    message: 'Import Supabase only inside src/db and the api folders.',
  },
  ...['db', 'module-api', 'shared-api'].map((type) => ({
    from: { element: { type } },
    allow: {
      to: {
        module: {
          origin: ['external', 'core'],
          source: '@supabase/supabase-js',
        },
      },
    },
  })),
];

const dependencyRule = (policies) => [
  'error',
  {
    default: 'disallow',
    // also check module dependencies (external packages), not just
    // local elements, so the Supabase policy can be expressed here instead of
    // in the separate (now deprecated) 'external' rule
    checkAllOrigins: true,
    message: '{{from.type}} is not allowed to import {{to.type}}',
    policies,
  },
];

const darkModifier = String.raw`/(^|\s|:)dark:\S/`;
const noDarkClasses = {
  selector: [
    `Literal[value=${darkModifier}]`,
    `TemplateElement[value.cooked=${darkModifier}]`,
    String.raw`TemplateElement[tail=false][value.cooked=/(^|\s|:)dark:$/]`,
  ].join(', '),
  message: 'Dark mode is not supported. Remove the dark: class modifier.',
};

const textAttribute =
  'JSXAttribute[name.name=/^(alt|aria-description|aria-label|aria-placeholder|aria-roledescription|aria-valuetext|description|label|message|placeholder|text|title)$/]';

// Match letters and numbers so punctuation-only separators need no key.
const copy = String.raw`/[\p{L}\p{N}]/u`;
const literalCopy = `:matches(Literal[value=${copy}], TemplateLiteral:has(TemplateElement[value.cooked=${copy}]))`;
const jsxTextExpression = `:matches(JSXElement, JSXFragment, ${textAttribute}) > JSXExpressionContainer`;
const noUntranslatedJsx = {
  selector: [
    `JSXText[value=${copy}]`,
    `${textAttribute} > Literal[value=${copy}]`,
    `${jsxTextExpression} > ${literalCopy}`,
    `${jsxTextExpression} > ConditionalExpression > ${literalCopy}:matches(.consequent, .alternate)`,
    `${jsxTextExpression} > LogicalExpression > ${literalCopy}.right`,
    `${jsxTextExpression} > LogicalExpression:not([operator="&&"]) > ${literalCopy}.left`,
  ].join(', '),
  message: 'Use a translation key with t(...) for user-facing text.',
};

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/dist-e2e/**',
      '**/coverage/**',
      '**/node_modules/**',
      '**/.playwright-browsers/**',
      'supabase/.temp/**',
      'supabase/.branches/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    languageOptions: {
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
    },
  },
  {
    // Accessibility rules for JSX. Rendered pages are also checked with axe
    // in every E2E test (docs/standards/testing-standard.md).
    files: ['src/**/*.tsx'],
    ...jsxA11y.configs.recommended,
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: { 'no-restricted-syntax': ['error', noDarkClasses] },
  },
  {
    files: ['src/**/*.tsx'],
    ignores: ['src/**/*.test.tsx'],
    rules: {
      'no-restricted-syntax': ['error', noDarkClasses, noUntranslatedJsx],
    },
  },
  {
    // route files export `Route` next to a local page component by design
    files: ['src/routes/**/*.{ts,tsx}'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      // Required: the default resolver only understands .js/.json, so without
      // the TypeScript one extensionless imports ('./languages') go
      // unresolved and every boundaries rule silently stops checking them.
      'import/resolver': {
        typescript: true,
      },
      'boundaries/include': ['src/**/*'],
      // 'partialMatch: false' matches both flat files (src/ui/select.tsx) and
      // nested ones (src/locales/en.ts) — the plugin's default matching only
      // matches files nested one level under a matched subfolder, so it
      // silently fails to classify flat top-level files. Assets have no element:
      // an unclassified import is not checked, so every layer can use them.
      'boundaries/elements': [
        { type: 'routes', pattern: 'src/routes/**', partialMatch: false },
        { type: 'app', pattern: 'src/app/**', partialMatch: false },
        {
          type: 'module-features',
          pattern: 'src/modules/*/features/*/**',
          partialMatch: false,
          capture: ['module', 'feature'],
        },
        // Before data-access, because a file takes the first element it matches.
        {
          type: 'module-api',
          pattern: 'src/modules/*/data-access/api/**',
          partialMatch: false,
          capture: ['module'],
        },
        {
          type: 'shared-api',
          pattern: 'src/shared/data-access/api/**',
          partialMatch: false,
        },
        ...['ui', 'data-access', 'domain'].flatMap((layer) => [
          {
            type: `module-${layer}`,
            pattern: `src/modules/*/${layer}/**`,
            partialMatch: false,
            capture: ['module'],
          },
          {
            type: `shared-${layer}`,
            pattern: `src/shared/${layer}/**`,
            partialMatch: false,
          },
        ]),
        { type: 'ui', pattern: 'src/ui/**', partialMatch: false },
        { type: 'db', pattern: 'src/db/**', partialMatch: false },
        { type: 'lib', pattern: 'src/lib/**', partialMatch: false },
        { type: 'locales', pattern: 'src/locales/**', partialMatch: false },
        { type: 'config', pattern: 'src/config/**', partialMatch: false },
        // No policy allows it: only src/main.tsx, which is outside every
        // element, imports the global stylesheet.
        { type: 'styles', pattern: 'src/styles/**', partialMatch: false },
      ],
    },
    rules: {
      'boundaries/dependencies': dependencyRule(boundaryPolicies),
      'boundaries/no-unknown-files': 'error',
    },
  },
  {
    // Entry files and generated code sit directly under src/, outside every layer.
    files: [
      'src/main.tsx',
      'src/router.tsx',
      'src/routeTree.gen.ts',
      'src/vite-env.d.ts',
    ],
    rules: { 'boundaries/no-unknown-files': 'off' },
  },
  {
    // Component tests render with the configured i18n instance. Components
    // themselves use useTranslation, which re-renders on a language change.
    files: ['src/**/*.test.{ts,tsx}'],
    rules: {
      'boundaries/dependencies': dependencyRule([
        ...boundaryPolicies,
        ...['module-features', 'module-ui', 'shared-ui'].map((type) =>
          layerPolicy(type, fileOf('lib', 'src/lib/i18n.ts')),
        ),
      ]),
    },
  },
  {
    // docs/standards/project-structure-standard.md: import siblings and children with
    // './', everything else under src/ with '@/'. Use Sentry.logger, not
    // console (docs/standards/observability-standard.md).
    files: ['src/**/*.{ts,tsx}'],
    plugins: { project: { rules: { 'source-imports': sourceImports } } },
    rules: {
      'no-console': 'error',
      'project/source-imports': 'error',
      'no-restricted-imports': [
        'error',
        {
          patterns: [parentImportsPattern],
        },
      ],
    },
  },
  {
    // docs/standards/project-structure-standard.md: the api folders talk to the
    // backend and know nothing about React or query caching, which hooks own.
    // This replaces the src-wide no-restricted-imports above for these files,
    // so it repeats the '../' pattern.
    files: [
      'src/shared/data-access/api/**/*.{ts,tsx}',
      'src/modules/*/data-access/api/**/*.{ts,tsx}',
    ],
    rules: {
      'project/source-imports': ['error', apiPackagesMessage],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            parentImportsPattern,
            {
              ...uiAndDataPackagesPattern,
              message: apiPackagesMessage,
            },
          ],
        },
      ],
    },
  },
  {
    // docs/standards/project-structure-standard.md: domain folders are pure,
    // so no UI, data-fetching or localization libraries, and no fetch.
    // This replaces the src-wide no-restricted-imports above for these files,
    // so it repeats the '../' pattern.
    files: [
      'src/shared/domain/**/*.{ts,tsx}',
      'src/modules/*/domain/**/*.{ts,tsx}',
    ],
    rules: {
      'project/source-imports': ['error', domainPackagesMessage],
      'no-restricted-properties': [
        'error',
        { property: 'fetch', message: domainFetchMessage },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: domainFetchMessage },
      ],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            parentImportsPattern,
            {
              ...uiAndDataPackagesPattern,
              message: domainPackagesMessage,
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.test.{ts,tsx}', 'tests/e2e/**/*.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        ...['it', 'describe', 'test'].map((object) => ({
          object,
          property: 'skip',
          message: 'Do not commit skipped tests.',
        })),
      ],
    },
  },
  {
    // Pixel baselines are OS- and renderer-specific, so e2e tests must not
    // use them (ADR 0009).
    files: ['tests/e2e/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'MemberExpression[object.object.name="test"][object.property.name="describe"]:matches([property.name="skip"], [property.value="skip"])',
          message: 'Do not commit skipped tests.',
        },
        {
          selector:
            'CallExpression[callee.property.name=/^(toHaveScreenshot|toMatchSnapshot)$/]',
          message:
            'Pixel snapshots are not allowed in e2e tests: they differ per OS. Assert structure instead (ADR 0009).',
        },
      ],
    },
  },
  {
    // Specs take `test` from the shared fixture, which fails a test on a
    // console error, an uncaught error, a CSP violation or an accessibility
    // violation (docs/standards/testing-standard.md).
    files: ['tests/e2e/**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@playwright/test',
              message:
                "Import from 'tests/e2e/fixtures.ts' instead, so console errors fail the test.",
            },
          ],
        },
      ],
    },
  },
  prettierConfig,
);
