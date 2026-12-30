import path from 'node:path';

// The repository access check of the block-merge-and-discard hook
// (docs/guides/hooks-guide.md#keep-repository-access-with-the-human): a
// GitHub API call that changes the repository's collaborators, rulesets or
// branch protection.

/**
 * The path of a GitHub API endpoint, a URL or a path, with a leading slash:
 * without its host, query, fragment and trailing slashes, with `%XX` escapes
 * decoded, the case folded, and `.` and `..` segments resolved.
 */
export function endpointPath(endpoint: string): string {
  const raw = endpoint
    .replace(/^https?:\/\/[^/?#]*/i, '')
    .replace(/[?#].*$/s, '')
    .replace(/%([0-9a-f]{2})/gi, (_, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16)),
    )
    .toLowerCase();
  return path.posix.normalize(`/${raw}`).replace(/\/+$/, '');
}

const isWriteMethod = (method: string) => !/^(GET|HEAD)$/i.test(method);

// The endpoint wherever it stands in the path, so that a repository named by
// a variable (`$R/rulesets`) counts too.
function accessResource(endpoint: string): string | undefined {
  const found = /\/(collaborators|rulesets|branches\/.+\/protection)(?=\/|$)/.exec(
    endpointPath(endpoint),
  )?.[1];
  return found?.startsWith('branches/') ? 'branch protection' : found;
}

/**
 * The action of a `gh api` call with this method that writes to an access
 * endpoint, or undefined.
 */
export function ghApiAccessAction(
  endpoint: string,
  method: string,
): string | undefined {
  const resource = isWriteMethod(method) ? accessResource(endpoint) : undefined;
  return resource && `\`gh api\` with a write to the ${resource} endpoint`;
}

const ACCESS_MUTATION =
  /\b(create|update|delete)(RepositoryRuleset|BranchProtectionRule)\b/;

/** The action of a GraphQL query with an access mutation, or undefined. */
export function graphqlAccessAction(query: string): string | undefined {
  const mutation = ACCESS_MUTATION.exec(query)?.[0];
  return mutation && `\`gh api graphql\` with the \`${mutation}\` mutation`;
}

// curl's short options that take a value, the rest of the word or the next one.
const CURL_VALUED_SHORT = 'AbcCdDeEFHKmoPQrtTuUwxXyYz';
// The options that send a body, whose value is no URL: data, which `--get` turns
// into query parameters, and a file or a form, which curl sends even with `--get`.
const CURL_DATA = /^(-d|--data(-ascii|-binary|-raw|-urlencode)?|--json)$/;
const CURL_UPLOAD = /^(-F|-T|--form(-string)?|--upload-file)$/;

/**
 * The action of a `curl` command's arguments that writes to an access
 * endpoint, or undefined. curl writes when a method other than GET or HEAD is
 * given, or, with no method, when it sends a file or a form, or data without
 * `--get`.
 */
export function curlAccessAction(args: string[]): string | undefined {
  const urls: string[] = [];
  const methods: string[] = [];
  let data = false;
  let upload = false;
  let get = false;
  const option = (flag: string, value: string) => {
    if (flag === '-X' || flag === '--request') methods.push(value);
    else if (CURL_DATA.test(flag)) data = true;
    else if (CURL_UPLOAD.test(flag)) upload = true;
    else if (flag === '--url') urls.push(value);
  };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith('--')) {
      const [flag, ...value] = arg.split('=');
      if (flag === '--get') get = true;
      else if (value.length > 0) option(flag, value.join('='));
      else if (
        ['--request', '--url'].includes(flag) ||
        CURL_DATA.test(flag) ||
        CURL_UPLOAD.test(flag)
      ) {
        option(flag, args[++i] ?? '');
      }
    } else if (/^-./.test(arg)) {
      for (let j = 1; j < arg.length; j++) {
        if (arg[j] === 'G') get = true;
        if (CURL_VALUED_SHORT.includes(arg[j])) {
          option(`-${arg[j]}`, arg.slice(j + 1) || (args[++i] ?? ''));
          break;
        }
      }
    } else {
      urls.push(arg);
    }
  }
  const writes =
    methods.length > 0 ? methods.some(isWriteMethod) : upload || (data && !get);
  if (!writes) return undefined;
  const resource = urls.map(accessResource).find((found) => found !== undefined);
  return resource && `\`curl\` with a write to the ${resource} endpoint`;
}
