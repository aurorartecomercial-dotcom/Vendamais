import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const cloud = await readFile(new URL('../cloud.js', import.meta.url), 'utf8');
const sql = await readFile(new URL('../supabase/2026-12-backup-audit-etapa12.sql', import.meta.url), 'utf8');

test('Etapa 12: eventos de cópias são enviados ao Supabase sem interromper o registo local', () => {
  assert.match(app, /localStorage\.setItem\(BACKUP_AUDIT_KEY/);
  assert.match(app, /cloud\.recordBackupAuditEvent\([\s\S]*?\.catch\(error => console\.warn/);
});

test('Etapa 12: cliente usa RPC específica e envia apenas metadados resumidos', () => {
  assert.match(cloud, /async function recordBackupAuditEvent\(event\)/);
  assert.match(cloud, /client\.rpc\('record_vendamais_backup_audit'/);
  const fn = cloud.slice(cloud.indexOf('async function recordBackupAuditEvent'), cloud.indexOf('async function backups'));
  assert.match(fn, /action:[\s\S]*outcome:[\s\S]*backup_id:[\s\S]*detail:/);
  assert.doesNotMatch(fn, /event\?\.(?:state|sales|products)|PIN|password/i);
});

test('Etapa 12: migração deriva empresa e operador da sessão autenticada', () => {
  assert.match(sql, /public\.current_company_id\(\)/);
  assert.match(sql, /auth\.uid\(\)/);
  assert.doesNotMatch(sql, /p_event\s*->>\s*'company_id'/i);
});

test('Etapa 12: apenas administrador activo pode escrever na auditoria central', () => {
  assert.match(sql, /v_role is distinct from 'Administrador'/);
  assert.match(sql, /active = true/);
  assert.match(sql, /grant execute on function public\.record_vendamais_backup_audit\(jsonb\) to authenticated/);
  assert.match(sql, /revoke all on function public\.record_vendamais_backup_audit\(jsonb\) from anon/);
});

test('Etapa 12: função limita operações e resultados aceites', () => {
  for (const action of ['Análise de cópia automática', 'Descarga de cópia automática', 'Recuperação de cópia automática', 'Restauro de ficheiro', 'Análise de cópia online', 'Descarga de cópia online']) assert.ok(sql.includes(action));
  assert.match(sql, /'success', 'failure', 'cancelled', 'started'/);
});

test('Etapa 12: eventos centrais são identificados como backup_recovery', () => {
  assert.match(sql, /'backup_recovery'/);
  assert.match(app, /row\.entity_type === 'backup_recovery'/);
});

test('Etapa 12: o ecrã combina eventos centrais com o histórico local e informa se a consulta falhar', () => {
  assert.match(app, /cloud\.auditEvents\(\)\.then\(events/);
  assert.match(app, /O histórico local deste navegador continua preservado/);
  assert.match(app, /histórico local permanece disponível/);
});

test('Etapa 12: migração é aditiva e não modifica tabelas operacionais', () => {
  assert.match(sql, /create or replace function public\.record_vendamais_backup_audit/);
  assert.doesNotMatch(sql, /\b(update|delete|truncate)\s+(public\.)?(products|sales_ledger|purchases|stock_movements|cash_sessions)\b/i);
});
