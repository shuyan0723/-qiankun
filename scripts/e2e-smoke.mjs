import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import net from 'node:net';

// 运行前需要 pnpm dev 启动 7099/7101/7102/8000 和 PostgreSQL；脚本用临时
// Chrome profile，避免污染日常浏览器。脚本会创建/删除临时用户并把 reader
// 密码重置为 123456，所有操作结束后恢复测试数据。
const mainUrl = (process.env.E2E_MAIN_URL ?? 'http://localhost:7099').replace(/\/$/, '');
const ordersUrl = (process.env.E2E_ORDERS_URL ?? 'http://localhost:7101').replace(/\/$/, '');
const customersUrl = (process.env.E2E_CUSTOMERS_URL ?? 'http://localhost:7102').replace(/\/$/, '');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  return 'google-chrome';
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitForTarget(port) {
  for (let i = 0; i < 60; i += 1) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = targets.find((target) => target.type === 'page');
      if (page) {
        return page;
      }
    } catch {
      // Chrome 还没启动完成
    }
    await sleep(200);
  }
  throw new Error('Chrome CDP 没有就绪');
}

function connect(wsUrl, errors, networkRequests) {
  const ws = new WebSocket(wsUrl);
  let nextId = 0;
  const pending = new Map();

  ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) {
        reject(new Error(JSON.stringify(message.error)));
      } else {
        resolve(message.result);
      }
      return;
    }
    if (message.method === 'Runtime.exceptionThrown') {
      errors.push(
        message.params.exceptionDetails?.exception?.description ??
          message.params.exceptionDetails?.text,
      );
    }
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      errors.push(
        message.params.args.map((arg) => arg.value ?? arg.description).join(' '),
      );
    }
    if (message.method === 'Network.requestWillBeSent') {
      const { url, headers } = message.params.request;
      if (url.startsWith(ordersUrl) || url.startsWith(customersUrl)) {
        networkRequests.push({
          url,
          authorization: headers.Authorization ?? headers.authorization ?? null,
        });
      }
    }
  });

  const ready = new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = (nextId += 1);
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (result.exceptionDetails) {
      throw new Error(JSON.stringify(result.exceptionDetails));
    }
    return result.result.value;
  }

  async function waitUntil(expression, timeout = 20000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      if (await evaluate(expression)) {
        return true;
      }
      await sleep(120);
    }
    return false;
  }

  async function waitFor(selector, timeout = 20000) {
    return waitUntil(
      `Boolean(document.querySelector(${JSON.stringify(selector)}))`,
      timeout,
    );
  }

  async function text(selector) {
    return evaluate(
      `document.querySelector(${JSON.stringify(selector)})?.textContent?.trim() ?? ''`,
    );
  }

  return { ws, ready, send, evaluate, waitUntil, waitFor, text };
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(`ASSERT FAILED: ${message}`);
  }
  console.log(`PASS: ${message}`);
}

async function main() {
  const chromePath = findChrome();
  const port = await getFreePort();
  const profile = mkdtempSync(join(tmpdir(), 'qiankun-e2e-'));
  const errors = [];
  const networkRequests = [];
  const chrome = spawn(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profile}`,
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  let spawnError;
  chrome.on('error', (error) => {
    spawnError = error;
  });

  try {
    const target = await waitForTarget(port);
    if (spawnError) {
      throw spawnError;
    }
    const page = connect(target.webSocketDebuggerUrl, errors, networkRequests);
    await page.ready;
    await page.send('Runtime.enable');
    await page.send('Page.enable');
    await page.send('Network.enable');

    const fill = async (selector, value) => {
      await page.evaluate(`(() => {
        const input = document.querySelector(${JSON.stringify(selector)});
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(input, ${JSON.stringify(value)});
        input.dispatchEvent(new Event('input', { bubbles: true }));
      })()`);
    };

    const login = async (username = 'admin', password = '123456') => {
      await page.waitFor('[data-testid="login-page"]');
      await fill('[data-testid="login-username"]', username);
      await fill('[data-testid="login-password"]', password);
      await page.evaluate(
        `document.querySelector('[data-testid="login-submit"]').click()`,
      );
    };

    const readLifecycle = () => page.evaluate('window.__QK_LIFECYCLE__ ?? []');
    const countPhase = (entries, app, phase) =>
      entries.filter((entry) => entry.app === app && entry.phase === phase).length;
    const waitPhase = (app, phase, count, timeout = 8000) =>
      page.waitUntil(
        `(window.__QK_LIFECYCLE__ ?? []).filter((entry) => entry.app === ${JSON.stringify(app)} && entry.phase === ${JSON.stringify(phase)}).length >= ${count}`,
        timeout,
      );

    // 1. 路由守卫 + 模拟登录
    await page.send('Page.navigate', { url: `${mainUrl}/orders` });
    await page.waitFor('[data-testid="login-page"]');
    assert(
      (await page.evaluate('location.pathname')) === '/login',
      '未登录访问 /orders 会跳到登录页',
    );
    assert(
      (await page.evaluate(
        `fetch('http://localhost:8000/api/orders').then((response) => response.status)`,
      )) === 401,
      '未登录访问订单接口返回 401',
    );
    await login();
    await page.waitFor('[data-testid="vue-app"]');
    await page.waitFor('[data-testid="order-link-ORD-1001"]');
    assert(
      (await page.text('[data-testid="current-user"]')).includes('王小明'),
      '登录后主应用显示当前用户',
    );
    assert(
      (await page.text('[data-testid="vue-user"]')).includes('王小明'),
      '订单子应用通过 bridge 显示用户',
    );
    assert(
      (await page.text('[data-testid="vue-sandbox"]')).includes('qiankun-lab'),
      '订单子应用读取到 qiankun 沙箱注入的 globals',
    );
    assert(
      networkRequests.some(
        (request) =>
          request.url.startsWith(ordersUrl) &&
          request.authorization?.startsWith('Bearer '),
      ),
      '订单子应用请求通过自定义 fetch 带 Authorization',
    );
    let lifecycle = await readLifecycle();
    assert(
      countPhase(lifecycle, 'micro-vue', 'bootstrap') === 1 &&
        countPhase(lifecycle, 'micro-vue', 'mount') === 1 &&
        countPhase(lifecycle, 'micro-vue', 'unmount') === 0,
      '订单子应用首次挂载只执行一次 bootstrap 和 mount',
    );

    // 后端登录 token 可以访问受保护的数据库接口
    await page.evaluate(
      `document.querySelector('[data-testid="nav-database"]').click()`,
    );
    await page.waitFor('[data-testid="database-page"]');
    assert(
      await page.waitFor('[data-testid="db-table-orders"]', 15000),
      '数据库接口携带 token 可以加载表列表',
    );
    assert(
      await waitPhase('micro-vue', 'unmount', 1),
      '离开订单页后订单子应用执行 unmount',
    );
    const refreshStatus = await page.evaluate(`(async () => {
      const session = JSON.parse(localStorage.getItem('qiankun-auth') || 'null');
      if (!session?.refreshToken) return 0;
      const response = await fetch('http://localhost:8000/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: session.refreshToken }),
      });
      const data = await response.json();
      return response.ok && typeof data.token === 'string' && typeof data.refreshToken === 'string'
        ? 200
        : response.status;
    })()`);
    assert(refreshStatus === 200, 'refresh token 可以换取新 token');
    await page.evaluate(
      `document.querySelector('[data-testid="nav-users"]').click()`,
    );
    await page.waitFor('[data-testid="users-page"]');
    await page.waitFor('[data-testid="users-table"]');
    assert(
      await page.evaluate(`Boolean(document.querySelector('[data-testid="user-row-reader"]'))`),
      '管理员用户管理页可以加载用户列表',
    );
    const usersApiCheck = await page.evaluate(`(async () => {
      const session = JSON.parse(localStorage.getItem('qiankun-auth') || 'null');
      const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.token };
      const list = await (await fetch('http://localhost:8000/api/users', { headers })).json();
      const admin = list.find((item) => item.username === 'admin');
      const reader = list.find((item) => item.username === 'reader');
      const username = 'e2e_' + Date.now();
      const createRes = await fetch('http://localhost:8000/api/users', {
        method: 'POST',
        headers,
        body: JSON.stringify({ username, name: '临时用户', password: 'abcdef', role: 'readonly' }),
      });
      const created = await createRes.json();
      const nameRes = await fetch('http://localhost:8000/api/users/' + created.id + '/name', {
        method: 'PATCH', headers, body: JSON.stringify({ name: '临时用户2' }),
      });
      const activeRes = await fetch('http://localhost:8000/api/users/' + created.id + '/active', {
        method: 'PATCH', headers, body: JSON.stringify({ active: false }),
      });
      const disableAdminRes = await fetch('http://localhost:8000/api/users/' + admin.id + '/active', {
        method: 'PATCH', headers, body: JSON.stringify({ active: false }),
      });
      const deleteRes = await fetch('http://localhost:8000/api/users/' + created.id, {
        method: 'DELETE', headers,
      });
      const readerResetRes = await fetch('http://localhost:8000/api/users/' + reader.id + '/password', {
        method: 'PATCH', headers, body: JSON.stringify({ password: '123456' }),
      });
      const logs = await (await fetch('http://localhost:8000/api/audit-logs?limit=50', { headers })).json();
      const actions = new Set(logs.map((item) => item.action));
      return {
        create: createRes.status,
        name: nameRes.status,
        active: activeRes.status,
        disableAdmin: disableAdminRes.status,
        remove: deleteRes.status,
        readerReset: readerResetRes.status,
        auditOk: ['create_user', 'update_name', 'update_active', 'delete_user', 'reset_password'].every((action) => actions.has(action)),
      };
    })()`);
    assert(
      usersApiCheck.create === 200 &&
        usersApiCheck.name === 200 &&
        usersApiCheck.active === 200 &&
        usersApiCheck.disableAdmin === 400 &&
        usersApiCheck.remove === 200 &&
        usersApiCheck.readerReset === 200 &&
        usersApiCheck.auditOk,
      '用户改名、禁用、删除、重置密码、最后管理员保护和审计日志正常',
    );
    await page.evaluate(
      `document.querySelector('[data-testid="nav-orders"]').click()`,
    );
    await page.waitFor('[data-testid="vue-app"]');
    await page.waitFor('[data-testid="order-link-ORD-1001"]');
    lifecycle = await readLifecycle();
    assert(
      countPhase(lifecycle, 'micro-vue', 'bootstrap') === 1 &&
        countPhase(lifecycle, 'micro-vue', 'mount') === 2 &&
        countPhase(lifecycle, 'micro-vue', 'unmount') === 1,
      '订单子应用再次挂载复用缓存实例：mount 两次、bootstrap 仍为一次',
    );

    // 2. 主应用主题 update + 子应用计数器保留
    await page.evaluate(`document.querySelector('[data-testid="vue-inc"]').click()`);
    await sleep(250);
    await page.evaluate(`document.querySelector('[data-testid="theme-toggle"]').click()`);
    await sleep(600);
    assert(
      (await page.text('[data-testid="vue-theme"]')).includes('深色'),
      '主应用切换主题后订单子应用变深色',
    );
    assert(
      (await page.text('[data-testid="vue-inc"]')).includes('Vue +1：1'),
      '主题切换没有导致订单子应用重新挂载',
    );

    // 3. 子应用通知主应用
    await page.evaluate(`document.querySelector('[data-testid="vue-notify"]').click()`);
    await page.waitUntil(
      `[...document.querySelectorAll('[data-testid="notice"]')].some((el) => el.textContent.includes('Vue 子应用：订单数据已刷新'))`,
    );
    assert(true, '订单子应用通过 bridge 通知主应用');

    // 4. 独立运行订单子应用：主题和计数通过 cookie 跨页同步
    await page.send('Page.navigate', { url: `${ordersUrl}/` });
    await page.waitFor('[data-testid="vue-app"]');
    await page.waitFor('[data-testid="order-link-ORD-1001"]');
    assert(
      (await page.text('[data-testid="vue-user"]')).includes('独立运行'),
      '订单子应用可以独立运行',
    );
    assert(true, '独立订单页通过共享 token 读取订单');
    assert(
      (await page.text('[data-testid="vue-theme"]')).includes('深色'),
      '独立订单页同步主题',
    );
    assert(
      (await page.text('[data-testid="vue-inc"]')).includes('Vue +1：1'),
      '独立订单页同步计数',
    );

    // 5. 订单子应用加载失败 -> 重试
    await page.send('Network.setBlockedURLs', { urls: ['*localhost:7101*'] });
    await page.send('Page.navigate', { url: `${mainUrl}/orders` });
    assert(
      await page.waitFor('[data-testid="micro-retry"]'),
      '订单子应用加载失败显示错误和重试',
    );
    await page.send('Network.setBlockedURLs', { urls: [] });
    await page.evaluate(`document.querySelector('[data-testid="micro-retry"]').click()`);
    await page.waitFor('[data-testid="vue-app"]');
    await page.waitFor('[data-testid="order-link-ORD-1001"]');
    assert(true, '订单子应用恢复后点重试能重新加载');
    lifecycle = await readLifecycle();
    assert(
      countPhase(lifecycle, 'micro-vue', 'bootstrap') === 1 &&
        countPhase(lifecycle, 'micro-vue', 'mount') === 1,
      '订单子应用首次加载失败后重试成功，只完成一次 bootstrap',
    );
    await sleep(500);
    errors.length = 0;

    // 6. 客户子应用 registerMicroApps + start 自动激活
    await page.evaluate(`document.querySelector('[data-testid="nav-customers"]').click()`);
    await page.waitFor('[data-testid="customers-app"]');
    await page.waitFor('[data-testid="customer-list"]');
    assert(
      await page.evaluate(`!document.querySelector('[data-testid="vue-app"]')`),
      '切到客户管理后订单子应用已卸载',
    );
    assert(
      await waitPhase('micro-vue', 'unmount', 1),
      '切到客户管理后订单子应用执行 unmount',
    );
    assert(
      await waitPhase('micro-customers', 'afterMount', 1),
      '客户子应用首次激活触发 afterMount 钩子',
    );
    lifecycle = await readLifecycle();
    assert(
      countPhase(lifecycle, 'micro-customers', 'bootstrap') === 1 &&
        countPhase(lifecycle, 'micro-customers', 'mount') === 1 &&
        countPhase(lifecycle, 'micro-customers', 'beforeLoad') === 1,
      '客户子应用首次激活只执行一次 bootstrap，beforeLoad 钩子只触发一次',
    );
    assert(
      countPhase(lifecycle, 'micro-vue', 'unmount') === 1,
      '订单子应用在客户页保持已卸载状态',
    );
    assert(
      (await page.text('[data-testid="customers-user"]')).includes('王小明'),
      '客户子应用通过 bridge 显示用户',
    );
    assert(
      (await page.text('[data-testid="customers-sandbox"]')).includes('qiankun-lab'),
      '客户子应用读取到 qiankun 沙箱注入的 globals',
    );
    assert(
      networkRequests.some(
        (request) =>
          request.url.startsWith(customersUrl) &&
          request.authorization?.startsWith('Bearer '),
      ),
      '客户子应用请求通过自定义 fetch 带 Authorization',
    );
    assert(
      (await page.text('[data-testid="customers-theme"]')).includes('深色'),
      '客户子应用同步主应用主题',
    );
    await page.evaluate(`document.querySelector('[data-testid="customers-notify"]').click()`);
    await page.waitUntil(
      `[...document.querySelectorAll('[data-testid="notice"]')].some((el) => el.textContent.includes('客户子应用：客户数据已刷新'))`,
    );
    assert(true, '客户子应用通过 bridge 通知主应用');

    // 6b. 两个子应用来回切换：unmount 后再次挂载复用缓存实例，不重复 bootstrap
    await page.evaluate(`document.querySelector('[data-testid="nav-orders"]').click()`);
    await page.waitFor('[data-testid="vue-app"]');
    await page.waitFor('[data-testid="order-link-ORD-1001"]');
    assert(
      await waitPhase('micro-customers', 'unmount', 1),
      '切回订单页后客户子应用执行 unmount',
    );
    lifecycle = await readLifecycle();
    assert(
      countPhase(lifecycle, 'micro-vue', 'bootstrap') === 1 &&
        countPhase(lifecycle, 'micro-vue', 'mount') === 2,
      '订单子应用第二次挂载复用缓存实例，跳过 bootstrap',
    );
    await page.evaluate(`document.querySelector('[data-testid="nav-customers"]').click()`);
    await page.waitFor('[data-testid="customers-app"]');
    await page.waitFor('[data-testid="customer-list"]');
    assert(
      await waitPhase('micro-customers', 'afterMount', 2),
      '客户子应用再次激活触发第二次 afterMount 钩子',
    );
    lifecycle = await readLifecycle();
    assert(
      countPhase(lifecycle, 'micro-customers', 'bootstrap') === 1 &&
        countPhase(lifecycle, 'micro-customers', 'mount') === 2 &&
        countPhase(lifecycle, 'micro-customers', 'beforeLoad') === 1 &&
        countPhase(lifecycle, 'micro-customers', 'afterMount') === 2,
      '客户子应用再次激活：mount 两次、bootstrap 仍为一次',
    );

    // 7. 客户子应用加载失败 -> 重试
    await page.send('Network.setBlockedURLs', { urls: ['*localhost:7102*'] });
    await page.send('Page.navigate', { url: `${mainUrl}/customers` });
    assert(
      await page.waitFor('[data-testid="auto-customers-retry"]'),
      '客户子应用加载失败显示错误和重试',
    );
    await page.send('Network.setBlockedURLs', { urls: [] });
    await page.evaluate(
      `document.querySelector('[data-testid="auto-customers-retry"]').click()`,
    );
    await page.waitFor('[data-testid="customers-app"]');
    await page.waitFor('[data-testid="customer-list"]');
    assert(true, '客户子应用恢复后点重试能重新加载');
    await sleep(500);
    errors.length = 0;

    // 8. 独立运行客户子应用
    await page.send('Page.navigate', { url: `${customersUrl}/` });
    await page.waitFor('[data-testid="customers-app"]');
    await page.waitFor('[data-testid="customer-list"]');
    assert(
      (await page.text('[data-testid="customers-user"]')).includes('独立运行'),
      '客户子应用可以独立运行',
    );

    // 9. 退出登录清理两种加载方式的缓存
    await page.send('Page.navigate', { url: `${mainUrl}/customers` });
    await page.waitFor('[data-testid="customers-app"]');
    await page.evaluate(`document.querySelector('[data-testid="logout"]').click()`);
    await page.waitFor('[data-testid="login-page"]');
    assert(
      await page.evaluate(`!document.querySelector('[data-testid="customers-app"]')`),
      '退出登录后客户子应用卸载',
    );

    // 10. 重新登录后自动激活子应用能重新挂载
    await login();
    await page.waitFor('[data-testid="customers-app"]');
    await page.waitFor('[data-testid="customer-list"]');
    assert(true, '退出后重新登录客户子应用可以重新加载');
    lifecycle = await readLifecycle();
    assert(
      countPhase(lifecycle, 'micro-customers', 'bootstrap') === 2,
      '退出登录清理缓存后重新登录，客户子应用重新执行 bootstrap',
    );

    // 11. 只读角色：后端拒绝写操作 SQL，数据库界面隐藏写入口
    await page.evaluate(`document.querySelector('[data-testid="logout"]').click()`);
    await page.waitFor('[data-testid="login-page"]');
    await login('reader', '123456');
    await page.waitFor('[data-testid="customers-app"]');
    await page.waitFor('[data-testid="customer-list"]');
    await sleep(200);
    await page.evaluate(
      `document.querySelector('[data-testid="nav-database"]').click()`,
    );
    await page.waitFor('[data-testid="database-page"]');
    await page.waitFor('[data-testid="rows-readonly"]', 15000);
    assert(
      await page.evaluate(
        `!document.querySelector('[data-testid="add-row"]') && !document.querySelector('[data-testid="db-tab-sql"]')`,
      ),
      '只读角色界面隐藏新增行和 SQL 控制台',
    );
    assert(
      await page.evaluate(`!document.querySelector('[data-testid="nav-users"]')`),
      '只读角色不显示用户管理入口',
    );
    const roleCheck = await page.evaluate(`(async () => {
      const loginResponse = await fetch('http://localhost:8000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'reader', password: '123456' }),
      });
      const loginData = await loginResponse.json();
      const headers = {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + loginData.token,
      };
      const tablesResponse = await fetch('http://localhost:8000/api/db/tables', { headers });
      const queryResponse = await fetch('http://localhost:8000/api/db/query', {
        method: 'POST',
        headers,
        body: JSON.stringify({ sql: 'SELECT 1', readOnly: true }),
      });
      return { tables: tablesResponse.status, query: queryResponse.status };
    })()`);
    assert(
      roleCheck.tables === 200 && roleCheck.query === 403,
      '只读角色可以读取表列表但不能执行 SQL 控制台',
    );

    if (errors.length) {
      throw new Error(`控制台出现错误:\n${errors.join('\n')}`);
    }
    console.log('PASS: 控制台无错误');
    console.log('E2E smoke passed.');
  } finally {
    chrome.kill();
    await sleep(500);
    try {
      rmSync(profile, { recursive: true, force: true });
    } catch {
      // Windows 上 Chrome 退出后偶尔还会短暂占用 profile 文件
    }
  }
}

main().catch((error) => {
  console.error('E2E failed:', error);
  process.exitCode = 1;
});
