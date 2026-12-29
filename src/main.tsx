import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { ConfirmProvider } from './context/ConfirmContext';
import { applyActiveSeasonTheme } from './config/seasons';
import { applyThemeId, loadSkinSelection } from './config/skins';
import './styles/theme.css';
import './styles.css';
import './styles/neo-arcade.css';
import './styles/arcade-fx.css';

applyActiveSeasonTheme();
applyThemeId(loadSkinSelection().themeId);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <ConfirmProvider>
        <App />
      </ConfirmProvider>
    </AuthProvider>
  </StrictMode>,
);
