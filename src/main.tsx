import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { startPwa } from './pwa/offline';
import { App } from './ui/App';
import { CrashScreen } from './ui/components/CrashScreen';
import './ui/theme.css';

startPwa(import.meta.env.PROD);

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <CrashScreen>
        <App />
      </CrashScreen>
    </StrictMode>,
  );
}
