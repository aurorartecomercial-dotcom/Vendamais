# Etapa 25 — Protecção contra operações duplicadas

## O que foi implementado
- O checkout bloqueia um segundo envio enquanto a primeira confirmação da venda está em curso e apresenta o estado “A registar venda…”.
- O módulo de sincronização partilha a mesma promessa para chamadas simultâneas da mesma venda, identificada por empresa, utilizador e ID estável da venda.
- Repetir o enfileiramento offline da mesma venda não cria uma segunda entrada.
- Quando uma tentativa de sincronização falha, a fila mantém a versão actualizada com número de tentativas, categoria do erro e próxima tentativa. Corrigido também o caminho que podia sobrescrever esses metadados com um registo antigo.
- A função SQL `record_vendamais_sale` existente no projecto já verifica a combinação empresa + ID da venda e usa bloqueio transaccional antes de inserir, devolvendo `duplicate: true` quando a venda já existe.

## Limites importantes
- A protecção no navegador evita envios simultâneos na mesma sessão. A protecção definitiva entre dispositivos depende de a função SQL idempotente estar efectivamente aplicada no Supabase remoto.
- Não foi criada nem executada qualquer migração SQL nesta etapa.
- A função SQL já existente foi inspeccionada no código do projecto, mas não foi verificado o estado da base Supabase remota.
- A fila não é apagada por falha e as vendas existentes não são regravadas nesta etapa.
- Não foram alterados produtos, stock, clientes, movimentos de caixa, tesouraria ou saldos.

## Testes
- Duas chamadas concorrentes para a mesma venda resultam num único pedido RPC.
- Repetição offline da mesma venda cria uma única entrada na fila.
- Uma falha de rede mantém a tentativa e os metadados de erro na fila.
- A interface impede duplo clique durante a confirmação.
- O teste verifica a presença da protecção idempotente na função SQL versionada do projecto.
