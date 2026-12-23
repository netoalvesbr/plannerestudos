// EstudaAí como aplicativo no celular (PWA): registro do service worker e botão de instalar.
let pedido = null; // pedido de instalação que o Chrome/Edge entrega (Android e computador)
let instalado = false;
const ouvintes = new Set();
const avisar = () => ouvintes.forEach((f) => f());

export const emModoApp = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;

export function prepararApp() {
  // o pedido pode chegar antes do React: o index.html guarda em window.__pedidoInstalar
  if (window.__pedidoInstalar) pedido = window.__pedidoInstalar;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    pedido = e;
    avisar();
  });
  window.addEventListener('appinstalled', () => {
    pedido = null;
    instalado = true;
    avisar();
  });
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {});
  }
}

export function ouvirInstalacao(f) {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}

// 'instalado' = já aberto como aplicativo; 'pronto' = instala com um toque; 'manual' = precisa do passo a passo
export const estadoInstalacao = () => (instalado || emModoApp() ? 'instalado' : pedido ? 'pronto' : 'manual');

export async function instalar() {
  if (!pedido) return null;
  const p = pedido;
  pedido = null; // o navegador só deixa usar cada pedido uma vez
  await p.prompt();
  const { outcome } = await p.userChoice;
  avisar();
  return outcome;
}

export function tipoAparelho() {
  const ua = navigator.userAgent;
  // iPad novo se apresenta como Mac, mas tem tela de toque
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iphone';
  return /Android/.test(ua) ? 'android' : 'computador';
}
