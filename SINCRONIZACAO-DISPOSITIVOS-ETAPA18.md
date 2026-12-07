# Etapa 18 — Alertas e diagnóstico da sincronização

## Objectivo
Dar ao administrador sinais claros de dispositivos que podem precisar de atenção, usando apenas os metadados já devolvidos pelo monitor central.

## O que foi acrescentado
- Alerta de aviso para dispositivos sem contacto há mais de 30 minutos.
- Alerta crítico quando existem operações pendentes.
- Aviso adicional quando existem operações pendentes sem sincronização confirmada nos últimos 30 minutos, ou sem data de sincronização confirmada.
- Resumo de alertas no início do painel de dispositivos, com lista limitada aos primeiros 12 alertas e indicação de alertas adicionais.
- Estados acessíveis com `aria-live` e estilos adaptados a ecrãs pequenos.

## Regras e limites
- Os alertas são calculados localmente no painel a partir de `last_seen_at`, `pending_count` e `last_sync_at`.
- Um alerta não significa perda de dados; indica apenas uma condição que merece verificação.
- Não são inferidos erros de rede, falhas de autenticação ou perda de dados que o servidor não tenha reportado.
- Não foi criada migração SQL nem alterada a base de dados.
- Não são alterados produtos, stock, vendas, clientes, caixa ou saldos.
