import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { ThemeProvider } from './context/ThemeContext';
import { StudioProvider } from './context/StudioContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import './index.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary>
      <ThemeProvider>
        <StudioProvider>
          <App />
        </StudioProvider>
      </ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
