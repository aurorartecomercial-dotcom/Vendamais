# VendaMais — Etapa 16: gestão e diagnóstico de dispositivos

## O que mudou
- Resumo do total de dispositivos, dos que comunicaram nos últimos 3 minutos e dos que têm operações pendentes.
- Pesquisa por utilizador, função, navegador/plataforma e identificador.
- Filtros: todos, activos agora, vistos recentemente, sem contacto recente e com pendências.
- Actualização manual da lista sem fechar o painel.
- Cartões e controlos responsivos para telemóveis.

## Critérios de presença
- Activo agora: último contacto até 3 minutos.
- Visto recentemente: mais de 3 e até 30 minutos.
- Sem contacto recente: mais de 30 minutos ou data indisponível.

## Segurança e dados
- Mantém a consulta central `list_vendamais_devices()` e a validação de administrador já existente.
- Não cria tabelas, funções ou migrações SQL.
- Não recolhe IP, fingerprint, localização, dados comerciais ou conteúdo de vendas.
- Não altera produtos, stock, clientes, vendas, compras, caixa ou saldos.

## Instalação
Substituir os ficheiros da aplicação pelos desta versão. Não executar SQL para esta etapa.
