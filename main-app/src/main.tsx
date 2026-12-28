import { createRoot } from 'react-dom/client';
import { injectGlobal } from '@emotion/css';
import App from './App';

// 主应用的页面 reset，同样通过 CSS-in-JS 注入。
injectGlobal`
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  body {
    margin: 0;
    min-width: 320px;
    min-height: 100vh;
    background: #f4f5fb;
    -webkit-font-smoothing: antialiased;
  }

  button {
    font: inherit;
    cursor: pointer;
  }

  code {
    font-family: 'JetBrains Mono', Consolas, monospace;
  }
`;

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('#root not found');
}

// 不用 StrictMode：它会在开发环境重复执行 effect，
// 导致 loadMicroApp 被调用两次，子应用重复挂载。
createRoot(rootElement).render(<App />);
