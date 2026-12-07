import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { TextEncoder } from 'node:util';

const source = fs.readFileSync(new URL('../cloud.js', import.meta.url), 'utf8');
function storage() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key), dump: key => values.get(key) };
}
function setup({ online = false } = {}) {
  const localStorage = storage(); const calls = [];
  const profile = { id: 'u26', company_id: 'c26', full_name: 'Admin', role: 'admin', active: true };
  const client = {
    auth: { getSession: async () => ({ data: { session: { user: { id: 'u26' } } }, error: null }) },
    from() { return { select() { return { eq() { return { maybeSingle: async () => ({ data: profile, error: null }), single: async () => ({ data: { state: { settings: {}, users: [], products: [] }, revision: 1 }, error: null }), order: async () => ({ data: [], error: null }) }; } }; } }; },
    rpc: async (name, args) => { calls.push({ name, args }); if (name === 'record_vendamais_sale') return { data: { sale: args.p_sale, revision: 2, duplicate: false }, error: null }; return { data: null, error: null }; },
    channel() { return { on() { return this; }, subscribe() { return this; } }; }, removeChannel() {}
  };
  const window = { supabase: { createClient: () => client }, crypto: webcrypto, addEventListener() {} };
  const navigator = { onLine: online };
  const context = { window, localStorage, navigator, TextEncoder, setTimeout, clearTimeout, Date, Math, JSON, Promise, Error, RegExp, String, Number, Boolean, Array, Object, Uint8Array };
  vm.runInNewContext(source, context);
  const cloud = window.VendaMaisCloud;
  cloud.setHooks({ getData: () => ({ settings: {}, users: [], products: [], sales: [] }), replaceData() {} });
  return { cloud, localStorage, calls, navigator };
}
async function prepare(env) { await env.cloud.configure('https://example.supabase.co', 'anon-key'); await env.cloud.prepare(); }
const sampleSale = { id: 'integrity-sale-26', reference: 'VD-026', status: 'Concluída', syncStatus: 'Local', total: 1500, subtotal: 1500, items: [{ productId: 'p1', quantity: 1, price: 1500 }] };

test('a venda colocada offline recebe checksum SHA-256 e é sincronizada se permanecer intacta', async () => {
  const env = setup({ online: false }); await prepare(env);
  await env.cloud.recordSale(sampleSale);
  const queued = JSON.parse(env.localStorage.dump('vendamais_pending_sales_v1'));
  assert.match(queued[0].integrity.checksum, /^sha256:[a-f0-9]{64}$/);
  env.navigator.onLine = true;
  const result = await env.cloud.flushPendingSales();
  assert.equal(result, true);
  assert.equal(env.calls.filter(call => call.name === 'record_vendamais_sale').length, 1);
  assert.equal(JSON.parse(env.localStorage.dump('vendamais_pending_sales_v1')).length, 0);
});

test('venda alterada depois de entrar na fila é preservada e bloqueada sem envio ao servidor', async () => {
  const env = setup({ online: false }); await prepare(env);
  await env.cloud.recordSale(sampleSale);
  const queued = JSON.parse(env.localStorage.dump('vendamais_pending_sales_v1'));
  queued[0].total = 9999;
  env.localStorage.setItem('vendamais_pending_sales_v1', JSON.stringify(queued));
  env.navigator.onLine = true;
  const result = await env.cloud.flushPendingSales();
  const preserved = JSON.parse(env.localStorage.dump('vendamais_pending_sales_v1'));
  assert.equal(result, false);
  assert.equal(env.calls.filter(call => call.name === 'record_vendamais_sale').length, 0);
  assert.equal(preserved.length, 1);
  assert.equal(preserved[0].retryable, false);
  assert.equal(preserved[0].failureCategory, 'integridade');
  assert.equal(env.cloud.diagnosticReport().integrityIssues, 1);
});

test('vendas antigas sem checksum continuam elegíveis para sincronização', async () => {
  const env = setup({ online: true }); await prepare(env);
  const legacy = { ...sampleSale, companyId: 'c26', userId: 'u26', queuedAt: new Date().toISOString(), attempts: 0 };
  env.localStorage.setItem('vendamais_pending_sales_v1', JSON.stringify([legacy]));
  const result = await env.cloud.flushPendingSales();
  assert.equal(result, true);
  assert.equal(env.calls.filter(call => call.name === 'record_vendamais_sale').length, 1);
});
