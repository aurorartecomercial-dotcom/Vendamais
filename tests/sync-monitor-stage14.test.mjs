import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const cloud = await readFile(new URL('../cloud.js', import.meta.url), 'utf8');
const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');

test('Etapa 14: painel separa auditorias pendentes, enviadas e data do último envio central', () => {
  assert.match(cloud, /audit: \{ pending: auditPending\.length, sentCount:/);
  assert.match(cloud, /vendamais_backup_audit_last_sent_v1/);
  assert.match(cloud, /vendamais_backup_audit_sent_count_v1/);
  assert.match(html, /id="syncAuditPendingValue"/);
  assert.match(html, /id="syncAuditSentValue"/);
  assert.match(html, /id="syncAuditLastValue"/);
});

test('Etapa 14: envio confirmado só é contado depois da resposta sem erro do Supabase', () => {
  const flush = cloud.slice(cloud.indexOf('async function flushPendingBackupAudit'), cloud.indexOf('async function backups'));
  assert.ok(flush.indexOf('if (error) throw error;') < flush.indexOf('vendamais_backup_audit_sent_count_v1'));
  assert.match(flush, /vendamais_backup_audit_last_sent_v1/);
});

test('Etapa 14: falhas mostram erro e preservam o evento na fila com tentativas e nova tentativa', () => {
  const flush = cloud.slice(cloud.indexOf('async function flushPendingBackupAudit'), cloud.indexOf('async function backups'));
  assert.match(flush, /vendamais_backup_audit_last_error_v1/);
  assert.match(flush, /remaining\.push\(\{ \.\.\.item, attempts, lastError: message/);
  assert.match(app, /Última falha no envio da auditoria:/);
});

test('Etapa 14: os indicadores são actualizados quando a fila muda', () => {
  assert.match(cloud, /hooks\.onPending\?\.\(pendingCount\(\)\)/);
  assert.match(app, /onPending: \(\) => updateCloudUi\(\)/);
});

test('Etapa 14: o painel identifica que o contador de enviados pertence a este dispositivo', () => {
  assert.match(html, /Auditorias enviadas neste dispositivo/);
  assert.match(app, /overview\.audit\?\.sentCount/);
});

test('Etapa 14: painel mantém adaptação a ecrãs pequenos', () => {
  assert.match(css, /\.sync-audit-metrics/);
  assert.match(css, /@media\(max-width:520px\)\{\.sync-audit-metrics/);
});

test('Etapa 14: falha ao guardar métricas locais não bloqueia o envio confirmado', () => {
  assert.match(cloud, /function saveAuditMetric\(key, value\)[\s\S]*?métricas nunca podem bloquear a entrega/);
  assert.match(cloud, /function clearAuditMetric\(key\)[\s\S]*?métricas são auxiliares/);
});
