import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDirectory = dirname(fileURLToPath(import.meta.url));
const sharedEnginePath = resolve(
  frontendDirectory,
  '../backend/src/utils/financialEngine.js',
).replaceAll('\\', '/');

function sharedFinancialEnginePlugin() {
  return {
    name: 'shared-financial-engine',
    enforce: 'pre',
    transform(code, id) {
      const modulePath = id.split('?')[0].replaceAll('\\', '/');
      if (modulePath !== sharedEnginePath) return null;

      const exportsMatch = code.match(/module\.exports\s*=\s*\{([\s\S]*)\};\s*$/);
      if (!exportsMatch) {
        throw new Error('Unable to transform the shared financial engine exports for Vite.');
      }

      // Keep the engine implementation and replace only its CommonJS export block.
      return code.replace(exportsMatch[0], `export default {${exportsMatch[1]}};`);
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [sharedFinancialEnginePlugin(), react()],
  server: {
    port: 3000,
    host: 'localhost',
  },
});
