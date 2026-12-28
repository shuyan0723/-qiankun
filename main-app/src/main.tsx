import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { injectGlobal } from '@emotion/css';
import App from './App';

injectGlobal`
  * {
    box-sizing: border-box;
  }

  body {
    margin: 0;
    background: #f4f5fb;
  }

  button {
    font: inherit;
    cursor: pointer;
  }

  a {
    color: inherit;
    text-decoration: none;
  }
`;

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('#root not found');
}

// 不用 StrictMode，避免开发环境 effect 执行两次，导致子应用重复加载。
createRoot(rootElement).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
