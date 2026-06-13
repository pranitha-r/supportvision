import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import { AuthProvider } from './contexts/AuthContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster
          position="top-right"
          toastOptions={{
            className:
              'dark:!bg-slate-800 dark:!text-slate-100 !rounded-lg !text-sm !shadow-lg',
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
