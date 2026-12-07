import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');

test('Etapa 17: exportação CSV usa os mesmos filtros da lista de dispositivos', () => {
  assert.match(app, /function filteredDevicePresence\(devices, filter = 'all', search = ''/);
  assert.match(app, /function exportCompanyDevicesCsv\(devices, filter = 'all', search = ''\)/);
  assert.match(app, /filteredDevicePresence\(devices, filter, search\)/);
  assert.match(app, /id="exportCompanyDevicesCsv"/);
});

test('Etapa 17: CSV contém os campos operacionais essenciais sem dados comerciais', () => {
  for (const field of ['Utilizador', 'Função', 'Dispositivo', 'Identificador', 'Estado', 'Operações pendentes', 'Último contacto', 'Última sincronização confirmada']) {
    assert.ok(app.includes(field), `Campo CSV em falta: ${field}`);
  }
  assert.doesNotMatch(app.slice(app.indexOf('function exportCompanyDevicesCsv'), app.indexOf('function companyDevicesMarkup')), /password|token|secret|sale|stock|amount/i);
});

test('Etapa 17: exportação protege células CSV contra fórmulas e caracteres de controlo', () => {
  const fn = app.slice(app.indexOf('function exportCompanyDevicesCsv'), app.indexOf('function companyDevicesMarkup'));
  assert.match(fn, /replace\(\/\[\\r\\n\]\+\/g/);
  assert.match(fn, /\^\[\\s\]\*\[=\+@\\-\]/);
  assert.match(fn, /replace\(\/"\/g, '""'\)/);
});

test('Etapa 17: exportação é iniciada pelo administrador dentro do painel existente', () => {
  assert.match(app, /if \(!isAdministrator\(\)\) return notify\('Apenas o administrador pode consultar os dispositivos/);
  assert.match(app, /exportCompanyDevicesCsv\(devices, filter, search\)/);
  assert.match(app, /vendamais-dispositivos-/);
});
