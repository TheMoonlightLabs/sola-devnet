import assert from 'node:assert/strict';
import worker from './worker.js';

const healthRes = await worker.fetch(new Request('https://example.com/health'));
assert.equal(healthRes.status, 200);
const health = await healthRes.json();
assert.equal(health.ok, true);
assert.equal(health.cluster, 'solana-devnet');
assert.equal(health.treasury_pubkey, '8juYV1utnBHYTXTaLE3efWHdaSMmZN4qtqxjA9f63FZW');

const grantsRes = await worker.fetch(new Request('https://example.com/api/grants'));
assert.equal(grantsRes.status, 200);
const grants = await grantsRes.json();
assert.equal(grants.ok, true);
assert.ok(grants.grants.length >= 5);

const badTxRes = await worker.fetch(new Request('https://example.com/api/verify-tx?sig=short'));
assert.equal(badTxRes.status, 400);

console.log('ALL TESTS PASSED (3/3)');
