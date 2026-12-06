# VendaMais — Sincronização offline, Etapa 4

## Painel de monitorização

- Painel de estado dentro de Definições > Dados online e gestão.
- Mostra ligação, número de operações pendentes e data da última sincronização confirmada.
- Identifica este navegador/dispositivo com um identificador aleatório local e estável.
- Apresenta até oito eventos recentes, guardados localmente (máximo de 30).
- Mostra aviso de conflito e as revisões envolvidas, sem expor o conteúdo das versões.
- Os diagnósticos mostram apenas metadados da fila; não incluem produtos, clientes, vendas ou outros dados comerciais.
- O histórico é local a este navegador. Não representa um painel de todos os dispositivos/lojas.

## Segurança e limites

- Não foi criada nem aplicada qualquer migração SQL.
- Não foram alterados dados comerciais, stock, produtos, vendas ou saldos.
- Não foi feita ligação operacional ao Supabase nesta etapa.
- A visualização multi-dispositivo em tempo real exigirá uma tabela de presença/heartbeat no servidor, políticas RLS e permissões próprias; não é simulada aqui.

## Validação

Executar `npm test`. A etapa acrescenta testes para a leitura do painel, estabilidade do identificador local e ausência de dados comerciais no diagnóstico.
