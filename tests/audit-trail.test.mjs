import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const cloud = await readFile(new URL('../cloud.js', import.meta.url), 'utf8');
const migration = await readFile(new URL('../supabase/2026-11-audit-trail-etapa18.sql', import.meta.url), 'utf8');

test('auditoria local guarda contexto de utilizador, loja e evento', () => {
  assert.match(app, /userName: currentUser\?\.name/);
  assert.match(app, /locationId: metadata\.locationId \|\| currentLocationId\(\)/);
  assert.match(app, /eventData: metadata\.eventData \|\| \{\}/);
});

test('correcção de despesa guarda valores anteriores e posteriores', () => {
  assert.match(app, /entityType: 'expense', entityId: expense\.id/);
  assert.match(app, /before: \{ amount: oldAmount/);
  assert.match(app, /after: \{ amount: nextAmount/);
});

test('auditoria oferece pesquisa, filtros e exportação CSV', () => {
  assert.match(app, /id="auditSearch"/);
  assert.match(app, /id="auditType"/);
  assert.match(app, /id="auditFrom"/);
  assert.match(app, /id="auditTo"/);
  assert.match(app, /id="exportAuditCsv"/);
});

test('cliente consulta metadados estruturados da auditoria central', () => {
  assert.match(cloud, /event_data, entity_type, entity_id, location_id, severity/);
});

test('migração central é aditiva e bloqueia mutações directas comuns', () => {
  assert.match(migration, /add column if not exists entity_type/);
  assert.match(migration, /revoke update, delete, truncate on public\.audit_events from anon, authenticated/i);
  assert.match(migration, /create or replace function public\.save_vendamais_state/);
});
