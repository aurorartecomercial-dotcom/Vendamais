import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('Etapa 23 guarda encomendas sem movimentar stock', () => {
  assert.match(app, /function purchaseOrderModal\(\)/);
  assert.match(app, /O stock ainda não foi alterado/);
  assert.match(app, /data\.purchaseOrders\.push\(order\)/);
});

test('Etapa 23 permite recepção parcial com limite da quantidade em falta', () => {
  assert.match(app, /function receivePurchaseOrderModal\(order\)/);
  assert.match(app, /quantity>item\.remaining\+0\.0001/);
  assert.match(app, /order\.status=complete\?'Recebida':'Parcialmente recebida'/);
});

test('Stock só é actualizado durante recepção e gera movimento auditável', () => {
  assert.match(app, /changeStock\(product,locationId,item\.quantity\)/);
  assert.match(app, /type:'Entrada'.*note:`Recepção/);
  assert.match(app, /audit\('Mercadoria recebida'/);
});

test('Encomendas são preservadas na normalização e têm tabela própria', () => {
  assert.match(app, /'purchaseOrders'/);
  assert.match(html, /id="purchaseOrdersTable"/);
  assert.match(html, /id="newPurchaseOrder"/);
});
