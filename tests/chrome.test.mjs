import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveChromePath, chromeArgs, resolveServedFile, localPageURL } from '../tools/chrome.mjs';

test('resolveChromePath honors explicit CHROME_PATH and trims whitespace', () => {
  assert.equal(
    resolveChromePath({
      env: { CHROME_PATH: '/custom/bin/chrome' },
      platform: 'linux',
      exists: () => false
    }),
    '/custom/bin/chrome'
  );

  assert.equal(
    resolveChromePath({
      env: { CHROME_PATH: '  /opt/chrome/google-chrome  ' },
      platform: 'darwin',
      exists: () => false
    }),
    '/opt/chrome/google-chrome'
  );

  // Whitespace-only CHROME_PATH falls back to platform candidates
  assert.equal(
    resolveChromePath({
      env: { CHROME_PATH: '   ' },
      platform: 'linux',
      exists: p => p === '/usr/bin/chromium'
    }),
    '/usr/bin/chromium'
  );
});

test('resolveChromePath selects first existing candidate per platform', () => {
  assert.equal(
    resolveChromePath({
      env: {},
      platform: 'darwin',
      exists: p => p === '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    }),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  );

  assert.equal(
    resolveChromePath({
      env: {},
      platform: 'darwin',
      exists: p => p === '/Applications/Chromium.app/Contents/MacOS/Chromium'
    }),
    '/Applications/Chromium.app/Contents/MacOS/Chromium'
  );

  assert.equal(
    resolveChromePath({
      env: {},
      platform: 'linux',
      exists: p => p === '/usr/bin/google-chrome-stable'
    }),
    '/usr/bin/google-chrome-stable'
  );

  assert.equal(
    resolveChromePath({
      env: {},
      platform: 'linux',
      exists: p => p === '/usr/bin/chromium-browser'
    }),
    '/usr/bin/chromium-browser'
  );

  assert.equal(
    resolveChromePath({
      env: {},
      platform: 'win32',
      exists: p => p === 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
    }),
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
  );
});

test('resolveChromePath throws a clear error when no binary exists', () => {
  assert.throws(
    () => resolveChromePath({ env: {}, platform: 'linux', exists: () => false }),
    /Chrome\/Chromium binary not found; set CHROME_PATH/
  );

  assert.throws(
    () => resolveChromePath({ env: {}, platform: 'freebsd', exists: () => true }),
    /Chrome\/Chromium binary not found; set CHROME_PATH/
  );
});

test('chromeArgs omits Linux CI/sandbox flags on macOS and non-CI Linux', () => {
  const macArgs = chromeArgs('/tmp/profile-mac', {
    platform: 'darwin',
    env: { CI: 'true', CHROME_NO_SANDBOX: '1' }
  });
  assert.ok(macArgs.includes('--headless=new'));
  assert.ok(macArgs.includes('--mute-audio'));
  assert.ok(macArgs.includes('--user-data-dir=/tmp/profile-mac'));
  assert.equal(macArgs.at(-1), 'about:blank');
  assert.equal(macArgs.includes('--no-sandbox'), false);
  assert.equal(macArgs.includes('--use-angle=swiftshader'), false);
  assert.equal(macArgs.includes('--disable-accelerated-2d-canvas'), false);

  const linuxCiFlags = [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--disable-accelerated-2d-canvas'
  ];

  for (const env of [{}, { CI: 'false' }, { CI: '0' }, { CI: '' }]) {
    const linuxLocalArgs = chromeArgs('/tmp/profile-linux', {
      platform: 'linux',
      env
    });
    assert.ok(linuxLocalArgs.includes('--user-data-dir=/tmp/profile-linux'));
    assert.equal(linuxLocalArgs.at(-1), 'about:blank');
    for (const flag of linuxCiFlags) {
      assert.equal(
        linuxLocalArgs.includes(flag),
        false,
        `did not expect flag ${flag} for env ${JSON.stringify(env)}`
      );
    }
  }
});

test('chromeArgs keeps Canvas 2D off the emulated GPU on Linux CI or CHROME_NO_SANDBOX=1', () => {
  const expectedLinuxCiFlags = [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--disable-accelerated-2d-canvas'
  ];

  for (const env of [{ CI: 'true' }, { CI: '1' }, { CHROME_NO_SANDBOX: '1' }]) {
    const args = chromeArgs('/tmp/profile-ci', { platform: 'linux', env });
    assert.ok(args.includes('--user-data-dir=/tmp/profile-ci'));
    for (const flag of expectedLinuxCiFlags) {
      assert.ok(args.includes(flag), `expected flag ${flag} for env ${JSON.stringify(env)}`);
    }
    assert.equal(args.at(-1), 'about:blank');
  }
});

test('resolveServedFile allows in-root files and rejects path traversal', async () => {
  const base = await mkdtemp(path.join(tmpdir(), 'calmscape-serve-'));
  try {
    const rootDir = path.join(base, 'site');
    await mkdir(rootDir);
    const indexFile = path.join(rootDir, 'index.html');
    const assetFile = path.join(rootDir, 'app.js');
    const outsideFile = path.join(base, 'secret.txt');

    await writeFile(indexFile, '<!doctype html>');
    await writeFile(assetFile, 'export {};\n');
    await writeFile(outsideFile, 'secret');

    assert.equal(await resolveServedFile(rootDir, '/'), await realpath(indexFile));
    assert.equal(await resolveServedFile(rootDir, '/app.js'), await realpath(assetFile));
    await assert.rejects(() => resolveServedFile(rootDir, '/../secret.txt'));
  } finally {
    await rm(base, { recursive: true, force: true });
  }
});

test('resolveServedFile rejects symlinks escaping the root', async t => {
  const base = await mkdtemp(path.join(tmpdir(), 'calmscape-serve-symlink-'));
  try {
    const rootDir = path.join(base, 'site');
    await mkdir(rootDir);
    const outsideFile = path.join(base, 'secret.txt');
    const escapingLink = path.join(rootDir, 'escape.txt');

    await writeFile(outsideFile, 'secret');
    try {
      await symlink(outsideFile, escapingLink);
    } catch (err) {
      if (err?.code === 'EPERM' || err?.code === 'EACCES') {
        t.skip('OS denied symlink creation');
        return;
      }
      throw err;
    }

    await assert.rejects(() => resolveServedFile(rootDir, '/escape.txt'));
    await assert.rejects(() => localPageURL(rootDir, 'escape.txt'), /outside root/);
  } finally {
    await rm(base, { recursive: true, force: true });
  }
});

test('localPageURL keeps staged sites and standalone files inside the repository', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'calmscape-page-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const origin = 'http://127.0.0.1:12345';
  const page = path.join(root, 'my site', 'index.html');
  await mkdir(path.dirname(page));
  await writeFile(page, '');
  await writeFile(path.join(root, 'index.html'), '');

  assert.equal(await localPageURL(root, '', origin), origin + '/index.html');
  assert.equal(await localPageURL(root, 'my site/', origin), origin + '/my%20site/index.html');
  assert.equal(await localPageURL(root, 'index.html?seed=1&scene=a%20b', origin),
    origin + '/index.html?seed=1&scene=a%20b');
  assert.equal(await localPageURL(root, 'my site/index.html'), pathToFileURL(await realpath(page)).href);
  for (const unsafe of ['../index.html', 'site/../index.html', '//other', 'file:///index.html', 'C:\\index.html']) {
    await assert.rejects(localPageURL(root, unsafe, origin), /repository-relative/);
    await assert.rejects(localPageURL(root, unsafe), /repository-relative/);
  }
});
