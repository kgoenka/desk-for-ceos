import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ensureLocalhostNormalized } from './firebase';
import './index.css';

if (!ensureLocalhostNormalized()) {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}
