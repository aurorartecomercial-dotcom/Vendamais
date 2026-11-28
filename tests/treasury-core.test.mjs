import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../treasury-core.js', import.meta.url), 'utf8');
const context = { globalThis: {} };
vm.runInNewContext(source, context);
const treasury = context.globalThis.VendaMaisTreasury;

test('reconciliação identifica saldos coincidentes', () => {
  assert.deepEqual({ ...treasury.calculateBankReconciliation(54000, 54000) }, {
    expected: 54000, statement: 54000, difference: 0, status: 'Conferido'
  });
});

test('reconciliação identifica banco abaixo do saldo do sistema', () => {
  const result = treasury.calculateBankReconciliation(54494, 53494);
  assert.equal(result.difference, -1000);
  assert.equal(result.status, 'Banco abaixo do sistema');
});

test('reconciliação identifica banco acima do saldo do sistema', () => {
  const result = treasury.calculateBankReconciliation(50000, 51250.50);
  assert.equal(result.difference, 1250.5);
  assert.equal(result.status, 'Banco acima do sistema');
});

test('reconciliação rejeita saldos negativos ou inválidos', () => {
  assert.throws(() => treasury.calculateBankReconciliation(-1, 100), error => error.name === 'RangeError');
  assert.throws(() => treasury.calculateBankReconciliation(100, NaN), error => error.name === 'RangeError');
});
