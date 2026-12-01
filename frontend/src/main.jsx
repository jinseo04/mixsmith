import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './auth.jsx';
import { BasketProvider } from './basket.jsx';
import { ToastProvider } from './components/Toast.jsx';
import './styles.css';
import './wireframe.css';
import './theme.css'; // 색·정돈 (맨 마지막에 불러와 위 두 파일을 덮는다)

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <BasketProvider>
            <App />
          </BasketProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
