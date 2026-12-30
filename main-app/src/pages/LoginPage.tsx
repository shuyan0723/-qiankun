import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { css } from '@emotion/css';
import {
  DEMO_PASSWORD,
  DEMO_USERNAME,
  login,
  useAppState,
} from '../stores/appStore';

const page = css({
  minHeight: '100vh',
  display: 'grid',
  placeItems: 'center',
  padding: 24,
  background:
    'radial-gradient(700px 360px at 15% 15%, rgba(129, 140, 248, 0.32), transparent 65%), radial-gradient(620px 340px at 90% 85%, rgba(34, 211, 238, 0.22), transparent 65%), #0b1020',
  color: '#f9fafb',
  fontFamily:
    "'Inter', 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif",
});

const card = css({
  width: 'min(100%, 430px)',
  padding: '34px 32px 30px',
  border: '1px solid rgba(148, 163, 184, 0.22)',
  borderRadius: 22,
  background: 'rgba(15, 23, 42, 0.92)',
  boxShadow: '0 30px 80px -30px rgba(0, 0, 0, 0.75)',
  backdropFilter: 'blur(18px)',
});

const brand = css({
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  marginBottom: 28,
});

const brandMark = css({
  width: 36,
  height: 36,
  display: 'grid',
  placeItems: 'center',
  borderRadius: 11,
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
    color: '#94a3b8',
    fontSize: 10.5,
  },
});

const eyebrow = css({
  color: '#a5b4fc',
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.14em',
  textTransform: 'uppercase',
});

const title = css({
  margin: '8px 0 8px',
  color: '#ffffff',
  fontSize: 28,
  fontWeight: 800,
  letterSpacing: '-0.025em',
});

const lead = css({
  margin: '0 0 24px',
  color: '#94a3b8',
  fontSize: 13,
  lineHeight: 1.7,
});

const form = css({
  display: 'flex',
  flexDirection: 'column',
  gap: 15,
});

const field = css({
  display: 'flex',
  flexDirection: 'column',
  gap: 7,
});

const label = css({
  color: '#cbd5e1',
  fontSize: 12,
  fontWeight: 600,
});

const input = css({
  width: '100%',
  height: 42,
  padding: '0 12px',
  border: '1px solid #334155',
  borderRadius: 10,
  outline: 'none',
  background: '#0f172a',
  color: '#f8fafc',
  fontSize: 13,
  transition: 'border-color 0.15s ease, box-shadow 0.15s ease',

  '&::placeholder': {
    color: '#64748b',
  },

  '&:focus': {
    borderColor: '#818cf8',
    boxShadow: '0 0 0 3px rgba(129, 140, 248, 0.18)',
  },
});

const error = css({
  margin: 0,
  padding: '9px 11px',
  border: '1px solid rgba(248, 113, 113, 0.4)',
  borderRadius: 9,
  background: 'rgba(127, 29, 29, 0.35)',
  color: '#fecaca',
  fontSize: 12,
  lineHeight: 1.6,
});

const submit = css({
  height: 43,
  border: 'none',
  borderRadius: 10,
  background: 'linear-gradient(135deg, #6366f1, #22d3ee)',
  color: '#07101f',
  fontSize: 13,
  fontWeight: 800,
  letterSpacing: '0.02em',
  boxShadow: '0 14px 30px -16px rgba(99, 102, 241, 0.9)',

  '&:hover': {
    filter: 'brightness(1.06)',
  },

  '&:disabled': {
    opacity: 0.65,
    cursor: 'wait',
  },
});

const hint = css({
  margin: '20px 0 0',
  paddingTop: 16,
  borderTop: '1px dashed #334155',
  color: '#94a3b8',
  fontSize: 11.5,
  lineHeight: 1.7,

  code: {
    padding: '2px 5px',
    borderRadius: 5,
    background: '#1e293b',
    color: '#c7d2fe',
  },
});

function LoginPage() {
  const { user } = useAppState();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState(DEMO_USERNAME);
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ??
    '/';
  const target = from === '/login' ? '/' : from;

  if (user) {
    return <Navigate to={target} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage('');
    const result = await login(username, password);
    if (!result.ok) {
      setErrorMessage(result.message);
      setSubmitting(false);
      return;
    }
    navigate(target, { replace: true });
  };

  return (
    <main className={page} data-testid="login-page">
      <section className={card}>
        <div className={brand}>
          <span className={brandMark} aria-hidden="true">
            Q
          </span>
          <span className={brandText}>
            <strong>Qiankun Lab</strong>
            <span>React 主应用</span>
          </span>
        </div>

        <span className={eyebrow}>Demo Access</span>
        <h1 className={title}>登录运营后台</h1>
        <p className={lead}>
          这是演示登录：账号密码由后端 `/api/auth/login` 校验，token 保存在浏览器
          localStorage，刷新页面或刷新子应用后仍然有效。
        </p>

        <form className={form} onSubmit={handleSubmit}>
          <label className={field} htmlFor="login-username">
            <span className={label}>用户名</span>
            <input
              id="login-username"
              className={input}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="请输入用户名"
              autoComplete="username"
              data-testid="login-username"
            />
          </label>

          <label className={field} htmlFor="login-password">
            <span className={label}>密码</span>
            <input
              id="login-password"
              className={input}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="请输入密码"
              autoComplete="current-password"
              data-testid="login-password"
            />
          </label>

          {errorMessage ? (
            <p className={error} role="alert" data-testid="login-error">
              {errorMessage}
            </p>
          ) : null}

          <button
            type="submit"
            className={submit}
            disabled={submitting}
            data-testid="login-submit"
          >
            {submitting ? '正在登录…' : '登录'}
          </button>
        </form>

        <p className={hint}>
          管理员：<code>{DEMO_USERNAME}</code> / <code>{DEMO_PASSWORD}</code>；
          只读账号：<code>reader</code> / <code>123456</code>。只读账号可以查看
          数据库，但不能新增、编辑、删除行或使用 SQL 控制台。
        </p>
      </section>
    </main>
  );
}

export default LoginPage;
