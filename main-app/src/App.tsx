import { css } from '@emotion/css';
import type { ReactNode } from 'react';
import {
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import HomePage from './pages/HomePage';
import DatabasePage from './pages/DatabasePage';
import LoginPage from './pages/LoginPage';
import UsersPage from './pages/UsersPage';
import MicroAppHost from './micro/MicroAppHost';
import AutoCustomersHost from './micro/AutoCustomersHost';
import { microApps } from './micro/appRegistry';
import { unloadApplication, unloadMicroApp } from 'qiankun';
import {
  dismissNotice,
  logout,
  toggleTheme,
  useAppState,
} from './stores/appStore';

const shell = css({
  display: 'grid',
  gridTemplateColumns: '220px minmax(0, 1fr)',
  minHeight: '100vh',
  background: '#f4f5fb',
  color: '#1f2937',
  fontFamily:
    "'Inter', 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif",

  '@media (max-width: 760px)': {
    gridTemplateColumns: 'minmax(0, 1fr)',
    gridTemplateRows: 'auto minmax(0, 1fr)',
  },
});

const sidebar = css({
  display: 'flex',
  flexDirection: 'column',
  gap: 28,
  padding: '26px 16px',
  background: '#111827',
  color: '#f9fafb',

  '@media (max-width: 760px)': {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: '12px 16px',
  },
});

const brand = css({
  display: 'flex',
  alignItems: 'center',
  gap: 10,
});

const brandMark = css({
  width: 34,
  height: 34,
  flex: '0 0 34px',
  display: 'grid',
  placeItems: 'center',
  borderRadius: 10,
  background: 'linear-gradient(135deg, #818cf8, #22d3ee)',
  color: '#0b1020',
  fontSize: 17,
  fontWeight: 800,
});

const brandText = css({
  display: 'flex',
  flexDirection: 'column',
  lineHeight: 1.25,

  strong: {
    fontSize: 14,
    fontWeight: 700,
  },

  span: {
    marginTop: 2,
    color: '#9ca3af',
    fontSize: 10.5,
  },

  '@media (max-width: 760px)': {
    span: {
      display: 'none',
    },
  },
});

const nav = css({
  display: 'flex',
  flexDirection: 'column',
  gap: 6,

  '@media (max-width: 760px)': {
    flexDirection: 'row',
    gap: 4,
  },
});

const navLink = css({
  padding: '10px 12px',
  borderRadius: 9,
  color: '#9ca3af',
  fontSize: 13,
  fontWeight: 600,
  transition:
    'background-color 0.15s ease, color 0.15s ease',

  '&:hover': {
    color: '#f9fafb',
    background: 'rgba(255, 255, 255, 0.06)',
  },

  '@media (max-width: 760px)': {
    padding: '7px 10px',
  },
});

const navLinkActive = css({
  color: '#ffffff',
  background: '#4f46e5',

  '&:hover': {
    color: '#ffffff',
    background: '#4f46e5',
  },
});

const sideNote = css({
  marginTop: 'auto',
  color: '#6b7280',
  fontSize: 11,

  '@media (max-width: 760px)': {
    display: 'none',
  },
});

const workspace = css({
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
});

const topbar = css({
  height: 60,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
  padding: '0 24px',
  borderBottom: '1px solid #e5e7eb',
  background: '#ffffff',
  color: '#111827',
  fontSize: 15,
  fontWeight: 700,

  '@media (max-width: 760px)': {
    padding: '0 16px',
  },
});

const shellDark = css({
  background: '#0f172a',
  color: '#e5e7eb',
});

const topbarDark = css({
  borderBottomColor: '#1f2937',
  background: '#111827',
  color: '#f9fafb',
});

const topbarActions = css({
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  whiteSpace: 'nowrap',
});

const themeButton = css({
  padding: '6px 10px',
  border: '1px solid #d1d5db',
  borderRadius: 8,
  background: 'transparent',
  color: 'inherit',
  fontSize: 12,
  fontWeight: 600,

  '&:hover': {
    borderColor: '#818cf8',
  },
});

const logoutButton = css({
  padding: '6px 10px',
  border: '1px solid #d1d5db',
  borderRadius: 8,
  background: 'transparent',
  color: 'inherit',
  fontSize: 12,
  fontWeight: 600,

  '&:hover': {
    borderColor: '#fca5a5',
    color: '#dc2626',
  },
});

const userBadge = css({
  color: 'inherit',
  fontSize: 12,
  opacity: 0.8,

  '@media (max-width: 760px)': {
    display: 'none',
  },
});

const content = css({
  flex: 1,
  padding: 24,

  '@media (max-width: 760px)': {
    padding: 16,
  },
});

const toastStack = css({
  position: 'fixed',
  top: 76,
  right: 24,
  zIndex: 20,
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  maxWidth: 320,
});

const toast = css({
  display: 'flex',
  alignItems: 'flex-start',
  gap: 10,
  padding: '10px 12px',
  borderRadius: 10,
  background: '#ffffff',
  color: '#111827',
  fontSize: 12.5,
  lineHeight: 1.6,
  boxShadow: '0 14px 32px -18px rgba(17, 24, 39, 0.5)',
  borderLeft: '3px solid #0f9f6e',
});

const toastError = css({
  borderLeftColor: '#dc2626',
});

const toastInfo = css({
  borderLeftColor: '#4f46e5',
});

const toastClose = css({
  marginLeft: 'auto',
  padding: 0,
  border: 'none',
  background: 'transparent',
  color: '#9ca3af',
  fontSize: 14,
  lineHeight: 1,

  '&:hover': {
    color: '#374151',
  },
});

const navClassName = ({ isActive }: { isActive: boolean }) =>
  isActive ? `${navLink} ${navLinkActive}` : navLink;

function Shell() {
  const { pathname } = useLocation();
  const { user, theme, notices } = useAppState();
  const pageTitle = pathname.startsWith('/orders')
    ? '订单管理'
    : pathname.startsWith('/customers')
      ? '客户管理'
      : pathname.startsWith('/users')
        ? '用户管理'
      : pathname.startsWith('/database')
        ? '数据库'
        : '首页';
  const dark = theme === 'dark';
  const isAdmin = user?.roles.includes('管理员') ?? false;

  async function handleLogout() {
    try {
      // 两种加载方式清理缓存的方法不同：loadMicroApp 用 unloadMicroApp，
      // registerMicroApps 注册的应用用 unloadApplication。先卸载再清会话，
      // 防止子应用仍挂载时主应用已经跳到登录页。
      await Promise.all(
        [
          unloadMicroApp(microApps.orders.name),
          unloadApplication(microApps.customers.name),
        ],
      );
    } catch (error) {
      console.warn('[main-app] 清理子应用缓存失败:', error);
    }
    logout();
  }

  return (
    <div className={dark ? `${shell} ${shellDark}` : shell}>
      <aside className={sidebar}>
        <div className={brand}>
          <span className={brandMark} aria-hidden="true">
            Q
          </span>
          <span className={brandText}>
            <strong>Qiankun Lab</strong>
            <span>React 主应用</span>
          </span>
        </div>

        <nav className={nav} aria-label="主导航">
          <NavLink to="/" end className={navClassName} data-testid="nav-home">
            首页
          </NavLink>
          <NavLink
            to="/orders"
            className={navClassName}
            data-testid="nav-orders"
          >
            订单管理
          </NavLink>
          <NavLink
            to="/customers"
            className={navClassName}
            data-testid="nav-customers"
          >
            客户管理
          </NavLink>
          {isAdmin && (
            <NavLink
              to="/users"
              className={navClassName}
              data-testid="nav-users"
            >
              用户管理
            </NavLink>
          )}
          <NavLink
            to="/database"
            className={navClassName}
            data-testid="nav-database"
          >
            数据库
          </NavLink>
        </nav>

        <span className={sideNote}>qiankun 3.1.0</span>
      </aside>

      <div className={workspace}>
        <header className={dark ? `${topbar} ${topbarDark}` : topbar}>
          <span>{pageTitle}</span>
          <div className={topbarActions}>
            <span className={userBadge} data-testid="current-user">
              {user ? `${user.name} · ${user.roles.join(' / ')}` : '未登录'}
            </span>
            <button
              type="button"
              className={themeButton}
              onClick={toggleTheme}
              data-testid="theme-toggle"
            >
              主题：{dark ? '深色' : '浅色'}
            </button>
            <button
              type="button"
              className={logoutButton}
              onClick={() => void handleLogout()}
              data-testid="logout"
            >
              退出
            </button>
          </div>
        </header>
        <main className={content}>
          <AutoCustomersHost visible={pathname.startsWith('/customers')} />
          <Outlet />
        </main>
      </div>

      <div className={toastStack} aria-live="polite" data-testid="notice-stack">
        {notices.map((notice) => (
          <div
            key={notice.id}
            className={
              notice.type === 'error'
                ? `${toast} ${toastError}`
                : notice.type === 'info'
                  ? `${toast} ${toastInfo}`
                  : toast
            }
            data-testid="notice"
          >
            <span>{notice.message}</span>
            <button
              type="button"
              className={toastClose}
              aria-label="关闭提示"
              onClick={() => dismissNotice(notice.id)}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAppState();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <>{children}</>;
}

function RequireAdmin({ children }: { children: ReactNode }) {
  const { user } = useAppState();

  if (!user?.roles.includes('管理员')) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function App() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route
        element={
          <RequireAuth>
            <Shell />
          </RequireAuth>
        }
      >
        <Route index element={<HomePage />} />
        <Route path="orders/*" element={<MicroAppHost appKey="orders" />} />
        <Route
          path="customers/*"
          element={<></>}
        />
        <Route path="database" element={<DatabasePage />} />
        <Route
          path="users"
          element={
            <RequireAdmin>
              <UsersPage />
            </RequireAdmin>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default App;
