import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ConfirmProvider } from './context/ConfirmContext';
import { applyActiveSeasonTheme } from './config/seasons';
import './styles/theme.css';
import './styles.css';

applyActiveSeasonTheme();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfirmProvider>
      <App />
    </ConfirmProvider>
  </StrictMode>,
);
