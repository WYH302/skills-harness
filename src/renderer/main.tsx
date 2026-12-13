import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import './styles.css';
import './workspace.css';
import './collection.css';
import './focus.css';
import './theme.css';
import { App } from './App';

// Apply cached appearance tokens synchronously before first paint (CSP-safe, zero theme flash).
try {
  const raw = window.localStorage.getItem('sh.appearance.v1');
  const root = document.documentElement;
  if (raw) {
    const cached = JSON.parse(raw) as {
      resolvedTheme?: string;
      accent?: string;
      fontScale?: string;
      density?: string;
      reducedMotion?: boolean;
    };
    if (cached.resolvedTheme === 'dark' || cached.resolvedTheme === 'light') {
      root.dataset.theme = cached.resolvedTheme;
    }
    if (cached.accent) root.dataset.accent = cached.accent;
    if (cached.fontScale) root.dataset.fontScale = cached.fontScale;
    if (cached.density) root.dataset.density = cached.density;
    root.dataset.motion = cached.reducedMotion ? 'reduced' : 'full';
  } else if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    root.dataset.theme = 'dark';
  }
} catch {}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
