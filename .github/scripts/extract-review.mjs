// Turns the events of `opencode run --format json` into the review object
// post-review.sh expects: {"summary": "...", "comments": [...]}. Runs in the
// read-only review job.
//
// The model is asked for one JSON object and nothing else, but replies drift:
// a code fence around it, a sentence before it (which may hold a { of its own,
// such as a quoted `${{ vars.X }}`), or a raw line break inside a string
// (common when a comment quotes code). This tries the text from the first { to
// the last }, then the contents of each fenced json block, last first, then the
// text from each { that starts a line, last first, to the last }. It takes the
// first that is a review, escaping raw control characters inside strings when
// a text doesn't parse as it is.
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
// early). A json fence quoted inside a comment's string opens a block of its
// own, which is why the slice comes first. Last, the review without a fence
// after prose that holds a brace: it starts at a { that begins a line.
function* candidates(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start !== -1 && end > start) {
    yield [
      'the text from the first { to the last }',
      text.slice(start, end + 1),
    ];
  }
  const openings = [...text.matchAll(/^```json[ \t]*\r?\n/gim)];
  for (const [index, opening] of openings.entries().toArray().reverse()) {
    const body = text.slice(opening.index + opening[0].length);
    const closings = [...body.matchAll(/^```[ \t]*$/gm)];
    const label = `fenced json block ${index + 1}`;
    const first = closings.at(0)?.index;
    const last = closings.at(-1)?.index;
    yield [label, body.slice(0, first).trim()];
    if (last !== first) {
      yield [
        `${label} up to its last closing fence`,
        body.slice(0, last).trim(),
      ];
    }
  }
  const lineStarts = [...text.matchAll(/^\{/gm)].map((match) => match.index);
  for (const lineStart of lineStarts.reverse()) {
    if (lineStart > start && end > lineStart) {
      yield [
        `the text from the { at offset ${lineStart} to the last }`,
        text.slice(lineStart, end + 1),
      ];
    }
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

// The first candidate that parses, as it is or repaired, and is a review. When
// none does, the error says what was wrong with each.
let review;
const problems = [];
for (const [label, candidate] of candidates(reply)) {
  let parsed;
  try {
    parsed = JSON.parse(candidate);
  } catch {
    try {
      parsed = JSON.parse(escapeControlCharactersInStrings(candidate));
    } catch (error) {
      problems.push(`${label} is not valid JSON: ${error.message}`);
      continue;
    }
  }
  if (isReview(parsed)) {
    review = parsed;
    break;
  }
  problems.push(`${label} is not a review: it needs a summary and comments`);
}
if (review === undefined) {
  fail(
    problems.length === 0
      ? 'The reply holds no JSON object'
      : `The reply holds no review: ${problems.join('; ')}`,
    reply,
  );
}

writeFileSync(outputPath, JSON.stringify(review));
console.log(reply);
