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

  it('closes a connection whose target refuses it', async () => {
    const entry = path.join(folder, 'entry');
    servers.push(
      await relay({ path: entry }, { path: path.join(folder, 'missing') }),
    );

    const client = net.connect({ path: entry });

    expect(await text(client)).toBe('');
  });

  it('fails when it cannot listen', async () => {
    const entry = path.join(folder, 'entry');
    servers.push(await relay({ path: entry }, { path: entry }));

    await expect(relay({ path: entry }, { path: entry })).rejects.toThrow(
      'EADDRINUSE',
    );
  });
});
