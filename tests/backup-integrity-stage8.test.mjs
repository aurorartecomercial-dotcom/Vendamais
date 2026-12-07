import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const doc = await readFile(new URL('../COPIAS-AUTOMATICAS-ETAPA8.md', import.meta.url), 'utf8').catch(() => '');

test('Etapa 8: calcula checksum SHA-256 sobre o registo automático e sobre o ficheiro exportado', () => {
  assert.match(app, /calculateAutomaticBackupChecksum/);
  assert.match(app, /calculateBackupPayloadChecksum/);
  assert.match(app, /crypto\.subtle\.digest\('SHA-256'/);
});

test('Etapa 8: novas cópias diárias guardam o algoritmo e o checksum', () => {
  assert.match(app, /record\.integrity = \{ algorithm: 'SHA-256', checksum/);
  assert.match(app, /verifyAutomaticBackupIntegrity\(record\)/);
});

test('Etapa 8: bloqueia recuperação e descarga quando o checksum não corresponde', () => {
  assert.match(app, /integrity\.status === 'corrupt' \|\| integrity\.status === 'invalid'/);
  assert.match(app, /A recuperação foi bloqueada/);
});

test('Etapa 8: verifica ficheiros JSON com checksum antes de permitir restauro', () => {
  assert.match(app, /verifyImportedBackupIntegrity\(candidate\)/);
  assert.match(app, /reader\.onload = async event/);
  assert.match(app, /O restauro foi bloqueado/);
});

test('Etapa 8: mantém compatibilidade com cópias antigas sem checksum, mas assinala a limitação', () => {
  assert.match(app, /status: 'legacy'/);
  assert.match(app, /Cópia antiga: não possui checksum SHA-256/);
  assert.match(app, /Ficheiro antigo sem checksum/);
});

test('Etapa 8: exporta checksum portátil separado do checksum interno do IndexedDB', () => {
  assert.match(app, /scope: 'payload-json'/);
  assert.match(app, /vendamais-copia-automatica-/);
});

test('Etapa 8: não rotula cópias antigas como corrompidas nem lhes inventa checksum', () => {
  assert.match(app, /if \(!record\.integrity\?\.algorithm \|\| !record\.integrity\?\.checksum\) return \{ status: 'legacy'/);
  assert.match(app, /integrity\.status === 'legacy'\) warnings\.unshift/);
});
