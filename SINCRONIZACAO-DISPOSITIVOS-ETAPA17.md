# Etapa 17 — Exportação e relatório dos dispositivos

## Objectivo
Permitir ao administrador guardar uma fotografia operacional da lista central de dispositivos, respeitando a pesquisa e o filtro actualmente seleccionados.

## O que foi acrescentado
- Exportação CSV a partir do painel de dispositivos.
- A exportação respeita os filtros de estado e a pesquisa aplicada na lista.
- Inclui utilizador, função, identificação do dispositivo, estado de presença, operações pendentes, último contacto e última sincronização confirmada.
- Protecção das células CSV contra fórmulas e conteúdo com quebras de linha.
- A exportação é local no navegador e não envia o ficheiro para o Supabase.

## Segurança e limites
- O botão permanece dentro do painel de dispositivos, que já exige administrador e sessão online.
- O CSV contém apenas metadados operacionais devolvidos pela função central; não inclui vendas, produtos, stock, saldos, palavras-passe ou tokens.
- Não foi criada migração SQL nem alterada a base de dados.
- O ficheiro representa o estado recebido no momento da consulta; não é um histórico contínuo nem prova de que um dispositivo esteja ligado neste exacto instante.
