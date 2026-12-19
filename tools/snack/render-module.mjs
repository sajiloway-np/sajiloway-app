// Exercise the actual app modules in Node, replacing only the device boundary
// and injected dependencies. Fail when a test forgot to supply an import.
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import ts from 'typescript';

const compiled = new Map();
export function loadModule(file, mocks) {
  if (!compiled.has(file)) {
    const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
      fileName: file.replace(/\.js$/, '.jsx'),
      compilerOptions: {
        allowJs: true, jsx: ts.JsxEmit.React, esModuleInterop: true,
        target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
      },
    });
    compiled.set(file, new Function('require', 'exports', outputText));
  }
  const exports = {};
  compiled.get(file)(name => {
    assert.ok(Object.hasOwn(mocks, name), file + ' needs a mock for ' + name);
    return mocks[name];
  }, exports);
  return exports;
}
