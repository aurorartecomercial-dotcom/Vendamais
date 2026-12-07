# Etapa 24 — Diagnóstico avançado da sincronização

## Implementação
- Painel de diagnóstico nas Definições, dentro de Dados online e gestão.
- Resumo de operações pendentes, bloqueadas, em espera e prontas para recuperação.
- Identificação de ligação indisponível, conflito por rever e fila sem pendências.
- Orientações específicas: verificar internet/configuração, rever permissões/dados, aguardar intervalo de segurança ou usar recuperação quando aplicável.
- O diagnóstico é calculado a partir da fila e do estado actual; não tenta corrigir nem reenviar operações automaticamente.

## Segurança e limites
- Não altera nem remove operações da fila.
- Não altera produtos, stock, vendas, clientes, caixa, tesouraria ou saldos.
- Não exige SQL nem migração Supabase.
- É um diagnóstico local do dispositivo/sessão actual, não uma auditoria central nem garantia de disponibilidade do servidor.
