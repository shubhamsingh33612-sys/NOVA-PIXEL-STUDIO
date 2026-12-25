import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell } from './app/AppShell';
import { PlatformProvider } from './app/providers/PlatformProvider';
import './index.css';
import { registerBuiltinTools } from './tools/registerBuiltinTools';

registerBuiltinTools();

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root container element #root not found.');
}

createRoot(rootElement).render(
  <StrictMode>
    <PlatformProvider>
      <AppShell />
    </PlatformProvider>
  </StrictMode>
);
