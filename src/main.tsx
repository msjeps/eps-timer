import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Phase 1 : seul le moteur (src/engine) et les compilateurs (src/programs) existent.
// L'interface arrive en phase 2.
function App() {
  return (
    <main style={{ fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif", padding: 24 }}>
      <h1>EPS TIMER</h1>
      <p>Version 0.1</p>
      <p>Phase 1 : moteur de temps en cours de développement. L’interface arrive en phase 2.</p>
    </main>
  );
}

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
