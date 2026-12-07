import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');
test('Etapa 20: painel calcula indicadores com dados devolvidos pelo monitor', () => {
  assert.match(app, /pendingOperations = enriched\.reduce/);
  assert.match(app, /synced24h = enriched\.filter/);
  assert.match(app, /withoutConfirmedSync = enriched\.filter/);
  assert.match(app, /Desempenho da sincronização/);
});
test('Etapa 20: indicadores não se apresentam como taxa histórica de sucesso', () => {
  assert.match(app, /não representam uma taxa histórica de sucesso/);
  assert.match(app, /Sincronizados nas últimas 24 h/);
  assert.match(app, /Operações pendentes/);
});
test('Etapa 20: painel adapta-se a ecrãs pequenos', () => {
  assert.match(css, /\.device-performance-grid/);
  assert.match(css, /@media\(max-width:520px\)\{\.device-performance-grid/);
});
