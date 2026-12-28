import { css } from '@emotion/css';
import {
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import HomePage from './pages/HomePage';
import MicroAppHost from './micro/MicroAppHost';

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

const content = css({
  flex: 1,
  padding: 24,

  '@media (max-width: 760px)': {
    padding: 16,
  },
});

const navClassName = ({ isActive }: { isActive: boolean }) =>
  isActive ? `${navLink} ${navLinkActive}` : navLink;

function Shell() {
  const { pathname } = useLocation();
  const pageTitle = pathname.startsWith('/orders') ? '订单管理' : '首页';

  return (
    <div className={shell}>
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
        </nav>

        <span className={sideNote}>qiankun 3.1.0</span>
      </aside>

      <div className={workspace}>
        <header className={topbar}>{pageTitle}</header>
        <main className={content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<HomePage />} />
        <Route path="orders/*" element={<MicroAppHost />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default App;
