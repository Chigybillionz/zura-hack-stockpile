import test from 'node:test';
import assert from 'node:assert/strict';
import { API_BASE_URL, normalizeApiBaseUrl } from './config.js';

test('normalizes configured API hosts to a single trailing /api segment', () => {
  assert.equal(normalizeApiBaseUrl('https://api.example.test/'), 'https://api.example.test/api');
  assert.equal(
    normalizeApiBaseUrl('https://api.example.test/api///'),
    'https://api.example.test/api',
  );
  assert.equal(API_BASE_URL, normalizeApiBaseUrl(API_BASE_URL));
});
