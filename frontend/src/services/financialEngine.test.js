import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import viteConfig from '../../vite.config.js';

test('the Vite shared-engine transform preserves the implementation and exports it', async () => {
  const enginePath = fileURLToPath(
    new URL('../../../backend/src/utils/financialEngine.js', import.meta.url),
  );
  const engineSource = await readFile(enginePath, 'utf8');
  const transform = viteConfig.plugins.find(
    (plugin) => plugin.name === 'shared-financial-engine',
  ).transform;

  const transformed = transform(engineSource, enginePath);

  assert.match(transformed, /function classifyTransaction\(/);
  assert.match(transformed, /function calculateFinancials\(/);
  assert.match(transformed, /export default \{/);
  assert.doesNotMatch(transformed, /module\.exports/);
});
