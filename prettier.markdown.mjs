// Prettier pads each Markdown table cell to its column's width and rewrites
// `*emphasis*` as `_emphasis_`, with an option for neither (#390). This plugin
// prints both itself, and leaves everything else to Prettier's printer.

import { doc } from 'prettier';
import {
  parsers as prettierParsers,
  printers as prettierPrinters,
} from 'prettier/plugins/markdown';

const { hardline, join } = doc.builders;
const markdown = prettierPrinters.mdast;
const delimiters = { left: ':---', center: ':---:', right: '---:' };

function printTable(path, print) {
  const { align } = path.node;
  // Each cell with the space before it, which an empty cell goes without.
  const [header, ...rows] = path.map(
    () =>
      path.map(
        ({ node }) => (node.children.length > 0 ? [' ', print()] : ''),
        'children',
      ),
    'children',
  );
  const delimiter = header.map((_, column) => [
    ' ',
    delimiters[align[column]] ?? '---',
  ]);
  return join(
    hardline,
    [header, delimiter, ...rows].map((cells) => [
      cells.map((cell) => ['|', cell, ' ']),
      '|',
    ]),
  );
}

// Prettier takes its own printer over a plugin's of the same name, so the
// parser names a format of its own.
export const parsers = {
  markdown: { ...prettierParsers.markdown, astFormat: 'mdast-compact' },
};

export const printers = {
  'mdast-compact': {
    ...markdown,
    print(path, options, print, args) {
      const { node } = path;
      if (node.type === 'table') return printTable(path, print);
      if (node.type === 'emphasis') {
        const marker = options.originalText[node.position.start.offset];
        return [marker, path.map(print, 'children'), marker];
      }
      return markdown.print(path, options, print, args);
    },
  },
};
