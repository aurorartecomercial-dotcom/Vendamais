# Etapa 17 — Fecho de caixa e reconciliação bancária

## Objectivo
Dar ao administrador e gerente uma forma de rever fechos de caixa por operador e comparar o saldo bancário registado com o saldo real consultado no banco.

## O que foi acrescentado
- Histórico dos últimos 12 turnos fechados por loja, com fundo inicial, saldo esperado, valor contado, diferença e operador.
- Conferência manual do banco/TPA na área Tesouraria.
- Cada conferência guarda data/hora, loja, utilizador, saldo calculado pelo sistema, saldo indicado pelo banco, diferença e observação.
- Estados de conferência: `Conferido`, `Banco acima do sistema` e `Banco abaixo do sistema`.
- A conferência bancária é apenas um registo de comparação: não cria entradas/saídas, não altera o saldo da tesouraria e não afecta o lucro.
- O cálculo do fecho de caixa usa o valor efectivamente recebido em dinheiro (`amountPaid`) quando existe, evitando contar como dinheiro recebido a parte de uma venda que ficou a crédito.

## Procedimento
1. No fim do turno, abrir **Caixa & turnos → Fechar caixa**.
2. Contar o dinheiro físico da gaveta e introduzir o total contado.
3. Se houver diferença, explicar a razão antes de confirmar o fecho.
4. Consultar o extracto ou aplicação bancária, incluindo a liquidação dos pagamentos TPA.
5. Em **Tesouraria**, escolher **Conferir banco**, introduzir o saldo real apresentado pelo banco e guardar.
6. Se houver diferença, investigar os movimentos, pagamentos TPA pendentes, comissões bancárias, transferências e despesas não registadas. Só depois registar um movimento correctivo real, com a sua documentação.

## Limites e cuidados
- Não existe ligação automática ao banco nem ao TPA. O saldo bancário é informado manualmente pelo utilizador.
- Um pagamento TPA registado numa venda não prova que o banco já liquidou esse valor. Compare com o extracto e considere atrasos e comissões.
- Não lançar a diferença como receita ou despesa apenas para fazer os saldos coincidirem.
- O histórico é guardado no estado de dados do VendaMais e sincroniza através do mecanismo normal da aplicação.
- O fecho de caixa é operacional por turno/operador; não substitui fecho contabilístico ou reconciliação bancária certificada.
