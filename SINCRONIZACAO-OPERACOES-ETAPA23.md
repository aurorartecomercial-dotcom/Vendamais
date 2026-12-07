# Sincronização — Etapa 23

Foi acrescentado um histórico local, por operação, para apoiar o diagnóstico da sincronização.

- Regista quando uma operação entra na fila, quando falha e quando é confirmada como sincronizada.
- Guarda apenas metadados: tipo, identificador interno da operação, data, estado, tentativas, categoria e mensagem de erro limitada.
- Não copia produtos, linhas de venda, valores, PINs ou o conteúdo do estado comercial para o histórico.
- Mantém no máximo 300 eventos no armazenamento local e apresenta até 40 eventos recentes da empresa/utilizador autenticados.
- O histórico fica neste navegador/dispositivo; não é um registo central nem substitui a auditoria do servidor.
- Não altera a política de repetição, não remove operações pendentes e não exige migração SQL.

A confirmação de sucesso é registada apenas depois de a chamada de sincronização correspondente terminar sem erro.
