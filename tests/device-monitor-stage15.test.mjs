import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const cloud = await readFile(new URL('../cloud.js', import.meta.url), 'utf8');
const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');
const sql = await readFile(new URL('../supabase/2026-12-device-monitor-etapa15.sql', import.meta.url), 'utf8');

test('Etapa 15: dispositivo tem identificador persistente e rótulo sem guardar fingerprint', () => {
  assert.match(cloud, /function deviceId\(\)/);
  assert.match(cloud, /function deviceLabel\(\)/);
  assert.match(cloud, /Google Chrome|Microsoft Edge/);
  assert.doesNotMatch(cloud, /canvas\.toDataURL|hardwareConcurrency|deviceMemory/);
});

test('Etapa 15: presença central envia contagem pendente e confirmação de sincronização', () => {
  assert.match(cloud, /register_vendamais_device_heartbeat/);
  assert.match(cloud, /p_pending_count: queueDiagnostics\(\)\.length/);
  assert.match(cloud, /p_sync_confirmed: Boolean\(syncConfirmed && queueDiagnostics\(\)\.length === 0\)/);
  assert.match(cloud, /setInterval\(\(\) => \{ if \(connected\(\)/);
});

test('Etapa 15: heartbeat falhado não interrompe operações comerciais', () => {
  const fn = cloud.slice(cloud.indexOf('async function registerDeviceHeartbeat'), cloud.indexOf('async function companyDevices'));
  assert.match(fn, /catch \(error\)/);
  assert.match(fn, /return false/);
});

test('Etapa 15: consulta central de dispositivos usa RPC próprio', () => {
  assert.match(cloud, /async function companyDevices\(\)/);
  assert.match(cloud, /client\.rpc\('list_vendamais_devices'/);
  assert.match(cloud, /companyDevices, registerDeviceHeartbeat/);
});

test('Etapa 15: painel só mostra a consulta central ao administrador com sessão online', () => {
  assert.match(app, /if \(!isAdministrator\(\)\) return notify\('Apenas o administrador pode consultar os dispositivos/);
  assert.match(app, /viewCompanyDevices/);
  assert.match(html, /id="viewCompanyDevices"[^>]*hidden/);
});

test('Etapa 15: painel apresenta estado, loja, pendentes, último contacto e sincronização', () => {
  assert.match(app, /device\.last_seen_at/);
  assert.match(app, /device\.last_sync_at/);
  assert.match(app, /device\.pending_count/);
  assert.match(app, /device\.device_id/);
});

test('Etapa 15: SQL deriva o utilizador da sessão autenticada e valida perfil activo', () => {
  assert.doesNotMatch(sql.replace(/^--.*$/gm, ''), /public\.companies|company_id|current_company_id|location_id|full_name|\bactive\b/);
  assert.match(sql, /auth\.uid\(\)/);
  assert.match(sql, /p\.id = v_user_id and coalesce\(p\.ativo, true\) = true/);
  assert.match(sql, /public\.is_admin\(\)/);
});

test('Etapa 15: tabela é isolada por utilizador e sem acesso directo pelo navegador', () => {
  assert.match(sql, /unique \(user_id, device_id\)/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /revoke all on public\.vendamais_device_presence from anon, authenticated/);
  assert.match(sql, /grant execute on function public\.list_vendamais_devices\(\) to authenticated/);
});

test('Etapa 15: o painel adapta os cartões a telemóveis', () => {
  assert.match(css, /\.device-presence-card/);
  assert.match(css, /@media\(max-width:520px\)\{\.device-presence-head/);
});
