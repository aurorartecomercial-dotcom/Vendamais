import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');

 test('Etapa 11: histórico de auditoria separado dos dados comerciais e limitado a 200 eventos', () => {
  assert.match(app, /vendamais_backup_recovery_audit_v1/);
  assert.match(app, /const BACKUP_AUDIT_LIMIT = 200/);
  assert.match(app, /localStorage\.setItem\(BACKUP_AUDIT_KEY/);
 });

test('Etapa 11: cada evento regista data, empresa, operador, função, acção, resultado e cópia', () => {
  for (const field of ['at:', 'company:', 'actor:', 'actorRole:', 'actorId:', 'action:', 'outcome:', 'backupId:']) assert.ok(app.includes(field), `Campo em falta: ${field}`);
});

test('Etapa 11: histórico só pode ser consultado por administrador e é apresentado no ecrã de cópias', () => {
  assert.match(app, /function backupAuditHistoryModal\(\)[\s\S]*?isAdministrator\(\)/);
  assert.match(app, /data-backup-audit-history/);
  assert.match(app, /backupAuditHistoryModal\(\)/);
});

test('Etapa 11: análise e descarga de cópias locais e online ficam auditadas', () => {
  for (const action of ['Análise de cópia automática', 'Descarga de cópia automática', 'Análise de cópia online', 'Descarga de cópia online', 'Restauro de ficheiro']) assert.ok(app.includes(action));
});

test('Etapa 11: recuperação regista início, sucesso, falha e cancelamento com operador original', () => {
  assert.match(app, /let recoveryActor = currentUser/);
  assert.match(app, /'started', day,[\s\S]*?recoveryActor/);
  assert.match(app, /'success', day,[\s\S]*?recoveryActor/);
  assert.match(app, /'failure', day,[\s\S]*?recoveryActor/);
  assert.match(app, /'cancelled', day/);
});

test('Etapa 11: o histórico informa que é local e não é auditoria central inviolável', () => {
  assert.match(app, /histórico local fica neste navegador/i);
  assert.match(app, /migração da Etapa 12 está instalada/i);
});

test('Etapa 11: eventos de auditoria guardam metadados resumidos, não o conteúdo integral da cópia', () => {
  const helper = app.slice(app.indexOf('function recordBackupAudit'), app.indexOf('function backupAuditHistoryModal'));
  assert.doesNotMatch(helper, /payload|sale_data|customer|PIN|password/i);
  assert.match(helper, /slice\(0, 500\)/);
});
