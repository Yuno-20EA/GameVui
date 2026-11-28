import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { GameShell } from './app/GameShell.js';

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root mount element #root was not found in index.html');
}

createRoot(rootEl).render(
  <StrictMode>
    <GameShell />
  </StrictMode>
);
