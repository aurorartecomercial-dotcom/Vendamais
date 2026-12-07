import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const cloud = await readFile(new URL('../cloud.js', import.meta.url), 'utf8');
const sql = await readFile(new URL('../supabase/2026-12-backup-audit-etapa13.sql', import.meta.url), 'utf8');
const doc = await readFile(new URL('../SINCRONIZACAO-AUDITORIA-ETAPA13.md', import.meta.url), 'utf8');

test('Etapa 13: fila de auditoria usa armazenamento separado e limite', () => {
  assert.match(cloud, /PENDING_BACKUP_AUDIT_KEY = 'vendamais_pending_backup_audit_v1'/);
  assert.match(cloud, /function pendingBackupAudit\(\)/);
  assert.match(cloud, /items\.slice\(-500\)/);
});

test('Etapa 13: eventos são enfileirados mesmo sem ligação, com empresa e utilizador', () => {
  const fn = cloud.slice(cloud.indexOf('async function recordBackupAuditEvent'), cloud.indexOf('async function backups'));
  assert.match(fn, /if \(!companyId \|\| !authUserId\)/);
  assert.match(fn, /currentQueueOwner\(\)/);
  assert.match(fn, /queuedAt: payload\.occurred_at/);
  assert.match(fn, /if \(!connected\(\) \|\| navigator\.onLine === false\) return \{ recorded: false, queued: true/);
});

test('Etapa 13: entrega só envia eventos da empresa e sessão actualmente autenticadas', () => {
  const fn = cloud.slice(cloud.indexOf('async function flushPendingBackupAudit'), cloud.indexOf('async function backups'));
  assert.match(fn, /filter\(item => ownsQueueItem\(item\)\)/);
  assert.match(fn, /client\.rpc\('record_vendamais_backup_audit'/);
  assert.match(fn, /delivery_mode: 'offline_queue'/);
});

test('Etapa 13: falhas mantêm fila e aplicam espera progressiva', () => {
  const fn = cloud.slice(cloud.indexOf('async function flushPendingBackupAudit'), cloud.indexOf('async function backups'));
  assert.match(fn, /attempts = Number\(item\.attempts \|\| 0\) \+ 1/);
  assert.match(fn, /nextRetryAt: failure\.retryable \? new Date\(Date\.now\(\) \+ retryDelay\(attempts\)\)/);
  assert.match(fn, /savePendingBackupAudit\(remaining\)/);
});

test('Etapa 13: fila participa no diagnóstico e na tentativa manual', () => {
  assert.match(cloud, /type: 'Auditoria de cópia'/);
  assert.match(cloud, /const auditOk = await flushPendingBackupAudit\(\)/);
  assert.match(cloud, /flushPendingBackupAudit, backups/);
  assert.match(app, /flushPendingBackupAudit\?\.\(\)/);
});

test('Etapa 13: aplicação envia identificador estável e data original', () => {
  assert.match(app, /const auditId = uid\('backup-audit'\)/);
  assert.match(app, /eventId: auditId, occurredAt: auditAt/);
  assert.match(app, /typeof cloud\?\.recordBackupAuditEvent === 'function'/);
});

test('Etapa 13: SQL exige administrador, mantém empresa/actor da sessão e evita duplicados', () => {
  assert.match(sql, /public\.current_company_id\(\)/);
  assert.match(sql, /auth\.uid\(\)/);
  assert.match(sql, /v_role is distinct from 'Administrador'/);
  assert.match(sql, /pg_advisory_xact_lock/);
  assert.match(sql, /client_event_id/);
  assert.match(sql, /delivery_mode/);
  assert.match(sql, /offline_occurred_at/);
  assert.match(sql, /grant execute on function public\.record_vendamais_backup_audit\(jsonb\) to authenticated/);
  assert.doesNotMatch(sql, /p_event\s*->>\s*'company_id'/i);
});

test('Etapa 13: SQL não modifica dados operacionais e documentação alerta que migração não foi aplicada', () => {
  assert.doesNotMatch(sql, /\b(update|delete|truncate)\s+(public\.)?(products|sales_ledger|purchases|stock_movements|cash_sessions)\b/i);
  assert.match(doc, /não foi executado no Supabase real/i);
  assert.match(doc, /Não altera produtos, stock, vendas, compras, tesouraria, caixa ou saldos/i);
});
