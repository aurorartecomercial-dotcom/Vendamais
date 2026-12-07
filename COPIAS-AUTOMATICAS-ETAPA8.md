# VendaMais — Etapa 8: integridade das cópias de segurança

## Implementado
- As novas cópias automáticas diárias recebem um checksum SHA-256 calculado sobre os metadados do registo e todo o payload.
- A análise e a recuperação voltam a calcular o checksum; se o valor não corresponder, a cópia é tratada como corrompida/modificada e a recuperação é bloqueada.
- A descarga de cópias automáticas também verifica a integridade antes de exportar.
- Os JSON exportados a partir de novas cópias automáticas recebem um checksum SHA-256 portátil, calculado sobre o conteúdo JSON sem o próprio marcador de integridade.
- O restauro de JSON verifica o checksum portátil, quando existe, antes de validar e pedir confirmação para substituir dados.
- Cópias antigas sem checksum continuam compatíveis, mas são identificadas como não verificadas; não são apresentadas como criptograficamente íntegras.
- Não há migração destrutiva do IndexedDB: os registos antigos permanecem disponíveis.

## Limites e cuidados
- SHA-256 detecta alterações acidentais ou modificações sem recálculo do checksum; não prova quem criou a cópia e não protege contra um atacante que consiga alterar simultaneamente os dados e o checksum.
- A verificação usa Web Crypto e requer contexto seguro, normalmente HTTPS ou localhost. Se SHA-256 não estiver disponível, a nova cópia automática não é gravada como se estivesse verificada.
- As cópias automáticas continuam locais ao navegador/dispositivo.
- Não foram executadas operações no Supabase nem alterações aos dados comerciais reais.
