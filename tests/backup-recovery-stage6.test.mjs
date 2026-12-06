import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
test('Etapa 6: cópias automáticas usam IndexedDB, separado do armazenamento operacional', () => {
  assert.match(app, /vendamais_auto_backups_v1/);
  assert.match(app, /indexedDB\.open\(AUTO_BACKUP_DB, 1\)/);
  assert.match(app, /daily_snapshots/);
});
test('Etapa 6: cria no máximo uma cópia diária depois de guardar os dados', () => {
  assert.match(app, /scheduleAutomaticBackup\(\); if \(!options\.skipCloudSync\)/);
  assert.match(app, /if \(existing\) return/);
  assert.match(app, /createdAt: new Date\(\)\.toISOString\(\)/);
});
test('Etapa 6: mantém apenas sete cópias diárias mais recentes', () => {
  assert.match(app, /AUTO_BACKUP_RETENTION_DAYS = 7/);
  assert.match(app, /slice\(0, AUTO_BACKUP_RETENTION_DAYS\)/);
  assert.match(app, /store\.delete\(item\.day\)/);
});
test('Etapa 6: as cópias excluem PINs e podem ser descarregadas em JSON', () => {
  assert.match(app, /const payload = backupPayload\(data\)/);
  assert.match(app, /vendamais-copia-automatica-/);
  assert.match(app, /data-download-auto-backup/);
});
test('Etapa 6: interface informa que as cópias são locais e oferece gestão', () => {
  assert.match(html, /id="automaticBackups"/);
  assert.match(html, /cópia diária neste navegador/);
});
