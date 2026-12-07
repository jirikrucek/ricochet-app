// Prettier pads each Markdown table cell to its column's width and rewrites
// `*emphasis*` as `_emphasis_`, and has no option to turn either off (#390).
// This plugin prints both itself, and leaves everything else to Prettier.
// .prettierrc.json also keeps code blocks in Markdown as written, so that
// formatting a doc never rewrites its examples.

import { doc } from 'prettier';
import {
  parsers as prettierParsers,
  printers as prettierPrinters,
} from 'prettier/plugins/markdown';

const { hardline, join } = doc.builders;
const markdownPrinter = prettierPrinters.mdast;
const delimiters = { left: ':---', center: ':---:', right: '---:' };

function printTable(path, print) {
  const { align } = path.node;
  const printCell = ({ node }) =>
    node.children.length > 0 ? [' ', print(), ' |'] : ' |';
  const printRow = () => path.map(printCell, 'children');
  const [header, ...rows] = path.map(printRow, 'children');
  const delimiter = header.map(
    (_, column) => ` ${delimiters[align[column]] ?? '---'} |`,
  );
  return join(
    hardline,
    [header, delimiter, ...rows].map((cells) => ['|', cells]),
  );
}

// Prettier takes its own printer over a plugin's of the same name, so the
// parser names a format of its own.
export const parsers = {
  markdown: { ...prettierParsers.markdown, astFormat: 'mdast-compact' },
};

export const printers = {
  'mdast-compact': {
    ...markdownPrinter,
    print(path, options, print, args) {
      const { node } = path;
      if (node.type === 'table') return printTable(path, print);
      if (node.type === 'emphasis') {
        const marker = options.originalText[node.position.start.offset];
        return [marker, path.map(print, 'children'), marker];
      }
      return markdownPrinter.print(path, options, print, args);
    },
  },
};
