import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';

const tool = join(import.meta.dirname, '../tools/release.mjs');
const inputs = {
  'index.html': `<link rel="stylesheet" href="studies/duet/room.css"><link rel="stylesheet" href="boat.css">
    <main data-pure="yes"><a id="passage" href="classic.html"></a></main>
    <script type="module" src="studies/duet/entry.js"></script>`,
  'studies/duet/room.css': '#stage{height:100%}',
  'boat.css': '#passage{display:grid}',
  'studies/duet/entry.js': "import '../letters/tide.js'; throw Error('must not execute site code');",
  'studies/letters/tide.js': "export {n} from '../../src/audio/rng.js';",
  'classic.html': `<link rel="stylesheet" href="./styles.css"><link rel="stylesheet" href="src/radio.css">
    <link rel="stylesheet" href="boat.css"><a id="passage" href="index.html"></a>
    <script type="module" src="./src/main.js"></script>`,
  'styles.css': 'body{color:navy}',
  'src/radio.css': '.radio{display:flex}',
  'src/main.js': `import './media.js'; import {
    n
  } from './audio/engine.js';
  // import './notes.js';
  throw Error("The release tool must never execute site code");`,
  'src/media.js': 'export const asset = path => document.getElementById("media:"+path)?.textContent;',
  'src/audio/engine.js': `export {n} from './rng.js';
    new Worker(new URL('./timer-worker.js', import.meta.url), {type:'module'});
    ctx.audioWorklet.addModule(new URL("./worklets/noise-processor.js",import.meta.url));`,
  'src/audio/rng.js': 'export const n=17;',
  'src/audio/timer-worker.js': 'postMessage(23);',
  'src/audio/worklets/noise-processor.js': "import {n} from '../rng.js'; export default n;",
  ...Object.fromEntries(['home', 'tide', 'summer', 'maple', 'stream', 'snow', 'still', 'alley']
    .flatMap(id => ['art/'+id+'Wide', 'art/'+id+'Tall', 'cards/'+id])
    .concat(['art/darkWide', 'art/darkTall', 'art/boat', 'art/ticket'])
    .map((name,i) => ['assets/'+name+'.webp', Buffer.from([0, 255, i])])),
  ...Object.fromEntries(Array.from({length: 8}, (_, i) => [`assets/score/${i}.opus`, Buffer.from([i, 42])])),
};

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'calmscape-release-'));
  t.after(() => rmSync(cwd, {recursive:true, force:true}));
  const file = name => join(cwd, name);
  const write = (name, value) => {
    mkdirSync(dirname(file(name)), {recursive:true});
    writeFileSync(file(name), value);
  };
  for (const [name, value] of Object.entries(inputs)) write(name, value);
  const run = (...args) => spawnSync(process.execPath, [tool, ...args], {cwd, encoding:'utf8'});
  return {file, write, run};
}

function offlineImports(file, name = 'offline.html') {
  const html = readFileSync(file(name), 'utf8');
  return JSON.parse(html.match(/<script type="importmap">(.+?)<\/script>/)[1]).imports;
}

test('release copies only the reachable site and embeds the same media in a reproducible HTML', t => {
  const {file, write, run} = fixture(t);
  for (const name of ['.local/secret', 'src/notes.js', 'src/ui/old.js', 'src/README.md',
    'studies/letters/station/未至.opus', 'studies/duet/index.html', 'studies/letters/checks/take.js',
    'studies/duet/unpublished.js', 'assets/art/original.png', 'assets/art/unusedStudy.webp', 'assets/cards/rough.webp',
    'assets/art/draft/a.webp', 'assets/score/8.opus', 'assets/score/1.wav'])
    write(name, 'private');
  const result = run('renders/calmscape', 'renders/Calmscape.html', 'renders/Classic.html');
  assert.equal(result.status, 0, result.stderr);
  const site = file('renders/calmscape');
  const names = readdirSync(site, {recursive:true, withFileTypes:true})
    .filter(entry => entry.isFile()).map(entry => join(entry.parentPath, entry.name));
  assert.deepEqual(names.sort(), [...Object.keys(inputs), '.nojekyll'].map(name => join(site, name)).sort());
  const journey = readFileSync(file('renders/Calmscape.html'), 'utf8');
  assert.match(journey, /data-pure="yes"/);
  assert.match(journey, /<script type="module">import "studies\/duet\/entry.js"<\/script>/);
  assert.doesNotMatch(journey, /<a |media:|data:audio|src\/main|<link|<script[^>]+\bsrc=/);
  assert.deepEqual(Object.keys(offlineImports(file, 'renders/Calmscape.html')).sort(),
    ['src/audio/rng.js', 'studies/duet/entry.js', 'studies/letters/tide.js']);
  const html = readFileSync(file('renders/Classic.html'), 'utf8');
  assert.match(html, /<script type="module">import "src\/main.js"<\/script>/);
  assert.doesNotMatch(html, /<a |studies\//);
  assert.doesNotMatch(html, /private|<link|<script[^>]+\bsrc=/);
  for (const [name, data] of Object.entries(inputs)) {
    assert.deepEqual(readFileSync(join(site, name)), Buffer.from(data), name);
    if (name.endsWith('.css')) {
      assert.equal(html.includes(data), !name.startsWith('studies/'), name);
      assert.equal(journey.includes(data), name.startsWith('studies/') || name === 'boat.css', name);
    }
    if (name.startsWith('assets/')) {
      const mime = name.endsWith('.opus') ? 'audio/ogg' : 'image/webp';
      assert.ok(html.includes(`id="media:${name.slice(7)}">data:${mime};base64,${data.toString('base64')}</script>`), name);
    }
  }
  const again = run(file('other'), file('journey.html'), file('other.html'));
  assert.equal(again.status, 0, again.stderr);
  assert.equal(readFileSync(file('other.html'), 'utf8'), html);
  assert.equal(readFileSync(file('journey.html'), 'utf8'), journey);
});

test('web-only export works without the optional stylesheet and accepts unprefixed main', t => {
  const {file, write, run} = fixture(t);
  write('classic.html', '<link rel="icon" href="data:,"><link rel=stylesheet href="styles.css"><script type=module src=src/main.js></script>');
  renameSync(file('src/radio.css'), file('unused.css'));
  const result = run('site');
  assert.equal(result.status, 0, result.stderr);
  assert.ok(!existsSync(file('site/src/radio.css')));
  assert.deepEqual(readFileSync(file('site/classic.html')), readFileSync(file('classic.html')));
});

test('only linked styles are published and commented tags are inert', t => {
  const {file, write, run} = fixture(t);
  const old = '<!-- <script src="old.js"></script>\n<link rel="stylesheet" href="src/radio.css"> -->';
  write('classic.html', old + inputs['classic.html'].replace('<link rel="stylesheet" href="src/radio.css">', ''));
  const result = run('site', 'journey.html', 'offline.html');
  assert.equal(result.status, 0, result.stderr);
  assert.ok(!existsSync(file('site/src/radio.css')));
  const html = readFileSync(file('offline.html'), 'utf8');
  assert.ok(html.includes(old) && html.includes(inputs['styles.css']));
  assert.ok(!html.includes(inputs['src/radio.css']));
});

test('an unlinked radio stylesheet on disk stays out of both products', t => {
  const {file, write, run} = fixture(t);
  write('classic.html', inputs['classic.html'].replace('<link rel="stylesheet" href="src/radio.css">', ''));
  const result = run('site', 'journey.html', 'offline.html');
  assert.equal(result.status, 0, result.stderr);
  assert.ok(!existsSync(file('site/src/radio.css')));
  assert.ok(!readFileSync(file('offline.html'), 'utf8').includes(inputs['src/radio.css']));
});

test('a raw style end tag cannot escape an inline stylesheet', t => {
  const {file, write, run} = fixture(t);
  for (const [name, tag] of [['styles.css', '</style>'], ['src/radio.css', '</StYle >']]) {
    write(name, '/* ' + tag + '<script>throw 1</script> */');
    assert.notEqual(run('site', 'offline.html').status, 0, name);
    assert.ok(!existsSync(file('site')) && !existsSync(file('offline.html')));
    write(name, inputs[name]);
  }
  write('styles.css', '/* </stylesheet> */');
  const result = run('site', 'journey.html', 'offline.html');
  assert.equal(result.status, 0, result.stderr);
});

test('offline worker and worklet URLs can load their modules without a document import map', async t => {
  const {file, write, run} = fixture(t);
  write('src/main.js', "import './audio/engine.js';");
  write('src/audio/engine.js', `
    export const timer = new URL('./timer-worker.js', import.meta.url);
    export const noise = new URL('./worklets/noise-processor.js', import.meta.url);`);
  write('src/audio/timer-worker.js', 'export default 23;');
  const result = run('site', 'journey.html', 'offline.html');
  assert.equal(result.status, 0, result.stderr);
  const imports = offlineImports(file);
  const {timer, noise} = await import(imports['src/audio/engine.js']);
  assert.equal((await import(timer)).default, 23);
  assert.equal((await import(noise)).default, 17);
});

test('only static module requests change, including re-exports with comments', t => {
  const {file, write, run} = fixture(t);
  const literal = `export const s = "loaded from './audio/rng.js'";
    const url = "new URL('./timer-worker.js', import.meta.url)";
    const example = \`import './audio/rng.js'\`;
    const pattern = /[a-new URL('./audio/timer-worker.js', import.meta.url)]/;
    // import() and new URL('./timer-worker.js', import.meta.url)
    /* import './audio/rng.js'; */`;
  const code = `import {n} from /* keep */ './audio/rng.js';
    import // preserve this request (media.js)
      './media.js';
    export {n as number} from "./audio/../audio/rng.js";
    ${literal}`;
  write('src/main.js', code);
  const result = run('site', 'journey.html', 'offline.html');
  assert.equal(result.status, 0, result.stderr);
  const imports = offlineImports(file);
  const embedded = Buffer.from(imports['src/main.js'].split(',')[1].split('#')[0], 'base64').toString();
  assert.ok(embedded.includes(literal));
  assert.ok(embedded.includes("'src/media.js'"));
  assert.match(embedded, /from \/\* keep \*\/ ['"]src\/audio\/rng\.js['"]/);
  assert.match(embedded, /export \{n as number\} from ['"]src\/audio\/rng\.js['"]/);
  assert.equal(readFileSync(file('site/src/main.js'), 'utf8'), code);
});

test('thread URLs are relative to the referring module and resolve inside src/audio', async t => {
  const {file, write, run} = fixture(t);
  write('src/main.js', `
    export const timer = new URL('./audio/timer-worker.js', import.meta.url);
    export const noise = new URL('./audio/../audio/worklets/noise-processor.js', import.meta.url);
    export const text = "new URL('./audio/timer-worker.js', import.meta.url)";`);
  write('src/audio/timer-worker.js', 'export default 23;');
  const result = run('site', 'journey.html', 'offline.html');
  assert.equal(result.status, 0, result.stderr);
  const imports = offlineImports(file);
  const {timer, noise, text} = await import(imports['src/main.js']);
  assert.equal((await import(timer)).default, 23);
  assert.equal((await import(noise)).default, 17);
  assert.equal(text, "new URL('./audio/timer-worker.js', import.meta.url)");
});

test('lookalike scripts, computed URLs and dynamic imports fail before either output is written', t => {
  const {file, write, run} = fixture(t);
  write('src/timer-worker.js', 'export default 99;');
  write('src/worklets/noise-processor.js', 'export default 99;');
  for (const code of [
    "new URL('./timer-worker.js', import.meta.url)",
    "new URL('./worklets/noise-processor.js', import.meta.url)",
    "const n = './audio/timer-worker.js'; new URL(n, import.meta.url)",
    "new URL(`./audio/${name}.js`, import.meta.url)",
    "new URL('./audio/' + name, import /* base */ .meta.url)",
    "new Worker(path)", "ctx.audioWorklet.addModule(path)",
    "ctx.audioWorklet.addModule?.('./audio/worklets/noise-processor.js')",
    "new Worker(new URL('./audio/timer-worker.js', import.meta.url) + extra)",
    "ctx.audioWorklet.addModule(new URL('./audio/rng.js', import.meta.url))",
    "import /* load */ ('./media.js')", "const value = `x${import('./media.js')}`",
    String.raw`import './audio/\x72ng.js';`,
  ]) {
    write('src/main.js', code);
    assert.notEqual(run('site', 'offline.html').status, 0, code);
    assert.ok(!existsSync(file('site')) && !existsSync(file('offline.html')), code);
  }
  write('src/main.js', inputs['src/main.js']);
  write('src/audio/timer-worker.js', "new URL('./rng.js', import.meta.url)");
  assert.notEqual(run('site', 'offline.html').status, 0);
  assert.ok(!existsSync(file('site')) && !existsSync(file('offline.html')));
});

test('invalid dependencies, incomplete assets and unknown entry paths fail before writing', t => {
  const {file, write, run} = fixture(t);
  write('private.js', 'export default 1;');
  for (const code of ["import '../private.js';", "import 'https://example.org/a.js';",
    "import('./media.js');", "new URL('../private.js',import.meta.url);"]) {
    write('src/main.js', code);
    assert.notEqual(run('site', 'offline.html').status, 0, code);
    assert.ok(!existsSync(file('site')) && !existsSync(file('offline.html')));
  }
  write('src/main.js', inputs['src/main.js']);
  write('private.css', '/* private */');
  write('classic.html', inputs['classic.html'].replace('src/radio.css', 'private.css'));
  assert.notEqual(run('site').status, 0);
  for (const end of ['/* private */</script>', '</script >', '']) {
    write('classic.html', inputs['classic.html'] + '<script src="private.js">' + end);
    assert.notEqual(run('site', 'offline.html').status, 0);
    assert.ok(!existsSync(file('site')) && !existsSync(file('offline.html')));
  }
  write('classic.html', inputs['classic.html']);
  renameSync(file('assets/art/streamTall.webp'), file('missing.webp'));
  assert.notEqual(run('site','offline.html').status, 0);
  assert.ok(!existsSync(file('site')) && !existsSync(file('offline.html')));
  renameSync(file('missing.webp'), file('assets/art/streamTall.webp'));
  renameSync(file('assets/score/7.opus'), file('missing.opus'));
  assert.notEqual(run('site').status, 0);
  assert.ok(!existsSync(file('site')));
});

test('refuses linked inputs and output parents, including links to in-tree files', t => {
  const {file, run} = fixture(t);
  symlinkSync(file('src'), file('link'), 'dir');
  assert.notEqual(run('link/nested/site').status, 0);
  assert.notEqual(run('site', 'link/offline.html').status, 0);
  for (const name of ['src/media.js', 'assets/art', 'assets/score/1.opus', 'studies/duet/entry.js', 'studies/letters']) {
    renameSync(file(name), file('original'));
    symlinkSync(file('original'), file(name), ['assets/art', 'studies/letters'].includes(name) ? 'dir' : 'file');
    assert.notEqual(run('site').status, 0, name);
    rmSync(file(name));
    renameSync(file('original'), file(name));
  }
  assert.ok(!existsSync(file('src/nested')) && !existsSync(file('src/offline.html')) && !existsSync(file('site')));
});

test('refuses to merge into, overwrite or nest outputs', t => {
  const {file, run, write} = fixture(t);
  write('old/index.html', 'keep');
  write('saved.html', 'keep');
  for (const args of [['old', 'offline.html'], ['site', 'saved.html'], ['site', 'site/offline.html'],
    ['site', 'offline.html', 'saved.html'], ['site', 'offline.html', 'site/other.html'],
    ['site', 'offline.html', 'offline.html'], ['site', 'offline.html', 'offline.html/nested.html'],
    ['site', 'offline.txt'], ['site', 'offline.html', 'extra'], []])
    assert.notEqual(run(...args).status, 0, args.join(' '));
  assert.deepEqual(readdirSync(file('old')), ['index.html']);
  for (const name of ['old/index.html', 'saved.html']) assert.equal(readFileSync(file(name), 'utf8'), 'keep');
  assert.ok(!existsSync(file('site')) && !existsSync(file('offline.html')));
});

test('the home page cannot publish classic code, checks or other study files', t => {
  const {file, write, run} = fixture(t);
  for (const spec of ['../../src/media.js', '../letters/checks/take.js', '../other/private.js', './checks/visit.js']) {
    write(join('studies/duet', spec), 'throw Error("private")');
    write('studies/duet/entry.js', "import '" + spec + "';");
    assert.notEqual(run('site', 'journey.html', 'eight.html').status, 0, spec);
    for (const name of ['site', 'journey.html', 'eight.html']) assert.ok(!existsSync(file(name)), name);
  }
  write('studies/duet/entry.js', inputs['studies/duet/entry.js']);
  write('index.html', inputs['index.html'].replace('studies/duet/entry.js', 'src/main.js'));
  assert.notEqual(run('site').status, 0);
  assert.ok(!existsSync(file('site')));
});
