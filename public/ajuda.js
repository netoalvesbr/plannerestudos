// Botão "Posso ajudar?" das páginas estáticas (contato, sobre, privacidade, termos).
// Mesmo comportamento de src/components/PossoAjudar.jsx. Se mudar o WhatsApp ou o
// e-mail em src/data/config.js, mude aqui também.
(function () {
  var WHATS = '5568992082039';
  var EMAIL = 'suporteestudaaiconcursos@gmail.com';
  var css = '.aj-fab{position:fixed;right:16px;bottom:16px;z-index:55;min-height:48px;padding:10px 18px;border-radius:999px;border:0;background:var(--pri,#0b1f3b);color:var(--pri-txt,#fff);font:700 .95rem system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25);cursor:pointer}'
    + '.aj-fundo{position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.3)}'
    + '.aj-caixa{position:fixed;z-index:71;right:16px;bottom:16px;width:min(400px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;background:var(--card,#fff);color:var(--txt,#1b1f2a);border:1px solid var(--borda,#dde1ea);border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.3);padding:16px;font:1rem/1.5 system-ui,sans-serif}'
    + '.aj-caixa h2{margin:0;font-size:1.1rem;flex:1}.aj-caixa label{display:grid;gap:4px;margin-bottom:10px;font-weight:600;font-size:.9rem}'
    + '.aj-caixa input,.aj-caixa textarea{width:100%;box-sizing:border-box;font:inherit;font-weight:400;color:inherit;background:var(--card,#fff);min-height:44px;padding:8px 10px;border-radius:10px;border:1px solid var(--borda,#dde1ea);resize:vertical}'
    + '.aj-b{display:block;width:100%;min-height:44px;margin-top:8px;border-radius:10px;border:1px solid var(--borda,#dde1ea);background:var(--card,#fff);color:inherit;font:600 1rem system-ui,sans-serif;cursor:pointer}'
    + '.aj-b.pri{background:var(--pri,#0b1f3b);border-color:var(--pri,#0b1f3b);color:var(--pri-txt,#fff)}.aj-x{min-height:36px;padding:4px 12px}'
    + '.aj-sub{color:var(--sub,#5a6272);font-size:.85rem;margin:0 0 12px}.aj-erro{color:#b42323;margin:0 0 8px;font-size:.9rem}'
    + 'body{padding-bottom:80px}@media print{.aj-fab,.aj-caixa,.aj-fundo{display:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'aj-fab'; fab.setAttribute('aria-haspopup', 'dialog');
  fab.innerHTML = '<span aria-hidden="true">💬</span> Posso ajudar?';
  document.body.appendChild(fab);

  var fundo, caixa;
  function fechar() {
    if (fundo) fundo.remove(); if (caixa) caixa.remove(); fundo = caixa = null;
    fab.style.display = ''; fab.focus(); document.removeEventListener('keydown', esc);
  }
  function esc(e) { if (e.key === 'Escape') fechar(); }
  function abrir() {
    fab.style.display = 'none';
    fundo = document.createElement('div'); fundo.className = 'aj-fundo'; fundo.onclick = fechar;
    caixa = document.createElement('section'); caixa.className = 'aj-caixa';
    caixa.setAttribute('role', 'dialog'); caixa.setAttribute('aria-modal', 'true'); caixa.setAttribute('aria-labelledby', 'aj-t');
    caixa.innerHTML = '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><h2 id="aj-t">💬 Posso ajudar?</h2><button type="button" class="aj-b aj-x" style="width:auto;margin:0" aria-label="Fechar ajuda">✕</button></div>'
      + '<p class="aj-sub">Escreva sua dúvida e escolha por onde quer enviar. Respondemos em até 2 dias úteis.</p>'
      + '<label>Seu nome (opcional)<input type="text" autocomplete="name"></label>'
      + '<label>Sua dúvida<textarea rows="5" placeholder="Ex.: como faço para assinar o plano?"></textarea></label>'
      + '<p class="aj-erro" role="alert" hidden>✗ Escreva sua dúvida antes de enviar.</p>'
      + '<button type="button" class="aj-b pri" data-c="whatsapp">📱 Enviar pelo WhatsApp</button>'
      + '<button type="button" class="aj-b" data-c="email">✉️ Enviar por e-mail</button>'
      + '<p class="aj-sub" style="margin:10px 0 0">O WhatsApp ou o seu aplicativo de e-mail abre com a mensagem pronta. E-mail: <a href="mailto:' + EMAIL + '">' + EMAIL + '</a></p>';
    document.body.appendChild(fundo); document.body.appendChild(caixa);
    var nome = caixa.querySelector('input'), txt = caixa.querySelector('textarea'), erro = caixa.querySelector('.aj-erro');
    caixa.querySelector('.aj-x').onclick = fechar;
    txt.oninput = function () { erro.hidden = true; };
    caixa.querySelectorAll('[data-c]').forEach(function (b) {
      b.onclick = function () {
        if (!txt.value.trim()) { erro.hidden = false; txt.focus(); return; }
        var msg = 'Olá! Tenho uma dúvida sobre o EstudaAí.\n\n' + (nome.value.trim() ? 'Nome: ' + nome.value.trim() + '\n\n' : '') + txt.value.trim();
        if (b.getAttribute('data-c') === 'whatsapp') window.open('https://wa.me/' + WHATS + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
        else location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Dúvida – EstudaAí') + '&body=' + encodeURIComponent(msg);
        fechar();
      };
    });
    document.addEventListener('keydown', esc);
    txt.focus();
  }
  fab.onclick = abrir;
})();
