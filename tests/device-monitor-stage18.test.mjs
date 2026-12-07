import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');

test('Etapa 18: diagnóstico identifica dispositivos sem contacto há mais de 30 minutos', () => {
  assert.match(app, /function deviceHealthAlerts\(devices, now = Date\.now\(\)\)/);
  assert.match(app, /presence\.key === 'offline'/);
  assert.match(app, /Sem contacto há mais de 30 minutos/);
});

test('Etapa 18: operações pendentes geram alerta crítico e sincronização antiga gera aviso', () => {
  const fn = app.slice(app.indexOf('function deviceHealthAlerts('), app.indexOf('function deviceHealthAlertsMarkup('));
  assert.match(fn, /severity: 'critical', key: 'pending'/);
  assert.match(fn, /pending > 0 && \(!Number\.isFinite\(lastSync\) \|\| now - lastSync > 30 \* 60 \* 1000\)/);
});

test('Etapa 18: painel mostra alertas sem expor dados comerciais', () => {
  assert.match(app, /deviceHealthAlertsMarkup\(devices, now\)/);
  const fn = app.slice(app.indexOf('function deviceHealthAlertsMarkup('), app.indexOf('function companyDevicesMarkup('));
  assert.match(fn, /aria-live="polite"/);
  assert.doesNotMatch(fn, /password|token|secret|sale|stock|amount/i);
});

test('Etapa 18: estilos de alertas são responsivos', () => {
  assert.match(css, /\.device-health-panel/);
  assert.match(css, /@media\(max-width:520px\)\{\.device-health-heading/);
});
