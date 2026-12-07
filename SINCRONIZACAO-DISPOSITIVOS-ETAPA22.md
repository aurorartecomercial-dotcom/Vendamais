# Etapa 22 — Recuperação segura da sincronização

## Objectivo
Retomar operações pendentes quando a ligação regressa, sem apagar dados nem ignorar os intervalos de segurança definidos na Etapa 21.

## Implementação
- Plano de recuperação que separa operações prontas, em espera e bloqueadas.
- Recuperação automática quando o navegador comunica que voltou a estar online.
- Recuperação manual disponível pela API interna `recoverPendingOperations()`.
- Respeita `nextRetryAt`; não antecipa tentativas nem desbloqueia erros de permissão, configuração ou dados.
- Verifica sessão, ligação e conflito de sincronização antes de recuperar.
- Devolve resumo e diagnóstico das operações que continuam pendentes.

## Segurança e limites
- Não elimina nem reescreve o conteúdo das operações pendentes.
- Não altera produtos, stock, vendas, clientes, caixa, tesouraria ou saldos comerciais.
- Não exige SQL nem alterações no Supabase.
- A recuperação automática é activada pelo evento de regresso da ligação; não garante que a rede ou o servidor estejam disponíveis nesse momento.
