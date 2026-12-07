# Etapa 20 — Indicadores de desempenho da sincronização

## Objectivo
Dar ao administrador uma leitura rápida do estado actual da sincronização dos dispositivos, sem apresentar métricas que a base de dados ainda não recolhe.

## O que foi acrescentado
- Indicadores do total de dispositivos registados.
- Contagem dos dispositivos com sincronização confirmada nas últimas 24 horas.
- Soma das operações pendentes comunicadas pelos dispositivos.
- Contagem de dispositivos sem qualquer sincronização confirmada registada.
- Apresentação no painel central de dispositivos, com adaptação a ecrãs pequenos.

## Interpretação e limites
- Os indicadores são calculados a partir dos dados devolvidos pela consulta actual ao monitor.
- Não representam taxa histórica de sucesso, latência média, duração de sincronização nem disponibilidade percentual; esses dados não são recolhidos pelo esquema actual.
- A ausência de `last_sync_at` significa apenas que não existe uma confirmação registada nesse campo.
- Nenhuma migração SQL foi criada ou executada.
- Não são alterados produtos, stock, vendas, clientes, caixa ou saldos financeiros.
