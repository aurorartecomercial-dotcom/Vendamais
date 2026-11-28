# Etapa 16 — Tesouraria: caixa físico e banco/TPA

## Objectivo
Separar o dinheiro físico do saldo bancário, mantendo ambos reconciliáveis por loja.

## Implementação
- A venda recebida em Dinheiro aumenta apenas o caixa físico.
- A venda recebida por Multicaixa/TPA ou Transferência aumenta apenas o banco.
- Vendas a crédito não aumentam caixa nem banco até existir recebimento.
- Despesas e pagamentos a fornecedores reduzem a conta correspondente ao meio de pagamento.
- Movimentos manuais podem ser registados para caixa ou banco.
- Transferências internas geram impacto negativo numa conta e positivo na outra, sem alterar o total nem o lucro.
- Os lançamentos guardam `cashAccountImpact` e `bankAccountImpact`; o campo legado `cashImpact` é mantido para compatibilidade.
- Os saldos iniciais são definidos por loja e têm uma data de corte. Apenas lançamentos criados depois dessa data alteram o saldo inicial, evitando somar novamente o histórico antigo.
- A tesouraria e os seus movimentos são guardados no estado JSON já sincronizado pelo Supabase. Não foi criada migração SQL nesta etapa.

## Procedimento de activação
1. Publicar os ficheiros desta etapa, mantendo o `supabase-config.js` já existente.
2. Entrar como Administrador e abrir Caixa & turnos.
3. Seleccionar a loja correcta e escolher “Definir saldo inicial”.
4. Contar fisicamente o dinheiro da gaveta e consultar o saldo real da conta bancária; introduzir os dois valores uma única vez como saldo de abertura.
5. A partir daí, registar todas as vendas, despesas, pagamentos, levantamentos, depósitos e transferências nos módulos correctos.
6. Comparar periodicamente o caixa esperado com a contagem física e o saldo bancário com o extracto do banco.

## Cuidados
- Não registar uma despesa novamente em “Movimento de tesouraria” se ela já foi registada em Despesas.
- Não registar vendas novamente como entradas manuais.
- Taxas bancárias devem ser registadas como despesas para afectarem o resultado; movimentos manuais de tesouraria são apenas ajustes de saldo.
- O valor TPA lançado no banco é um valor registado pelo sistema; confirmar liquidação, comissões e eventuais atrasos no extracto bancário.
- A definição do saldo inicial deve reflectir a contagem/consulta real na data indicada.
