import test from 'node:test';
import assert from 'node:assert/strict';
import '../treasury-core.js';
const core = globalThis.VendaMaisTreasury;
test('interpreta extrato CSV com débito e crédito', () => {
  const rows = core.parseBankStatementCsv('data;descricao;debito;credito\n30/11/2026;Pagamento fornecedor;15000;0\n2026-11-30;Recebimento TPA;0;25000');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].date, '2026-11-30');
  assert.equal(rows[0].amount, -15000);
  assert.equal(rows[1].amount, 25000);
});
test('interpreta CSV com valor e tipo', () => {
  const rows = core.parseBankStatementCsv('date,description,amount,type\n2026-11-30,Taxa bancária,500,debit');
  assert.equal(rows[0].amount, -500);
});
test('sugere correspondência por valor e data sem reutilizar lançamento', () => {
  const lines = [{ date: '2026-11-30', description: 'Pagamento fornecedor', amount: -15000 }, { date: '2026-11-30', description: 'Pagamento fornecedor duplicado', amount: -15000 }];
  const entries = [{ id: 'j1', date: '2026-11-30', description: 'Pagamento fornecedor', bankAccountImpact: -15000 }];
  const result = core.matchBankStatementLines(lines, entries);
  assert.equal(result[0].matchedEntryId, 'j1');
  assert.equal(result[1].matchedEntryId, '');
});
test('reconciliação de saldo mantém diferença assinada', () => {
  assert.equal(core.calculateBankReconciliation(10000, 9750).difference, -250);
});
test('rejeita CSV sem cabeçalhos obrigatórios', () => {
  assert.throws(() => core.parseBankStatementCsv('nome;valor\nA;20'), /Cabeçalhos não reconhecidos/);
});
test('Etapa 27 integra importação CSV e guarda linhas por loja', async () => {
  const { readFile } = await import('node:fs/promises');
  const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
  assert.match(app, /function treasuryReconciliationModal/);
  assert.match(app, /bankStatementAnalyse/);
  assert.match(app, /treasuryStatementLines/);
  assert.match(app, /data\.treasuryReconciliations\.push/);
});
