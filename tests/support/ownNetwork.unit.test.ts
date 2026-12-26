import { mkdtempSync, rmSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { text } from 'node:stream/consumers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const spawnSync = vi.fn();

vi.mock('node:child_process', () => ({
  spawnSync: (...args: unknown[]) => spawnSync(...args),
}));

import { inOwnNetwork, ownNetworkFailure, relay } from './ownNetwork';

describe('inOwnNetwork', () => {
  it('passes the command on unchanged, after making a network', () => {
    const command = ['playwright', 'test', '-g', 'a "quoted" $title'];

    const wrapped = inOwnNetwork(command);

    expect(wrapped[0]).toBe('unshare');
    expect(wrapped).toContain('--net');
    expect(wrapped.slice(-command.length)).toEqual(command);
  });
});

describe('ownNetworkFailure', () => {
  it('returns undefined when the machine can make a network', () => {
    spawnSync.mockReturnValue({ status: 0, stderr: '' });

    expect(ownNetworkFailure()).toBeUndefined();
  });

  it('says why when unshare is missing', () => {
    spawnSync.mockReturnValue({
      status: null,
      error: new Error('spawnSync unshare ENOENT'),
      stderr: null,
    });

    expect(ownNetworkFailure()).toBe('spawnSync unshare ENOENT');
  });

  it('says why when the machine refuses', () => {
    spawnSync.mockReturnValue({
      status: 1,
      stderr: 'unshare: write failed /proc/self/uid_map\n',
    });

    expect(ownNetworkFailure()).toBe(
      'unshare: write failed /proc/self/uid_map',
    );
  });
});

describe('relay', () => {
  let folder: string;
  const servers: net.Server[] = [];

  beforeEach(() => {
    folder = mkdtempSync(path.join(os.tmpdir(), 'relay-test-'));
  });

  afterEach(() => {
    for (const server of servers.splice(0)) server.close();
    rmSync(folder, { recursive: true, force: true });
  });

  it('carries a request and its response through two relays', async () => {
    const [target, middle, entry] = ['target', 'middle', 'entry'].map((name) =>
      path.join(folder, name),
    );
    const echo = net.createServer({ allowHalfOpen: true }, (socket) => {
      let request = '';
      socket.on('data', (chunk) => (request += chunk.toString()));
      socket.on('end', () => socket.end(`got ${request}`));
    });
    await new Promise<void>((resolve) => echo.listen(target, resolve));
    servers.push(
      echo,
      await relay({ path: middle }, { path: target }),
      await relay({ path: entry }, { path: middle }),
    );

    const client = net.connect({ path: entry, allowHalfOpen: true });
    client.end('hello');

    expect(await text(client)).toBe('got hello');
  });

  it('still carries data to a target that is done sending', async () => {
    const [target, entry] = [
      path.join(folder, 'target'),
      path.join(folder, 'entry'),
    ];
    const received = new Promise<string>((resolve) => {
      const server = net.createServer({ allowHalfOpen: true }, (socket) => {
        socket.end('done');
        resolve(text(socket));
      });
      servers.push(server);
      server.listen(target);
    });
    servers.push(await relay({ path: entry }, { path: target }));

    const client = net.connect({ path: entry, allowHalfOpen: true });
    client.on('data', () => undefined);
    client.on('end', () => client.end('late'));

    expect(await received).toBe('late');
  });

  it('closes the connection to the target when the client leaves mid-answer', async () => {
    const [target, entry] = [
      path.join(folder, 'target'),
      path.join(folder, 'entry'),
    ];
    const closed = new Promise<void>((resolve) => {
      const server = net.createServer((socket) => {
        socket.on('error', () => undefined);
        socket.on('close', () => resolve());
        // More than the sockets buffer, so the relay is still writing it when
        // the client leaves.
        socket.write(Buffer.alloc(8 * 1024 * 1024));
      });
      servers.push(server);
      server.listen(target);
    });
    servers.push(await relay({ path: entry }, { path: target }));

    const client = net.connect({ path: entry });
    client.once('data', () => client.destroy());

    await expect(closed).resolves.toBeUndefined();
  });

  it('closes a connection whose target refuses it, and says why', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const entry = path.join(folder, 'entry');
    servers.push(
      await relay({ path: entry }, { path: path.join(folder, 'missing') }),
    );

    const client = net.connect({ path: entry });

    expect(await text(client)).toBe('');
    expect(log).toHaveBeenCalledWith(expect.stringContaining('ENOENT'));
    log.mockRestore();
  });

  it('fails when it cannot listen', async () => {
    const entry = path.join(folder, 'entry');
    servers.push(await relay({ path: entry }, { path: entry }));

    await expect(relay({ path: entry }, { path: entry })).rejects.toThrow(
      'EADDRINUSE',
    );
  });
});
