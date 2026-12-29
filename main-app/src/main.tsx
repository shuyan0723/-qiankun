import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { injectGlobal } from '@emotion/css';
import { addErrorHandler, isRuntimeCompatible } from 'qiankun';
import App from './App';

if (!isRuntimeCompatible()) {
  console.warn(
    '[qiankun] 当前浏览器环境不兼容，请使用支持 Proxy 的现代浏览器',
  );
}

// 兜底记录子应用加载、挂载、卸载过程中的错误。
addErrorHandler((error: unknown) => {
  console.error('[qiankun] 子应用错误:', error);
});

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
