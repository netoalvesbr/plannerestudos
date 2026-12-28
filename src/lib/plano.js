// Traduz a resposta do banco (meu_plano) para o que as telas precisam saber.
//   completo  – tem direito a tudo (administrador, assinante, liberado ou dentro do teste)
//   situacao  – 'local' | 'admin' | 'assinante' | 'teste' | 'gratuito'
// Na dúvida (consulta falhou), a tela libera: uma falha de rede não pode tirar de ninguém o que
// a pessoa pagou. O que ocupa espaço no servidor continua protegido pelo próprio banco.
export function lerPlano(plano, { admin = false, comConta = true } = {}) {
  if (!comConta) return { completo: true, situacao: 'local' };
  if (admin) return { completo: true, situacao: 'admin' };
  if (plano?.ativo === false) return { completo: false, situacao: 'gratuito' };
  if (plano?.plano === 'mensal' || plano?.plano === 'ilimitado') return { completo: true, situacao: 'assinante' };
  return { completo: true, situacao: 'teste' };
}
