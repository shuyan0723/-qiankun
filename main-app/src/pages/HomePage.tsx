import { Link } from 'react-router-dom';
import { css } from '@emotion/css';

const page = css({
  maxWidth: 880,
  margin: '0 auto',
  padding: '36px 32px',
  border: '1px solid #e4e7f0',
  borderRadius: 20,
  background:
    'radial-gradient(520px 220px at 100% 0%, rgba(99, 102, 241, 0.12), transparent 70%), #ffffff',
  boxShadow: '0 18px 42px -28px rgba(17, 24, 39, 0.3)',

  '@media (max-width: 760px)': {
    padding: '26px 20px',
  },
});

const eyebrow = css({
  display: 'inline-flex',
  padding: '5px 10px',
  borderRadius: 999,
  background: '#eef0ff',
  color: '#4f46e5',
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
});

const title = css({
  margin: '14px 0 10px',
  color: '#111827',
  fontSize: 'clamp(28px, 4vw, 40px)',
  fontWeight: 800,
  lineHeight: 1.2,
  letterSpacing: '-0.03em',
});

const lead = css({
  maxWidth: 640,
  margin: 0,
  color: '#4b5563',
  fontSize: 14,
  lineHeight: 1.8,
});

const actions = css({
  display: 'flex',
  flexWrap: 'wrap',
  gap: 10,
  marginTop: 22,
});

const primaryButton = css({
  display: 'inline-flex',
  alignItems: 'center',
  padding: '10px 16px',
  borderRadius: 10,
  background: '#4f46e5',
  color: '#ffffff',
  fontSize: 13,
  fontWeight: 600,
  boxShadow: '0 10px 24px -14px rgba(79, 70, 229, 0.85)',

  '&:hover': {
    filter: 'brightness(1.06)',
  },
});

const secondaryButton = css({
  display: 'inline-flex',
  alignItems: 'center',
  padding: '10px 16px',
  border: '1px solid #d9deea',
  borderRadius: 10,
  background: '#ffffff',
  color: '#344054',
  fontSize: 13,
  fontWeight: 600,

  '&:hover': {
    borderColor: '#b9c2d6',
    background: '#f8fafc',
  },
});

const progress = css({
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  marginTop: 26,
  paddingTop: 18,
  borderTop: '1px dashed #e4e7f0',

  p: {
    margin: 0,
    color: '#6b7280',
    fontSize: 12,
    lineHeight: 1.7,
  },

  strong: {
    color: '#374151',
  },
});

function HomePage() {
  return (
    <section className={page} data-testid="home-page">
      <span className={eyebrow}>qiankun 3.1.0 · React 19</span>
      <h1 className={title}>React 主应用</h1>
      <p className={lead}>
        主应用负责页面外壳和路由；进入「订单管理」时，通过 loadMicroApp 加载 Vue 3
        子应用，离开时卸载。子应用仍然可以单独访问 7101。
      </p>
      <div className={actions}>
        <Link to="/orders" className={primaryButton} data-testid="go-orders">
          进入订单管理 →
        </Link>
        <Link
          to="/database"
          className={secondaryButton}
          data-testid="go-database"
        >
          打开数据库浏览器
        </Link>
      </div>
      <div className={progress}>
        <p>
          <strong>当前进度：</strong>用户登录与角色权限、管理员用户管理、token 刷新、订单/数据库接口鉴权、loadMicroApp 订单子应用、registerMicroApps 自动激活客户子应用、bridge 通信、加载失败兜底、Nginx 部署验证和 E2E 冒烟脚本已接入
        </p>
        <p>
          <strong>下一步：</strong>补充用户禁用/删除和操作审计日志
        </p>
      </div>
    </section>
  );
}

export default HomePage;
