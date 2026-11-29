import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
test('Etapa 26 disponibiliza módulo e ecrã de activos', () => {
  assert.match(app, /id: 'assets'.*entryView: 'assets'/);
  assert.match(app, /if \(view === 'assets'\) renderAssets\(\)/);
  assert.match(html, /id="assetsView"/);
  assert.match(html, /data-view="assets"/);
});
test('Activos e manutenções são persistidos por local', () => {
  assert.match(app, /'assets', 'assetMaintenance'/);
  assert.match(app, /data\.assets\.push\(item\)/);
  assert.match(app, /data\.assetMaintenance\.push\(record\)/);
  assert.match(app, /locationId: currentLocationId\(\)/);
});
test('Gestão de activos inclui estados, garantias e histórico de manutenção', () => {
  for (const status of ['Activo', 'Em manutenção', 'Inactivo', 'Alienado']) assert.ok(app.includes(status));
  assert.match(app, /warrantyEnd/);
  assert.match(app, /data\.assetMaintenance/);
  assert.match(html, /Histórico de manutenção/);
});
test('Custos de aquisição e manutenção não criam lançamentos automáticos', () => {
  assert.match(app, /não movimenta automaticamente o caixa nem as despesas/i);
  assert.match(html, /valores dos activos e custos de manutenção são informativos/i);
});
