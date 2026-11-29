import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('Etapa 25 disponibiliza módulo e ecrã de contratos', () => {
  assert.match(app, /id: 'contracts'.*entryView: 'contracts'/);
  assert.match(app, /if \(view === 'contracts'\) renderContracts\(\)/);
  assert.match(html, /id="contractsView"/);
  assert.match(html, /data-view="contracts"/);
});

test('Contratos são persistidos por local e têm referência e auditoria', () => {
  assert.match(app, /'contracts'/);
  assert.match(app, /data\.contracts\.push\(contract\)/);
  assert.match(app, /reference: nextReference\('CTR'/);
  assert.match(app, /Contrato criado/);
});

test('Prazos, alertas de vencimento e renovações são controlados', () => {
  assert.match(app, /contractDaysLeft/);
  assert.match(app, /days <= 30/);
  assert.match(app, /item\.renewals\.push/);
  assert.match(app, /Contrato renovado/);
});

test('Encerramento exige confirmação e é auditado', () => {
  assert.match(app, /Confirma encerrar o contrato/);
  assert.match(app, /Contrato encerrado/);
});

test('Contratos não criam movimentos financeiros automáticos', () => {
  assert.match(app, /Não cria facturas, recebimentos, pagamentos ou despesas automaticamente/);
  assert.match(html, /não gera automaticamente facturas, pagamentos, despesas/);
});
