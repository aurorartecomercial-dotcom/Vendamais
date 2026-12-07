import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../app.js', import.meta.url), 'utf8');

test('a pré-visualização online valida a estrutura e compara os dados antes do download', () => {
  const start = source.indexOf('async function previewCloudBackup');
  const end = source.indexOf('async function downloadCloudBackup', start);
  assert.ok(start >= 0 && end > start, 'função de análise online presente');
  const body = source.slice(start, end);
  assert.match(body, /backupDetails\(backupId\)/);
  assert.match(body, /validateBackupPayload\(candidate\)/);
  assert.match(body, /assessBackupRestore\(candidate, data\)/);
  assert.match(body, /data-download-cloud-backup/);
});

test('a análise online avisa sobre a limitação histórica das vendas', () => {
  const start = source.indexOf('async function previewCloudBackup');
  const end = source.indexOf('async function downloadCloudBackup', start);
  const body = source.slice(start, end);
  assert.match(body, /Alterações posteriores feitas em vendas antigas não têm versões históricas/);
});

test('a recuperação online preparada não afirma escrever automaticamente no Supabase', () => {
  const start = source.indexOf('async function previewCloudBackup');
  const end = source.indexOf('async function downloadCloudBackup', start);
  const body = source.slice(start, end);
  assert.match(body, /A recuperação é local; não escreve automaticamente no Supabase/);
});

test('a lista de cópias oferece análise antes do descarregamento', () => {
  assert.match(source, /data-preview-cloud-backup/);
  assert.match(source, /cloudBackupPreview/);
});
