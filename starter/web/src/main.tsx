import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import config from './config.json';
import './app.css';

document.title = config.title;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <main className="standalone">
      <App config={config} />
      {config.original && (
        <p className="app-origin">
          This app reads the original live contract. Run <code>bash scripts/deploy.sh</code> to use your own.
        </p>
      )}
    </main>
  </StrictMode>,
);
