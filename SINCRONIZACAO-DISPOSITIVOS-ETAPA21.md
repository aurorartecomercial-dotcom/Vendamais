# Etapa 21 — Prevenção de falhas repetidas na sincronização

## Objectivo
Evitar que o VendaMais repita indefinidamente operações que não podem ser resolvidas apenas esperando pela ligação.

## Implementação
- Classificação dos erros da fila: ligação/temporário, permissões, configuração do Supabase, dados e desconhecido.
- Erros claramente não recuperáveis (permissão/RLS, função ou coluna inexistente, validação/constraints) ficam preservados e bloqueados para repetição automática.
- Erros de ligação e erros desconhecidos mantêm repetição progressiva com intervalo de segurança.
- O diagnóstico da fila apresenta categoria, elegibilidade de repetição e orientação para corrigir a causa.
- A acção manual de repetir não ignora erros não recuperáveis; primeiro é necessário corrigir a causa e gerar uma nova operação ou rever a fila com suporte.
- Aplicado às filas de dados gerais, vendas, actualizações de vendas e auditoria de cópias.

## Segurança e limites
- As operações e respectivos dados continuam preservados no armazenamento local; não são apagados por esta classificação.
- Não altera produtos, stock, vendas, clientes, caixa, tesouraria ou saldos.
- Não exige migração SQL nem altera políticas Supabase.
- Erros não classificados são tratados como temporariamente repetíveis para evitar bloquear operações legítimas por falso positivo.
