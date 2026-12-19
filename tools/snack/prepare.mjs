// Build exactly the native dependency graph. Never upload the checkout or auth settings.
import { readFileSync, realpathSync, writeFileSync, existsSync } from 'node:fs';
import { join, posix } from 'node:path';
import { createRequire } from 'node:module';
import { strict as assert } from 'node:assert';
const { parse } = createRequire(import.meta.url)('@babel/parser');
/** @param {string} path */
const read = path => readFileSync(path, 'utf8');
const sdk = JSON.parse(read('package.json')).dependencies.expo;
assert.match(sdk, /^~58\./, 'Check Expo Go support before changing the SDK.');
/** @type {Record<string, {type:string,contents:string}>} */
const code = {};
const dependencies = new Set(['expo-task-manager']); // Peer of Location
/** @param {string} path */
function visit(path) {
  if (Object.hasOwn(code, path)) return;
  assert.ok(path === 'App.js' || /^src\/[\w/-]+\.js$/.test(path), 'Unexpected module: ' + path);
  assert.equal(realpathSync(path), join(process.cwd(), path));
  let contents = read(path);
  if (path === 'src/navigator.js') {
    // Add the watcher only to the saved Snack. Production and web never import it.
    const anchor = '  const [stack, setStack] = useState([]);';
    assert.equal(contents.split(anchor).length, 2);
    contents = "import { usePreviewRefresh } from './previewRefresh';\n" +
      contents.replace(anchor, anchor + "\n  usePreviewRefresh(active, stack.length, mounted);");
  }
  if (path === 'src/previewRefresh.js') throw Error('Reserved preview file name');
  code[path] = { type: 'CODE', contents };
  const { program } = parse(contents, { sourceType: 'module', plugins: ['jsx'] });
  /** @param {any} node Babel AST node */
  function walk(node) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'ImportDeclaration' || node.type === 'ExportNamedDeclaration' || node.type === 'ExportAllDeclaration') {
      if (node.source) add(node.source.value);
    } else if (node.type === 'CallExpression' && (node.callee.name === 'require' || node.callee.type === 'Import')) {
      assert.equal(node.arguments[0].type, 'StringLiteral', 'Use static imports in Snack');
      add(node.arguments[0].value);
    }
    for (const item of Object.values(node)) {
      if (Array.isArray(item)) item.forEach(walk);
      else if (item?.type) walk(item);
    }
  }
  /** @param {string} name */
  function add(name) {
    if (!name.startsWith('.')) {
      if (!['react', 'react-native', 'expo'].includes(name)) dependencies.add(name);
      return;
    }
    const base = posix.join(posix.dirname(path), name);
    if (base === 'src/previewRefresh' && path === 'src/navigator.js') return;
    const next = [base + '.js', base + '/index.js', base].find(p => p.endsWith('.js') && existsSync(p));
    assert.ok(next, 'Missing native import ' + name + ' in ' + path);
    visit(next);
  }
  walk(program);
}
visit('App.js');
const run = process.env.GITHUB_RUN_NUMBER;
assert.ok(run && process.env.RUNNER_TEMP);
assert.match(run, /^[1-9]\d*$/);
const contents = read('tools/snack/refresh.js').replace('__PREVIEW_RUN__', run);
parse(contents, { sourceType: 'module' });
code['src/previewRefresh.js'] = {type: 'CODE', contents};
writeFileSync(join(process.env.RUNNER_TEMP, 'snack.json'), JSON.stringify({ code, dependencies: [...dependencies] }));
console.log('Checked', Object.keys(code).length, 'preview files and', dependencies.size, 'dependencies.');
