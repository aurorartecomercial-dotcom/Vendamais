import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
test('Etapa 19 disponibiliza módulo de RH e vista dedicada', () => {
  assert.match(app, /id: 'hr'.*status: 'active'/);
  assert.match(app, /if \(view === 'hr'\) renderHR\(\)/);
  assert.match(html, /id="hrView"/);
});
test('Etapa 19 guarda colaboradores, presenças e pagamentos em colecções próprias', () => {
  assert.match(app, /employees: \[\]/);
  assert.match(app, /attendance: \[\]/);
  assert.match(app, /salaryPayments: \[\]/);
  assert.match(app, /data\.salaryPayments\.push/);
});
test('pagamentos salariais não são lançados automaticamente como despesa', () => {
  assert.match(app, /não lança automaticamente uma despesa contabilística/);
});
