// Exportação no padrão ABNT (NBR 14724): papel A4, margens de 3 cm (superior e esquerda)
// e 2 cm (inferior e direita), Times New Roman 12, espaçamento 1,5, texto justificado,
// recuo de 1,25 cm na primeira linha e número da página no canto superior direito.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const CSS = `
@page { size: A4; margin: 3cm 2cm 2cm 3cm; @top-right { content: counter(page); font: 10pt 'Times New Roman', serif; } }
@page Section1 { size: 21cm 29.7cm; margin: 3cm 2cm 2cm 3cm; mso-header-margin: 1.5cm; mso-footer-margin: 1.25cm; }
div.Section1 { page: Section1; }
body { font-family: 'Times New Roman', Times, serif; font-size: 12pt; line-height: 1.5; color: #000; background: #fff; }
p { margin: 0; text-align: justify; text-indent: 1.25cm; }
p.centro { text-align: center; text-indent: 0; font-weight: bold; }
p.esq { text-align: left; text-indent: 0; }
p.secao { text-align: left; text-indent: 0; font-weight: bold; margin-top: 18pt; }
p.nota { font-size: 10pt; line-height: 1; text-indent: 0; margin-top: 6pt; }
p.espaco { text-indent: 0; }
h1 { font-size: 12pt; font-weight: bold; text-transform: uppercase; text-align: center; margin: 0 0 18pt; }
h2 { font-size: 12pt; font-weight: bold; text-transform: uppercase; text-align: left; margin: 24pt 0 12pt; page-break-before: always; }
h2.primeiro { page-break-before: auto; }
`;

// blocos: [{ tipo: 'h1'|'h2'|'p'|'centro'|'esq'|'secao'|'nota'|'espaco', texto }]
export function documentoABNT(titulo, blocos) {
  let primeiroH2 = true;
  const corpo = blocos.map((b) => {
    if (b.tipo === 'h1') return `<h1>${esc(b.texto)}</h1>`;
    if (b.tipo === 'h2') { const c = primeiroH2 ? ' class="primeiro"' : ''; primeiroH2 = false; return `<h2${c}>${esc(b.texto)}</h2>`; }
    if (b.tipo === 'espaco') return '<p class="espaco">&nbsp;</p>'.repeat(b.linhas || 1);
    const cls = b.tipo === 'p' ? '' : ` class="${b.tipo}"`;
    return `<p${cls}>${esc(b.texto)}</p>`;
  }).join('\n');
  return `<!DOCTYPE html><html lang="pt-BR" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc(titulo)}</title><style>${CSS}</style></head><body><div class="Section1">${corpo}</div></body></html>`;
}

// Word abre o arquivo .doc em HTML mantendo fonte, margens e espaçamento
export function baixarWord(nomeArquivo, html) {
  const url = URL.createObjectURL(new Blob(['\ufeff', html], { type: 'application/msword' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo + '.doc';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// abre a janela de impressão (dá para escolher "Salvar como PDF")
export function imprimirPDF(html) {
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f);
  f.contentDocument.open();
  f.contentDocument.write(html);
  f.contentDocument.close();
  setTimeout(() => {
    f.contentWindow.focus();
    f.contentWindow.print();
    setTimeout(() => f.remove(), 60000);
  }, 300);
}
