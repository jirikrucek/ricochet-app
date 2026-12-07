// The custom ESLint rule behind `project/source-imports`: imports of siblings
// and children use './', not the '@/' alias, dynamic imports never climb with
// '../', and, when the config passes a message, dynamic imports of UI and data
// packages are rejected. See docs/standards/project-structure-standard.md.

import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const parentImportsMessage =
  "Import files outside this folder with the '@/' alias instead of '../'.";

export const uiAndDataPackages =
  /^(?:@tanstack\/|(?:react|react-dom|i18next|react-i18next)(?:\/|$))/;

const srcDirectory = fileURLToPath(new URL('../../src', import.meta.url));

export const sourceImports = {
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
        context.report({ node: source, message: parentImportsMessage });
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
