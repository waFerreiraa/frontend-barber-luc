import React, { createContext, useState, useEffect } from 'react';

export const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [tema, setTema] = useState(localStorage.getItem('app_theme') || 'barbearia');
  // Modo claro/escuro da barbearia: escolha de cada pessoa, guardada neste aparelho.
  const [modo, setModo] = useState(() => (localStorage.getItem('app_modo') === 'claro' ? 'claro' : 'escuro'));

  useEffect(() => {
    localStorage.setItem('app_theme', tema);
    if (tema === 'salao') {
      document.body.classList.add('theme-salao');
      document.body.classList.remove('theme-barbearia');
    } else {
      document.body.classList.add('theme-barbearia');
      document.body.classList.remove('theme-salao');
    }
  }, [tema]);

  useEffect(() => {
    localStorage.setItem('app_modo', modo);
    // O salão já é claro; o modo claro só vale para o visual de barbearia.
    const claro = modo === 'claro' && tema !== 'salao';
    document.body.classList.toggle('modo-claro', claro);
    // A página inteira (html) também precisa ficar clara, senão aparece uma faixa escura embaixo das telas longas.
    document.documentElement.classList.toggle('modo-claro', claro);
  }, [modo, tema]);

  return (
    <ThemeContext.Provider value={{ tema, setTema, modo, setModo }}>
      {children}
    </ThemeContext.Provider>
  );
};
