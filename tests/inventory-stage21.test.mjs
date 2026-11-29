import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
test('Etapa 21 disponibiliza alertas de stock mínimo, ruptura e validade', () => {
  assert.match(app, /const lowProducts = data\.products\.filter/);
  assert.match(app, /const outProducts = data\.products\.filter/);
  assert.match(app, /Validade expirada/);
  assert.match(html, /id="inventoryAlertsTable"/);
});
test('Etapa 21 compara vendas dos últimos 30 dias por produto e local', () => {
  assert.match(app, /const cutoff = dateISO\(-30\)/);
  assert.match(app, /inventoryPerformanceTable/);
  assert.match(app, /sale\.locationId === locationId/);
});
test('Etapa 21 grava contagens físicas e diferenças com utilizador e local', () => {
  assert.match(app, /function inventoryCountModal\(\)/);
  assert.match(app, /data\.inventoryCounts\.push\(count\)/);
  assert.match(app, /type:difference > 0 \? 'Entrada inventário' : 'Saída inventário'/);
  assert.match(app, /userId:currentUser\.id/);
  assert.match(app, /'inventoryCounts'/);
  assert.match(html, /id="newInventoryCount"/);
  assert.match(css, /inventory-count-list/);
});
