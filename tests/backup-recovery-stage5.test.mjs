import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('Etapa 5: a restauração exige as secções essenciais e um administrador activo', () => {
  assert.match(app, /const requiredCollections = \['products', 'users', 'locations', 'sales', 'purchases', 'customers', 'suppliers', 'movements'\]/);
  assert.match(app, /A cópia não contém um administrador activo/);
});

test('Etapa 5: rejeita versões futuras e identificadores duplicados', () => {
  assert.match(app, /schemaVersion \|\| 0\) > STORAGE_VERSION/);
  assert.match(app, /new Set\(ids\)\.size !== ids\.length/);
  assert.match(app, /identificadores repetidos/);
});

test('Etapa 5: compara a cópia com os dados actuais e pede confirmação adicional em caso de risco', () => {
  assert.match(app, /function assessBackupRestore\(/);
  assert.match(app, /warnings\.length && !confirm\('CONFIRMAÇÃO ADICIONAL/);
  assert.match(app, /menos de metade/);
});

test('Etapa 5: só considera o restauro concluído depois de guardar com sucesso', () => {
  assert.match(app, /const previousData = data/);
  assert.match(app, /if \(!saveData\(\)\) \{\s*data = previousData/s);
});

test('Etapa 5: mantém o limite de tamanho e a cópia anterior antes da substituição', () => {
  assert.match(app, /file\.size > 25 \* 1024 \* 1024/);
  assert.match(app, /vendamais-antes-restauro-/);
  assert.match(html, /descarrega primeiro uma cópia dos dados actuais/);
});
