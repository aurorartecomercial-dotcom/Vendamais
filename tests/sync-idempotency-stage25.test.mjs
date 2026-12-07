import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../cloud.js', import.meta.url), 'utf8');
function makeStorage(initial = {}) {
  const values = new Map(Object.entries(initial).map(([key, value]) => [key, JSON.stringify(value)]));
  return { getItem: key => values.has(key) ? values.get(key) : null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key), dump: key => values.get(key) };
}
function setup({ online = true, saleRpc = async sale => ({ data: { sale, revision: 2, duplicate: false }, error: null }), initial = {} } = {}) {
  const storage = makeStorage(initial); const calls = [];
  const session = { user: { id: 'user-1' } };
  const profile = { id: 'user-1', company_id: 'company-1', full_name: 'Admin', role: 'admin', active: true };
  const client = {
    auth: { getSession: async () => ({ data: { session }, error: null }), signOut: async () => ({ error: null }) },
    from() { return { select: () => { const query = { eq: () => query, maybeSingle: async () => ({ data: profile, error: null }), single: async () => ({ data: { state: { settings: {}, users: [], products: [] }, revision: 1 }, error: null }), order: async () => ({ data: [], error: null }) }; return query; } }; },
    rpc: async (name, args) => { calls.push({ name, args }); if (name === 'record_vendamais_sale') return saleRpc(args.p_sale); if (name === 'save_vendamais_state') return { data: { revision: 2 }, error: null }; return { data: null, error: null }; },
    channel() { return { on() { return this; }, subscribe() { return this; } }; }, removeChannel() {}
  };
  const window = { supabase: { createClient: () => client }, addEventListener() {} };
  const context = { window, localStorage: storage, navigator: { onLine: online }, setTimeout, clearTimeout, Date, Math, JSON, Promise, Error, RegExp, String, Number, Boolean, Array, Object };
  vm.runInNewContext(source, context, { filename: 'cloud.js' });
  const cloud = window.VendaMaisCloud;
  cloud.setHooks({ getData: () => ({ settings: {}, users: [], products: [], sales: [] }), replaceData() {} });
  return { cloud, calls, storage, context };
}
async function prepare(env) { await env.cloud.configure('https://example.supabase.co', 'anon-key'); await env.cloud.prepare(); }

const sale = { id: 'sale-stable-001', reference: 'VD-001', locationId: 'store-1', status: 'Concluída', items: [{ productId: 'p1', quantity: 1 }] };

test('duas chamadas simultâneas para a mesma venda partilham um único envio', async () => {
  let resolveRpc; let count = 0;
  const env = setup({ saleRpc: async value => { count += 1; await new Promise(resolve => { resolveRpc = resolve; }); return { data: { sale: value, revision: 2, duplicate: false }, error: null }; } });
  await prepare(env);
  const first = env.cloud.recordSale(sale);
  const second = env.cloud.recordSale(sale);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(count, 1);
  resolveRpc();
  const [a, b] = await Promise.all([first, second]);
  assert.equal(a.ok, true); assert.equal(b.ok, true);
  assert.equal(env.calls.filter(call => call.name === 'record_vendamais_sale').length, 1);
});

test('repetir a mesma venda offline não cria duas entradas na fila', async () => {
  const env = setup({ online: false }); await prepare(env);
  const first = await env.cloud.recordSale(sale);
  const second = await env.cloud.recordSale(sale);
  const queued = JSON.parse(env.storage.dump('vendamais_pending_sales_v1'));
  assert.equal(first.queued, true); assert.equal(second.queued, true);
  assert.equal(queued.length, 1);
  assert.equal(queued[0].id, sale.id);
});

test('após falha na tentativa de sincronização, preserva a anotação de erro na fila', async () => {
  const queuedSale = { ...sale, companyId: 'company-1', userId: 'user-1', queuedAt: new Date().toISOString(), attempts: 0, nextRetryAt: null };
  const env = setup({ saleRpc: async () => ({ data: null, error: { message: 'Failed to fetch' } }), initial: { vendamais_pending_sales_v1: [queuedSale] } });
  await prepare(env);
  const result = await env.cloud.flushPendingSales();
  const queued = JSON.parse(env.storage.dump('vendamais_pending_sales_v1'));
  assert.equal(result, false);
  assert.equal(queued.length, 1);
  assert.equal(queued[0].attempts, 1);
  assert.equal(queued[0].failureCategory, 'ligacao');
  assert.ok(queued[0].nextRetryAt);
});

test('a interface bloqueia duplo envio enquanto a venda está a ser registada', () => {
  const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.match(app, /let checkoutSubmitting = false/);
  assert.match(app, /if \(checkoutSubmitting\) return/);
  assert.match(app, /A registar venda…/);
});


test('a função SQL da venda confirma duplicados por empresa e identificador, com bloqueio transaccional', () => {
  const sql = fs.readFileSync(new URL('../supabase/2026-11-financial-integrity.sql', import.meta.url), 'utf8');
  assert.match(sql, /where company_id = v_company_id and sale_id = v_sale ->> 'id'/i);
  assert.match(sql, /for update/i);
  assert.match(sql, /'duplicate', true/i);
});
