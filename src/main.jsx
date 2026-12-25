import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import './mobile.css';
import './animations.css';
import './modoClaro.css';
import './salao.css';
import { BrowserRouter } from 'react-router-dom'; // Importa o BrowserRouter
import { ThemeProvider } from './contexts/ThemeContext'; // Importa o ThemeProvider

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
);
