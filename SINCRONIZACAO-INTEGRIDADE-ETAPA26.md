# Etapa 26 — Integridade e validação da sincronização

## Implementação
- As novas vendas que precisam de ficar na fila offline recebem um checksum SHA-256 calculado sobre o conteúdo da venda, sem os metadados mutáveis da fila.
- Antes de reenviar uma venda pendente, o sistema recalcula o checksum e compara com o valor guardado.
- Se o checksum não corresponder ou o marcador estiver inválido, a venda é preservada na fila, marcada como bloqueada por integridade e não é enviada ao Supabase.
- O painel de diagnóstico passa a identificar operações bloqueadas por divergência de integridade e orientar revisão manual.
- Vendas antigas sem checksum continuam elegíveis para sincronização, para não quebrar filas criadas em versões anteriores. Não são apresentadas como verificadas criptograficamente.
- Se o navegador não disponibilizar Web Crypto, a fila mantém o comportamento anterior e marca o checksum como indisponível; não declara a integridade confirmada.

## Segurança e limites
- O checksum detecta alterações acidentais ou inesperadas no conteúdo enquanto a venda está na fila local. Não substitui TLS, validação do servidor, controlo de acesso nem idempotência SQL.
- Não é feita correcção automática, eliminação, substituição ou reescrita de vendas divergentes.
- Não foram alterados dados comerciais, produtos, stock, clientes, movimentos de caixa, tesouraria ou saldos.
- Não foi criada nem executada migração SQL nesta etapa.

## Testes
- Venda offline intacta: checksum válido e sincronização permitida.
- Venda alterada na fila: envio bloqueado, registo preservado e diagnóstico de integridade apresentado.
- Venda antiga sem checksum: compatibilidade mantida.
