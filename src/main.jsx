import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import PossoAjudar from './components/PossoAjudar.jsx';
import { preCarregarLeitor } from './lib/leitorPdf.js';
import { lerEdital } from './lib/leitura.js';
import { registrarVisita } from './lib/visitas.js';
import { prepararApp } from './lib/appCelular.js';

// usado para conferir a leitura de editais reais (diagnóstico)
window.estudaaiLerEdital = lerEdital;
window.estudaaiLinhasDaPagina = (itens, largura, estado) => import('./lib/linhasPdf.js').then((m) => m.linhasDaPagina(itens, largura, estado));

// baixa o leitor de PDF logo no início, para a importação de editais não falhar após uma atualização
preCarregarLeitor();

// conta a visita (qualquer pessoa, com ou sem conta) para o painel 🌎 Visitas ao site
registrarVisita();

// aplicativo no celular: tela "sem conexão" e botão de instalar
prepararApp();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <PossoAjudar />
  </StrictMode>,
);
