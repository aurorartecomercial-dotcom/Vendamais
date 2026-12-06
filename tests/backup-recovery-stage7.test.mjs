import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');

test('Etapa 7: lista cópias automáticas com acções separadas de análise e descarga', () => {
  assert.match(app, /data-preview-auto-backup=/);
  assert.match(app, /data-download-auto-backup=/);
  assert.match(app, /async function previewAutomaticBackup\(day\)/);
});

test('Etapa 7: analisa a cópia antes de apresentar a confirmação de recuperação', () => {
  assert.match(app, /validateBackupPayload\(record\.payload\)/);
  assert.match(app, /assessBackupRestore\(candidate, data\)/);
  assert.match(app, /data-restore-auto-backup-confirm=/);
  assert.match(app, /function previewAutomaticBackup[\s\S]*?openModal\(/);
});

test('Etapa 7: exige administrador e confirmação adicional quando existem alertas', () => {
  assert.match(app, /async function restoreAutomaticBackup\(day\)/);
  assert.match(app, /Apenas administradores podem recuperar cópias de segurança/);
  assert.match(app, /CONFIRMAÇÃO ADICIONAL: compreendeu os avisos/);
});

test('Etapa 7: descarrega o estado anterior e repõe os dados em memória se a gravação falhar', () => {
  assert.match(app, /vendamais-antes-restauro-/);
  assert.match(app, /const previousData = data/);
  assert.match(app, /if \(!saveData\(\)\) \{\s*data = previousData/s);
  assert.match(app, /Cópia automática recuperada/);
});

test('Etapa 7: não executa a recuperação sem clique explícito no botão de confirmação', () => {
  assert.match(app, /\[data-restore-auto-backup-confirm\]/);
  assert.match(app, /restoreAutomaticBackup\(autoBackupRestore\.dataset\.restoreAutoBackupConfirm\)/);
});

test('Etapa 7: os avisos e acções de recuperação têm apresentação adaptável a telemóveis', () => {
  assert.match(css, /\.backup-restore-warning/);
  assert.match(css, /\.backup-row-actions/);
  assert.match(css, /@media\(max-width:600px\)/);
});
