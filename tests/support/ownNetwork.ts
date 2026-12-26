import { spawnSync } from 'node:child_process';
import net from 'node:net';

// Chromium cancels the requests that wait for a connection whenever the
// machine's network interfaces change, even requests to 127.0.0.1, and logs
// net::ERR_NETWORK_CHANGED. Docker changes them each time a container starts
// or stops, so another worktree's Supabase stack failed E2E runs (#701). No
// Chromium option turns this off, so the run gets a Linux network namespace of
// its own, whose interfaces nothing else changes.

// The new namespace starts with its loopback down. Without an address on an
// interface other than loopback, the browser reports that it is offline.
const SET_UP_INTERFACES = [
  'ip link set lo up',
  'ip link add e2e0 type dummy',
  'ip address add 10.255.255.1/32 dev e2e0',
  'ip link set e2e0 up',
].join(' && ');

/** `command`, as a command that runs it in a network namespace of its own. */
export function inOwnNetwork(command: string[]): string[] {
  return [
    'unshare',
    // A user namespace lets a user without root make the network one.
    // --keep-caps lets `ip` set it up while the user stays the same, and
    // setpriv takes the capabilities away again before the command.
    '--user',
    '--map-current-user',
    '--keep-caps',
    '--net',
    'sh',
    '-c',
    `${SET_UP_INTERFACES} && exec setpriv --inh-caps=-all --ambient-caps=-all "$@"`,
    'sh',
    ...command,
  ];
}

/**
 * Why this machine can't run a command in a network namespace of its own, or
 * undefined when it can. macOS has none, and Ubuntu, the GitHub runner
 * included, may refuse them to a user without root.
 */
export function ownNetworkFailure(): string | undefined {
  const [file, ...args] = inOwnNetwork(['true']);
  const { status, error, stderr } = spawnSync(file, args, {
    encoding: 'utf8',
  });
  if (status === 0) return undefined;
  return error?.message ?? (stderr.trim() || `unshare exited with ${status}`);
}

/**
 * Listens on `from` and passes each connection on to `to`. A Unix socket is
 * reachable from every network namespace, so two relays that share one carry a
 * port of the machine into the run's own network.
 */
export async function relay(
  from: net.ListenOptions,
  to: net.NetConnectOpts,
): Promise<net.Server> {
  // Half-open, so a side that is done sending still gets the rest of the answer.
  const server = net.createServer({ allowHalfOpen: true }, (incoming) => {
    const outgoing = net.connect({ ...to, allowHalfOpen: true });
    incoming.pipe(outgoing).pipe(incoming);
    // A failed side closes the other, as a direct connection would.
    incoming.on('error', () => outgoing.destroy());
    outgoing.on('error', (error) => {
      console.error(`The E2E network relay failed: ${error.message}`);
      incoming.destroy();
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(from, resolve);
  });
  return server;
}
