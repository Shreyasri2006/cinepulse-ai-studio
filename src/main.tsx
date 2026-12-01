import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { ThemeProvider } from './context/ThemeContext';
import { StudioProvider } from './context/StudioContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider>
      <StudioProvider>
        <App />
      </StudioProvider>
    </ThemeProvider>
  </React.StrictMode>
);
