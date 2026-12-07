import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');

test('Etapa 16: classifica presença sem alterar os registos centrais', () => {
  assert.match(app, /function devicePresenceStatus\(device, now = Date\.now\(\)\)/);
  assert.match(app, /age <= 3 \* 60 \* 1000/);
  assert.match(app, /age <= 30 \* 60 \* 1000/);
});

test('Etapa 16: resumo apresenta total, activos e dispositivos com pendências', () => {
  assert.match(app, /Total registado/);
  assert.match(app, /Activos agora/);
  assert.match(app, /Com pendências/);
});

test('Etapa 16: pesquisa cobre utilizador, função, navegador e identificador', () => {
  assert.match(app, /device\.user_name, device\.role, device\.device_label, device\.device_id/);
  assert.match(app, /id="devicePresenceSearch"/);
});

test('Etapa 16: filtros permitem todos, activos, recentes, offline e pendentes', () => {
  for (const value of ['all', 'active', 'recent', 'offline', 'pending']) assert.ok(app.includes(`value="${value}"`));
});

test('Etapa 16: administrador pode actualizar a lista sem fechar o painel', () => {
  assert.match(app, /id="refreshCompanyDevices"/);
  assert.match(app, /await window\.VendaMaisCloud\.companyDevices\(\)/);
  assert.match(app, /Apenas o administrador pode consultar os dispositivos/);
});

test('Etapa 16: filtros e cartões mantêm layout responsivo', () => {
  assert.match(css, /\.device-presence-summary/);
  assert.match(css, /\.device-presence-tools/);
  assert.match(css, /@media\(max-width:520px\)\{\.device-presence-summary/);
});
