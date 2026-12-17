import assert from 'node:assert/strict';
import test from 'node:test';
import english from './en.js';
import pidgin from './pidgin.js';
import efik from './efik.js';
import yoruba from './yoruba.js';
import igbo from './igbo.js';
import hausa from './hausa.js';

const englishKeys = Object.keys(english).sort();

test('every translation language has the same keys as English', () => {
  for (const [language, translations] of Object.entries({ pidgin, efik, yoruba, igbo, hausa })) {
    assert.deepEqual(Object.keys(translations).sort(), englishKeys, `${language} key mismatch`);
  }
});
