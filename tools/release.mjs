import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {dirname, join, posix, resolve, sep} from 'node:path';
import vm from 'node:vm';

const args = process.argv.slice(2);
assert(args[0] && args.length <= 2 && (args.length === 1 || args[1].endsWith('.html')),
  'Usage: node tools/release.mjs <new directory> [<new offline.html>]');

// Let V8 parse static imports and re-exports without ever executing site code.
if (!vm.SourceTextModule) {
  const result = spawnSync(process.execPath,
    ['--experimental-vm-modules', '--disable-warning=ExperimentalWarning', import.meta.filename, ...args],
    {stdio:'inherit'});
  process.exit(result.status ?? 1);
}

const targets = args.map(arg => {
  const path = resolve(arg);
  // macOS mktemp paths use /var or /tmp. Write via the system's physical roots.
  return process.platform === 'darwin' ? path.replace(/^\/(tmp|var)\//, '/private/$1/') : path;
});
const [site, offline] = targets;
const stat = name => lstatSync(name, {throwIfNoEntry:false});
for (const target of targets) {
  assert(!stat(target), 'Output already exists: ' + target);
  for (let dir = dirname(target); dirname(dir) !== dir; dir = dirname(dir)) {
    const entry = stat(dir);
    assert(!entry || entry.isDirectory(), 'Not a plain output directory: ' + dir);
  }
}
assert(!offline || !(offline === site || offline.startsWith(site + sep) || site.startsWith(offline + sep)),
  'Keep offline HTML outside the website');

// Snapshot only approved inputs. The website gets their original bytes.
const files = new Map([['.nojekyll', '']]);
function input(name) {
  if (!files.has(name)) {
    assert(stat(name)?.isFile(), 'Expected a regular file: ' + name);
    files.set(name, readFileSync(name));
  }
  return files.get(name);
}
for (const dir of ['src', 'assets']) {
  assert(stat(dir)?.isDirectory(), 'Expected a plain directory: ' + dir);
  for (const entry of readdirSync(dir, {recursive:true, withFileTypes:true}))
    assert(!entry.isSymbolicLink(), 'Symlink in ' + dir + ': ' + entry.name);
}

const media = [];
function embed(path, mime) {
  const data = input('assets/' + path);
  if (offline) media.push(`<script type="text/plain" id="media:${path}">data:${mime};base64,${data.toString('base64')}</script>`);
}
// A study or an export left beside a finished painting must stay private.
const places = ['home', 'tide', 'summer', 'maple', 'stream', 'snow', 'still', 'alley'];
for (const id of places) {
  embed('cards/' + id + '.webp', 'image/webp');
  for (const view of ['Wide', 'Tall']) embed('art/' + id + view + '.webp', 'image/webp');
}
for (const name of ['darkWide', 'darkTall', 'boat', 'ticket']) embed('art/' + name + '.webp', 'image/webp');
for (let i = 0; i < places.length; i++) embed('score/' + i + '.opus', 'audio/ogg');

// Only the document has an import map. Worker and worklet imports need full URLs.
const imports = {}, threads = {};
const scriptPaths = ['src/audio/timer-worker.js', 'src/audio/worklets/noise-processor.js'];
const scriptURL = /\bnew\s+URL\s*\(\s*(['"])(\.\.?\/[\w./-]+)\1\s*,\s*import\.meta\.url\s*\)/g;
const directURL = new RegExp('^\\s*\\(\\s*' + scriptURL.source + '\\s*[,)]');

function nextToken(code, index) {
  const trivia = /\s+|\/\/.*|\/\*[\s\S]*?\*\//y;
  trivia.lastIndex = index;
  while (trivia.test(code)) index = trivia.lastIndex;
  return code[index];
}

function include(name, map = imports) {
  if (!Object.hasOwn(map, name)) {
    map[name] = null;
    const source = input(name).toString();
    const dependency = spec => {
      const path = posix.join(posix.dirname(name), spec);
      assert(/^\.\.?\//.test(spec) && /^src\/(?:[\w-]+\/)*[\w-]+\.js$/.test(path),
        'Invalid dependency: ' + name + ' → ' + spec);
      return path;
    };
    const parse = code => new vm.SourceTextModule(code, {identifier:name}).dependencySpecifiers;
    const deps = new Map(parse(source).map(spec => [spec, include(dependency(spec), map)]));
    // Mark each candidate with its offset. V8 returns only real import/export requests.
    const literal = /(['"])(\.\.?\/[\w./-]+)\1/g;
    const offsets = new Set(parse(source.replace(literal, (_, q, spec, i) => q + i + q)));
    const js = source.replace(literal, (match, q, spec, i) =>
      offsets.has(String(i)) ? q + deps.get(spec) + q : match);

    // Split the keyword with NUL. It breaks code but leaves literal delimiters
    // and regex ranges on either side intact. Never evaluate the module.
    function inCode(code, index) {
      const split = index + 1;
      try { parse(code.slice(0, split) + '\0' + code.slice(split)); }
      catch (error) {
        if (error instanceof SyntaxError) return true;
        throw error;
      }
      return false;
    }
    for (const {0:call, index} of js.matchAll(/\b(?:Worker|addModule)\b/g)) {
      const end = index + call.length;
      const next = nextToken(js, end);
      if ((next === '(' || next === '?') && inCode(js, index))
        assert(directURL.test(js.slice(end)), 'Unsupported ' + call + ' URL in ' + name);
    }
    const code = js.replace(scriptURL, (match, q, spec, i) => {
      if (!inCode(js, i)) return match;
      const path = dependency(spec);
      assert(scriptPaths.includes(path), 'Unknown script URL: ' + path);
      return `new URL("${include(path, threads)}")`;
    });
    assert.deepEqual(parse(code), [...new Set(deps.values())], 'Unsupported import syntax in ' + name);
    for (const {index} of code.matchAll(/\bimport\b/g)) {
      const next = nextToken(code, index + 'import'.length);
      if (next === '(' || next === '.')
        assert(!inCode(code, index), 'Dynamic import or unsupported import.meta in ' + name);
    }
    map[name] = 'data:text/javascript;base64,' + Buffer.from(code).toString('base64') + '#' + name;
  }
  if (map === imports) return name;
  assert(map[name], 'Circular worker dependency: ' + name);
  return map[name];
}
include('src/main.js');

const css = new Set(['styles.css', 'src/radio.css']);
let entry = false;
const tags = /<!--[\s\S]*?-->|<link\b[^>]*>|<script\b[^>]*>(?:\s*<\/script\s*>)?/gi;
const html = input('index.html').toString().replace(tags, tag => {
  if (tag.startsWith('<!--')) return tag;
  const attr = key => tag.match(new RegExp(`\\s${key}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))
    ?.slice(1).find(value => value !== undefined)?.replace(/^\.\//, '');
  if (/^<link/i.test(tag)) {
    const name = attr('href');
    if (attr('rel') === 'icon' && name?.startsWith('data:')) return tag;
    assert(attr('rel') === 'stylesheet' && css.has(name), 'Unknown stylesheet: ' + name);
    css.delete(name);
    const text = input(name).toString();
    assert(!/<\/style(?=[\s/>])/i.test(text), 'Unsafe inline stylesheet: ' + name);
    return '<style>' + text + '</style>';
  }
  assert(!entry && attr('type') === 'module' && attr('src') === 'src/main.js' &&
    /^<script\b[^>]*>\s*<\/script\s*>$/i.test(tag), 'Expected only src/main.js');
  entry = true;
  return [...media, `<script type="importmap">${JSON.stringify({imports})}</script>`,
    '<script type="module">import "src/main.js"</script>'].join('\n');
});
assert(entry && !css.has('styles.css'), 'Missing module entry or styles.css');

// Validate both products before creating either. Never merge into an existing destination.
for (const target of targets) mkdirSync(dirname(target), {recursive:true});
mkdirSync(site);
for (const [name, data] of files) {
  const path = join(site, name);
  mkdirSync(dirname(path), {recursive:true});
  writeFileSync(path, data, {flag:'wx'});
}
if (offline) writeFileSync(offline, html, {flag:'wx'});
console.log(`${files.size} files → ${site}${offline ? ' + ' + offline : ''}`);
