# VendaMais — Sincronização offline — Etapa 2

## Objectivo
Proteger o estado da empresa quando dois utilizadores, lojas ou dispositivos tentam gravar alterações com base na mesma revisão do Supabase.

## O que foi alterado
- Criada uma marca persistente de conflito (`vendamais_sync_conflict_v1`) no armazenamento local.
- Quando `save_vendamais_state` devolve revisão nula, o sistema guarda um registo de conflito com empresa, utilizador, revisão de origem, revisão remota e as duas cópias disponíveis.
- O sistema mantém a fila local e tenta obter uma cópia do estado remoto para comparação.
- A sincronização geral fica bloqueada para essa empresa/utilizador enquanto o conflito existir, evitando tentativas repetidas que nunca poderiam resolver o conflito.
- O estado de sincronização passa a indicar claramente que existe um conflito por rever.
- Foi exposta a função `VendaMaisCloud.syncConflict()` para permitir que uma futura interface administrativa consulte o relatório de conflito da sessão actual.

## Segurança e limitações
- Não é feita fusão automática de snapshots completos: o estado contém dados interdependentes de stock, finanças, permissões e configurações. Uma fusão genérica poderia duplicar movimentos ou apagar alterações de outra loja.
- Não foi criada uma acção automática para escolher a versão local ou remota. A resolução deve ser feita com comparação e regras específicas por tipo de dado.
- O controlo de revisão no servidor continua a ser a última barreira contra gravações simultâneas.
- A fila e o relatório de conflito estão no armazenamento local do navegador. Não limpar os dados do navegador enquanto houver operações pendentes ou conflito por resolver.
- A implementação foi testada com Supabase simulado. Ainda é necessário ensaio controlado com duas sessões reais e validação das funções SQL activas no projecto de produção.

## Ficheiros alterados
- `cloud.js`
- `tests/cloud-sync-queue.test.mjs`
- `SINCRONIZACAO-OFFLINE-ETAPA2.md`

## Testes
`npm test`: 103 testes aprovados, 0 falhados.
