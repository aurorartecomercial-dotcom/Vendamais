# VendaMais — Etapa 6: cópias automáticas

- Guarda uma cópia local por dia após uma gravação bem-sucedida.
- Usa IndexedDB, separado do armazenamento operacional da aplicação.
- Mantém as 7 cópias diárias mais recentes e remove as anteriores.
- Reutiliza `backupPayload`, pelo que os PINs não são incluídos.
- Permite consultar as cópias e descarregar cada uma em JSON.
- Não restaura automaticamente nem substitui dados comerciais.

## Limitações importantes

As cópias são locais ao navegador/dispositivo. O navegador precisa de estar aberto e o VendaMais precisa de conseguir gravar para criar a cópia do dia. Limpar os dados do navegador, perder o dispositivo ou uma falha física pode eliminar estas cópias. Por isso, manter exportações externas e as cópias online já existentes é essencial. Isto não é um agendador em nuvem nem uma cópia fora do dispositivo.
