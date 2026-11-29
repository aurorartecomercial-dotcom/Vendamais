import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('Etapa 22: cópias exportadas não incluem PINs e identificam o formato', () => {
  assert.match(app, /function backupPayload\(/);
  assert.match(app, /copy\.users = .*pin.*pinMustChange: true/s);
  assert.match(app, /format: 'VendaMais Backup', version: 1/);
});

test('Etapa 22: restauração valida estrutura, administrador e tamanho', () => {
  assert.match(app, /file\.size > 25 \* 1024 \* 1024/);
  assert.match(app, /function validateBackupPayload\(/);
  assert.match(app, /Administrador.*active !== false/);
  assert.match(app, /A cópia não contém um administrador activo/);
});

test('Etapa 22: cria cópia do estado actual antes de restaurar', () => {
  assert.match(app, /vendamais-antes-restauro-/);
  assert.match(app, /Antes da substituição, o VendaMais vai descarregar uma cópia/);
  assert.match(html, /descarrega primeiro uma cópia dos dados actuais/);
});
