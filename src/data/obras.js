// 📚 Lista pronta de livros e materiais de leitura.
//
// Esta é a lista que já vem na plataforma. O administrador pode cadastrar outros
// no painel 👑 Admin → 📚 Livros e materiais, e cada pessoa também pode digitar
// um livro que não esteja aqui (ele fica guardado só para ela).

export const TIPOS_OBRA = {
  livro: { rotulo: 'Livro / manual', icone: '📘' },
  legislacao: { rotulo: 'Legislação', icone: '⚖️' },
  resumo: { rotulo: 'Resumo / apostila', icone: '📝' },
  jurisprudencia: { rotulo: 'Jurisprudência', icone: '🏛️' },
  outro: { rotulo: 'Outro material', icone: '📄' },
};

export const OBRAS_PADRAO = [
  { id: 'p-manual-constitucional-eduardo', titulo: 'Manual de Direito Constitucional', autor: 'Eduardo dos Santos', tipo: 'livro' },
  { id: 'p-cf88', titulo: 'Constituição da República Federativa do Brasil', autor: 'Brasil, 1988', tipo: 'legislacao' },
  { id: 'p-cp', titulo: 'Código Penal', autor: 'Decreto-Lei nº 2.848/1940', tipo: 'legislacao' },
  { id: 'p-cpp', titulo: 'Código de Processo Penal', autor: 'Decreto-Lei nº 3.689/1941', tipo: 'legislacao' },
  { id: 'p-cc', titulo: 'Código Civil', autor: 'Lei nº 10.406/2002', tipo: 'legislacao' },
  { id: 'p-cpc', titulo: 'Código de Processo Civil', autor: 'Lei nº 13.105/2015', tipo: 'legislacao' },
  { id: 'p-cdc', titulo: 'Código de Defesa do Consumidor', autor: 'Lei nº 8.078/1990', tipo: 'legislacao' },
  { id: 'p-8112', titulo: 'Estatuto dos Servidores Públicos Federais', autor: 'Lei nº 8.112/1990', tipo: 'legislacao' },
  { id: 'p-14133', titulo: 'Lei de Licitações e Contratos', autor: 'Lei nº 14.133/2021', tipo: 'legislacao' },
  { id: 'p-eca', titulo: 'Estatuto da Criança e do Adolescente', autor: 'Lei nº 8.069/1990', tipo: 'legislacao' },
  { id: 'p-drogas', titulo: 'Lei de Drogas', autor: 'Lei nº 11.343/2006', tipo: 'legislacao' },
  { id: 'p-maria-penha', titulo: 'Lei Maria da Penha', autor: 'Lei nº 11.340/2006', tipo: 'legislacao' },
];

/** Texto curto para mostrar e para guardar na leitura: "Título — Autor". */
export const nomeObra = (o) => (o ? [o.titulo, o.autor].filter(Boolean).join(' — ') : '');
