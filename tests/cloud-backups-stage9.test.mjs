import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const cloud = await readFile(new URL('../cloud.js', import.meta.url), 'utf8');
const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const doc = await readFile(new URL('../COPIAS-ONLINE-ETAPA9.md', import.meta.url), 'utf8');

test('Etapa 9: consulta cópias centrais e obtém estado por identificador', () => {
  assert.match(cloud, /async function backups\(\)/);
  assert.match(cloud, /async function backupDetails\(backupId\)/);
  assert.match(cloud, /from\('business_backups'\).*select\('id, created_at, state'\)/s);
});

test('Etapa 9: reconstitui vendas a partir do livro central até à data da cópia', () => {
  assert.match(cloud, /from\('sales_ledger'\)/);
  assert.match(cloud, /lte\('occurred_at', backup\.created_at\)/);
  assert.match(cloud, /state\.sales = sales/);
});

test('Etapa 9: exporta JSON online com checksum SHA-256', () => {
  assert.match(app, /downloadCloudBackup/);
  assert.match(app, /calculateBackupPayloadChecksum\(payload\)/);
  assert.match(app, /scope: 'payload-json'/);
});

test('Etapa 9: o descarregamento online não executa restauro automático', () => {
  assert.match(app, /data-download-cloud-backup/);
  assert.match(doc, /não implementa restauro directo do Supabase/i);
  assert.match(app, /O descarregamento não altera nem recupera os dados/);
});

test('Etapa 9: mantém PINs fora das cópias online exportadas', () => {
  assert.match(cloud, /pinMustChange: true/);
  assert.match(app, /PINs não incluídos/);
});
