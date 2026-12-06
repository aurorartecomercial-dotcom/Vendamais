import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../cloud.js', import.meta.url), 'utf8');

function createStorage() {
  const values = new Map();
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
    dump: key => values.get(key)
  };
}

function createEnvironment({ companyId = 'company-A', userId = 'user-A', conflict = false, rpcError = null, storage = createStorage() } = {}) {
  const calls = [];
  const session = { user: { id: userId } };
  const profile = { id: userId, company_id: companyId, full_name: 'Utilizador', role: 'admin', active: true };
  const client = {
    auth: {
      getSession: async () => ({ data: { session }, error: null }),
      signOut: async () => ({ error: null })
    },
    from(table) {
      return {
        select() {
          return {
            eq() {
              return {
                maybeSingle: async () => ({ data: profile, error: null }),
                single: async () => table === 'business_snapshots'
                  ? { data: { state: { settings: { company: 'Empresa remota' }, users: [], products: [] }, revision: 1 }, error: null }
                  : { data: null, error: null },
                order: async () => ({ data: [], error: null })
              };
            }
          };
        },
        update() { return { eq() { return { eq: async () => ({ error: null }) }; } }; }
      };
    },
    rpc: async (name, args) => {
      calls.push({ name, args });
      if (name === 'save_vendamais_state') return rpcError ? { data: null, error: rpcError } : { data: { revision: conflict ? null : 2 }, error: null };
      return { data: null, error: null };
    },
    channel() { return { on() { return this; }, subscribe() { return this; } }; },
    removeChannel() {}
  };
  const window = { supabase: { createClient: () => client } };
  const context = {
    window,
    localStorage: storage,
    navigator: { onLine: false },
    setTimeout,
    clearTimeout,
    Date,
    Math,
    JSON,
    Promise,
    Error,
    RegExp,
    String,
    Number,
    Boolean,
    Array,
    Object
  };
  vm.runInNewContext(source, context, { filename: 'cloud.js' });
  const cloud = window.VendaMaisCloud;
  let currentData = { settings: { company: 'Empresa A', activeLocationId: 'store-A' }, users: [{ id: 'local-1', pin: '1234', name: 'Operador' }], products: [{ id: 'p1', stock: 5 }], sales: [{ id: 'sale-local' }] };
  cloud.setHooks({ getData: () => currentData, replaceData: () => {} });
  return { cloud, calls, storage, context, setData: value => { currentData = value; } };
}

async function connect(env) {
  await env.cloud.configure('https://example.supabase.co', 'public-anon-key');
  await env.cloud.prepare();
}

test('guarda alterações gerais offline numa fila identificada por empresa e utilizador', async () => {
  const env = createEnvironment();
  await connect(env);
  env.cloud.scheduleSave({ settings: { company: 'Empresa A' }, users: [{ id: 'u1', pin: '9999' }], products: [{ id: 'p1' }], sales: [{ id: 's1' }] });
  const queued = JSON.parse(env.storage.dump('vendamais_pending_state_changes_v1'));
  assert.equal(queued.length, 1);
  assert.equal(queued[0].companyId, 'company-A');
  assert.equal(queued[0].userId, 'user-A');
  assert.equal(queued[0].state.sales.length, 0);
  assert.equal('pin' in queued[0].state.users[0], false);
  assert.equal(env.calls.some(call => call.name === 'save_vendamais_state'), false);
});

test('não envia a fila de uma empresa quando outra empresa inicia sessão no mesmo navegador', async () => {
  const storage = createStorage();
  const companyA = createEnvironment({ companyId: 'company-A', userId: 'user-A', storage });
  await connect(companyA);
  companyA.cloud.scheduleSave({ settings: { company: 'A' }, users: [], products: [], sales: [] });
  await companyA.cloud.signOut();

  const companyB = createEnvironment({ companyId: 'company-B', userId: 'user-B', storage });
  await connect(companyB);
  companyB.context.navigator.onLine = true;
  const result = await companyB.cloud.flushPendingState();
  assert.equal(result, true);
  assert.equal(companyB.calls.some(call => call.name === 'save_vendamais_state'), false);
  const queued = JSON.parse(storage.dump('vendamais_pending_state_changes_v1'));
  assert.equal(queued.length, 1);
  assert.equal(queued[0].companyId, 'company-A');
});

test('preserva a fila local quando a revisão remota mudou e existe conflito', async () => {
  const env = createEnvironment({ conflict: true });
  await connect(env);
  env.cloud.scheduleSave({ settings: { company: 'Empresa A' }, users: [], products: [], sales: [] });
  env.context.navigator.onLine = true;
  const synced = await env.cloud.flushPendingState();
  assert.equal(synced, false);
  const queued = JSON.parse(env.storage.dump('vendamais_pending_state_changes_v1'));
  assert.equal(queued.length, 1);
  assert.match(env.cloud.status().message, /conflito/i);
});

test('regista as duas versões quando duas lojas alteram a mesma revisão', async () => {
  const env = createEnvironment({ conflict: true });
  await connect(env);
  env.setData({ settings: { company: 'Versão local' }, users: [], products: [{ id: 'local' }], sales: [] });
  env.cloud.scheduleSave();
  env.context.navigator.onLine = true;
  await new Promise(resolve => setTimeout(resolve, 730));
  const conflict = env.cloud.syncConflict();
  assert.ok(conflict);
  assert.equal(conflict.companyId, 'company-A');
  assert.equal(conflict.userId, 'user-A');
  assert.equal(conflict.remoteRevision, 1);
  assert.equal(conflict.localState.settings.company, 'Versão local');
  assert.equal(conflict.remoteState.settings.company, 'Empresa remota');
  assert.equal(conflict.resolutionRequired, true);
});

test('não repete automaticamente uma gravação com conflito já identificado', async () => {
  const env = createEnvironment({ conflict: true });
  await connect(env);
  env.setData({ settings: { company: 'Local' }, users: [], products: [], sales: [] });
  env.cloud.scheduleSave();
  env.context.navigator.onLine = true;
  await new Promise(resolve => setTimeout(resolve, 730));
  const before = env.calls.filter(call => call.name === 'save_vendamais_state').length;
  const result = await env.cloud.flushPendingState();
  const after = env.calls.filter(call => call.name === 'save_vendamais_state').length;
  assert.equal(result, false);
  assert.equal(after, before);
  assert.equal(env.cloud.status().kind, 'conflict');
});


test('expõe diagnóstico das operações pendentes sem revelar os dados comerciais', async () => {
  const env = createEnvironment({ rpcError: { message: 'Falha temporária de rede' } });
  await connect(env);
  env.setData({ settings: { company: 'Empresa A' }, users: [], products: [{ id: 'produto-secreto' }], sales: [] });
  env.cloud.scheduleSave();
  env.context.navigator.onLine = true;
  await env.cloud.flushPendingState();
  const operations = env.cloud.pendingOperations();
  assert.equal(operations.length, 1);
  assert.equal(operations[0].type, 'Dados gerais');
  assert.equal(operations[0].attempts, 1);
  assert.match(operations[0].lastError, /Falha temporária/);
  assert.equal(JSON.stringify(operations).includes('produto-secreto'), false);
});

test('permite repetir manualmente uma operação pendente e remove-a após confirmação', async () => {
  const env = createEnvironment();
  await connect(env);
  env.setData({ settings: { company: 'Empresa A' }, users: [], products: [], sales: [] });
  env.cloud.scheduleSave();
  env.context.navigator.onLine = true;
  const result = await env.cloud.retryPendingOperations();
  assert.equal(result.ok, true);
  assert.equal(result.pending, 0);
  assert.equal(env.cloud.pendingOperations().length, 0);
});

test('painel de monitorização apresenta ligação, dispositivo e última sincronização confirmada', async () => {
  const env = createEnvironment();
  await connect(env);
  const first = env.cloud.syncOverview();
  const second = env.cloud.syncOverview();
  assert.equal(first.connected, true);
  assert.equal(first.status, 'online');
  assert.ok(first.lastSuccessfulSync);
  assert.equal(first.deviceId, second.deviceId);
  assert.ok(first.history.length > 0);
  assert.equal(first.history[0].companyId, undefined);
});

test('painel apresenta apenas operações pendentes da empresa e utilizador activos', async () => {
  const env = createEnvironment();
  await connect(env);
  env.cloud.scheduleSave({ settings: { company: 'Empresa A' }, users: [], products: [], sales: [] });
  const overview = env.cloud.syncOverview();
  assert.equal(overview.pending.length, 1);
  assert.equal(overview.pending[0].type, 'Dados gerais');
  assert.equal(overview.conflict, null);
  assert.equal(JSON.stringify(overview).includes('products'), false);
});
