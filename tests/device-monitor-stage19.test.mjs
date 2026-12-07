import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');

test('Etapa 19: histórico local guarda eventos detectados e resolvidos com limite', () => {
  assert.match(app, /const DEVICE_INCIDENTS_KEY = 'vendamais_device_incidents_v1'/);
  assert.match(app, /function recordDeviceIncidentChanges\(devices, now = Date\.now\(\)\)/);
  assert.match(app, /event: 'opened'/);
  assert.match(app, /event: 'resolved'/);
  assert.match(app, /events\.slice\(0, DEVICE_INCIDENTS_LIMIT\)/);
});

test('Etapa 19: incidentes são registados após consulta inicial e actualização', () => {
  assert.ok((app.match(/recordDeviceIncidentChanges\(devices\)/g) || []).length >= 2);
  assert.match(app, /id="showDeviceIncidentHistory"/);
  assert.match(app, /deviceIncidentHistoryModal\(\)/);
});

test('Etapa 19: histórico exige administrador e informa que é local', () => {
  const fn = app.slice(app.indexOf('function deviceIncidentHistoryModal('), app.indexOf('function deviceHealthAlertsMarkup('));
  assert.match(fn, /if \(!isAdministrator\(\)\)/);
  assert.match(app, /Histórico local deste navegador/);
  assert.match(app, /Não é um registo central/);
});

test('Etapa 19: histórico apresenta data, dispositivo, utilizador e estado', () => {
  assert.match(app, /occurredAt/);
  assert.match(app, /Detectado/);
  assert.match(app, /Resolvido/);
  assert.match(app, /escapeHtml\(item\.device/);
  assert.match(css, /\.device-incident-list/);
  assert.match(css, /\.device-incident-row\.resolved/);
});
