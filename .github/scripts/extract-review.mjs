// Turns the events of `opencode run --format json` into the review object
// post-review.sh expects: {"summary": "...", "comments": [...]}. Runs in the
// read-only review job.
//
// The model is asked for one JSON object and nothing else, but replies drift:
// a code fence around it, a sentence before it (which may hold a { of its own,
// such as a quoted `${{ vars.X }}`), or a raw line break inside a string
// (common when a comment quotes code). This tries the text from the first { to
// the last }, then the contents of each fenced json block, last first, then
// each balanced {...} object in the reply. It takes the review they hold,
// escaping raw control characters inside strings when a text doesn't parse as
// it is.
//
// Usage: node extract-review.mjs <events.jsonl> <review.json>

import { readFileSync, writeFileSync } from 'node:fs';

const [eventsPath, outputPath] = process.argv.slice(2);

const fail = (message, reply = '') => {
  console.log(`::error::${message}`);
  if (reply) console.log(reply);
  process.exit(1);
};

// The reply is the text of the last message that has any.
const texts = readFileSync(eventsPath, 'utf8')
  .split('\n')
  .filter((line) => line.trim() !== '')
  .map((line) => JSON.parse(line))
  .filter((event) => event.type === 'text');
const lastMessage = texts.at(-1)?.part.messageID;
const reply = texts
  .filter((event) => event.part.messageID === lastMessage)
  .map((event) => event.part.text)
  .join('');
if (reply.trim() === '') fail('OpenCode returned no reply');

// The texts that may hold the review, most likely first, each with a label for
// the error: the first { to the last } (the whole reply is the review, or the
// prose around it holds no brace), then the contents of each fenced json block,
// last block first, up to its first closing fence and then up to the last
// closing fence (a fence quoted inside a comment's string would end the block
// early), then each balanced {...} object (the review without a fence, after
// prose that holds a brace). A json fence quoted inside a comment's string
// opens a block of its own, which is why the slice comes first (it is the
// review when it parses as one). Objects that aren't a review are not reported.
function* candidates(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start !== -1 && end > start) {
    yield {
      label: 'the text from the first { to the last }',
      text: text.slice(start, end + 1),
      isWholeReply: true,
    };
  }
  const openings = [...text.matchAll(/^```json[ \t]*\r?\n/gim)];
  for (const [index, opening] of openings.entries().toArray().reverse()) {
    const body = text.slice(opening.index + opening[0].length);
    const closings = [...body.matchAll(/^```[ \t]*$/gm)];
    const label = `fenced json block ${index + 1}`;
    const first = closings.at(0)?.index;
    const last = closings.at(-1)?.index;
    yield { label, text: body.slice(0, first).trim() };
    if (last !== first) {
      yield {
        label: `${label} up to its last closing fence`,
        text: body.slice(0, last).trim(),
      };
    }
  }
  for (const object of balancedObjects(text)) yield { ...object, quiet: true };
}

// Each {...} in the text whose braces balance outside strings, from each {.
function* balancedObjects(text) {
  for (let start = text.indexOf('{'); start !== -1;) {
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let index = start; index < text.length; index++) {
      const char = text[index];
      if (inString) {
        if (escaped) escaped = false;
        else if (char === '\\') escaped = true;
        else if (char === '"') inString = false;
      } else if (char === '"') inString = true;
      else if (char === '{') depth++;
      else if (char === '}' && --depth === 0) {
        yield {
          label: `the { object at offset ${start}`,
          text: text.slice(start, index + 1),
        };
        break;
      }
    }
    start = text.indexOf('{', start + 1);
  }
}

function escapeControlCharactersInStrings(text) {
  const escapes = { '\n': '\\n', '\r': '\\r', '\t': '\\t' };
  let inString = false;
  let escaped = false;
  let result = '';
  for (const char of text) {
    if (inString && !escaped && char < ' ') {
      result +=
        escapes[char] ??
        `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`;
      continue;
    }
    if (inString && !escaped && char === '\\') escaped = true;
    else {
      if (char === '"' && !escaped) inString = !inString;
      escaped = false;
    }
    result += char;
  }
  return result;
}

const isReview = (value) =>
  typeof value?.summary === 'string' && Array.isArray(value.comments);

// The review is the whole-reply slice when that parses as one. Otherwise it is
// the one review the other candidates hold: two different reviews (a review
// quoted inside another, or an example after the real one) fail the script,
// since picking one would post the wrong review without a word. When no
// candidate is a review, the error says what was wrong with each.
const reviews = new Map();
const problems = [];
for (const { label, text, isWholeReply, quiet } of candidates(reply)) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    try {
      parsed = JSON.parse(escapeControlCharactersInStrings(text));
    } catch (error) {
      if (!quiet) problems.push(`${label} is not valid JSON: ${error.message}`);
      continue;
    }
  }
  if (!isReview(parsed)) {
    if (!quiet) {
      problems.push(
        `${label} is not a review: it needs a summary and comments`,
      );
    }
    continue;
  }
  reviews.set(JSON.stringify(parsed), [label, parsed]);
  if (isWholeReply) break;
}
if (reviews.size > 1) {
  fail(
    `The reply holds ${reviews.size} different reviews, so it is unclear which to post: ${[...reviews.values()].map(([label]) => label).join('; ')}`,
    reply,
  );
}
if (reviews.size === 0) {
  fail(
    problems.length === 0
      ? 'The reply holds no JSON object'
      : `The reply holds no review: ${problems.join('; ')}`,
    reply,
  );
}
const [[, review]] = reviews.values();

writeFileSync(outputPath, JSON.stringify(review));
console.log(reply);
