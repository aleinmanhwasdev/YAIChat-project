import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { realpathSync } from 'node:fs';

const require = createRequire(import.meta.url);
const tsRequire = createRequire(realpathSync(require.resolve('typescript-eslint')));
const eslintRequire = createRequire(realpathSync(require.resolve('eslint')));
const parents = [
  ['eslint', eslintRequire],
  ['@eslint/config-array', createRequire(realpathSync(eslintRequire.resolve('@eslint/config-array')))],
  ['@typescript-eslint/typescript-estree', createRequire(realpathSync(tsRequire.resolve('@typescript-eslint/typescript-estree')))],
];
// Exercise the APIs/options actually consumed by the three parents, including Windows paths.
const cases = [
  ['src/screens/Chat.tsx', '**/*.{ts,tsx}', {}, true],
  ['tests/unit/provider.test.ts', 'src/**', {}, false],
  ['.fixture.ts', '*.ts', {dot:true}, true],
  ['.fixture.ts', '*.ts', {}, false],
  ['src/domain/models.ts', 'src/!(screens)/*.ts', {}, true],
  ['src/App.tsx', 'src/[A-Z]*.tsx', {}, true],
  ['SRC/App.tsx', 'src/*.tsx', {nocase:true}, true],
  ['src/App.tsx', '!src/**', {}, false],
  ['src\\screens\\Chat.tsx', 'src/**/*.tsx', {platform:'win32',windowsPathsNoEscape:true}, true],
];
let checks = 0;
for (const [parent, parentRequire] of parents) {
  const {version} = parentRequire('minimatch/package.json');
  assert.equal(version, '11.0.1');
  const {minimatch, Minimatch} = parentRequire('minimatch');
  for (const [path, pattern, options, expected] of cases) {
    assert.equal(minimatch(path, pattern, options), expected, `${parent}: ${path} / ${pattern}`);
    const matcher = new Minimatch(pattern, options);
    assert.equal(matcher.match(path), expected);
    assert.ok(Array.isArray(matcher.set));
    checks += 3;
  }
  console.log(`PASS ${parent}: resolved ${version}, matching APIs/options compatible`);
}
console.log(`${checks} compatibility assertions; no unbounded DoS payloads executed`);
