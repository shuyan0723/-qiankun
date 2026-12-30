import { useEffect, useState, type FormEvent } from 'react';
import { css } from '@emotion/css';
import {
  createUser,
  deleteUser,
  fetchAuditLogs,
  fetchUsers,
  resetUserPassword,
  updateUserActive,
  updateUserName,
  updateUserRole,
  type AuditLog,
  type ManagedUser,
  type UserRole,
} from '../api/users';

const actionLabel: Record<string, string> = {
  login_success: '登录成功',
  login_failed: '登录失败',
  create_user: '新增用户',
  update_role: '修改角色',
  reset_password: '重置密码',
  update_name: '修改姓名',
  update_active: '启用/禁用用户',
  delete_user: '删除用户',
};

const page = css({
  maxWidth: 960,
  margin: '0 auto',
  display: 'flex',
  flexDirection: 'column',
  gap: 14,
});

const title = css({
  margin: 0,
  color: '#111827',
  fontSize: 24,
  fontWeight: 800,
});

const subtitle = css({
  margin: '6px 0 0',
  color: '#6b7280',
  fontSize: 12.5,
  lineHeight: 1.7,
});

const card = css({
  padding: 16,
  border: '1px solid #e4e7f0',
  borderRadius: 14,
  background: '#ffffff',
});

const formRow = css({
  display: 'grid',
  gridTemplateColumns: 'repeat(4, minmax(0, 1fr)) auto',
  gap: 10,
  alignItems: 'end',

  '@media (max-width: 760px)': {
    gridTemplateColumns: 'minmax(0, 1fr)',
  },
});

const field = css({
  display: 'flex',
  flexDirection: 'column',
  gap: 5,
  color: '#475467',
  fontSize: 11.5,
});

const input = css({
  height: 34,
  minWidth: 0,
  padding: '0 10px',
  border: '1px solid #d9deea',
  borderRadius: 8,
  color: '#111827',
  fontSize: 12.5,

  '&:focus': {
    outline: 'none',
    borderColor: '#818cf8',
    boxShadow: '0 0 0 3px rgba(99, 102, 241, 0.15)',
  },
});

const button = css({
  height: 34,
  padding: '0 12px',
  border: '1px solid #d9deea',
  borderRadius: 8,
  background: '#ffffff',
  color: '#344054',
  fontSize: 12,
  fontWeight: 600,

  '&:hover:not(:disabled)': {
    borderColor: '#b9c2d6',
    background: '#f8fafc',
  },

  '&:disabled': {
    opacity: 0.5,
    cursor: 'not-allowed',
  },
});

const primaryButton = css({
  borderColor: '#4f46e5',
  background: '#4f46e5',
  color: '#ffffff',

  '&:hover:not(:disabled)': {
    borderColor: '#4338ca',
    background: '#4338ca',
  },
});

const errorBox = css({
  padding: '9px 11px',
  border: '1px solid #f4c7c3',
  borderRadius: 9,
  background: '#fef3f2',
  color: '#b42318',
  fontSize: 12.5,
});

const okBox = css({
  padding: '9px 11px',
  border: '1px solid #b7e4cf',
  borderRadius: 9,
  background: '#eefbf4',
  color: '#087f5b',
  fontSize: 12.5,
});

const tableWrap = css({
  overflowX: 'auto',
  border: '1px solid #e4e7f0',
  borderRadius: 10,
});

const table = css({
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: 12.5,

  th: {
    padding: '9px 12px',
    borderBottom: '1px solid #e4e7f0',
    background: '#f8faff',
    color: '#475467',
    fontSize: 11,
    fontWeight: 700,
    textAlign: 'left',
    whiteSpace: 'nowrap',
  },

  td: {
    padding: '10px 12px',
    borderTop: '1px solid #eef2f7',
    color: '#111827',
    verticalAlign: 'middle',
  },

  'tbody tr:first-child td': {
    borderTop: 'none',
  },
});

const rowActions = css({
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  flexWrap: 'wrap',
});

const resetPanel = css({
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  flexWrap: 'wrap',
  marginTop: 12,
  padding: 10,
  border: '1px solid #eef2f7',
  borderRadius: 10,
  background: '#f8faff',
  fontSize: 12,
});

const sectionTitle = css({
  margin: '0 0 12px',
  color: '#111827',
  fontSize: 16,
  fontWeight: 800,
});

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function UsersPage() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [newUser, setNewUser] = useState({
    username: '',
    name: '',
    password: '',
    role: 'readonly' as UserRole,
  });
  const [resetTarget, setResetTarget] = useState<ManagedUser | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [nameTarget, setNameTarget] = useState<ManagedUser | null>(null);
  const [newName, setNewName] = useState('');
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [auditError, setAuditError] = useState<string | null>(null);

  async function loadUsers() {
    setLoading(true);
    setError(null);
    try {
      setUsers(await fetchUsers());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }

  async function loadAuditLogs() {
    try {
      setAuditLogs(await fetchAuditLogs());
      setAuditError(null);
    } catch (logError) {
      setAuditError(getErrorMessage(logError));
    }
  }

  useEffect(() => {
    void loadUsers();
    void loadAuditLogs();
  }, []);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setActionError(null);
    setStatusMessage(null);
    try {
      const created = await createUser(newUser);
      setUsers((current) => [...current, created]);
      setNewUser({ username: '', name: '', password: '', role: 'readonly' });
      setStatusMessage(`已创建用户 ${created.username}`);
      void loadAuditLogs();
    } catch (createError) {
      setActionError(getErrorMessage(createError));
    } finally {
      setBusy(false);
    }
  }

  async function handleRoleChange(user: ManagedUser, role: UserRole) {
    setBusy(true);
    setActionError(null);
    setStatusMessage(null);
    try {
      const updated = await updateUserRole(user.id, role);
      setUsers((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setStatusMessage(`已更新 ${updated.username} 的角色`);
      void loadAuditLogs();
    } catch (roleError) {
      setActionError(getErrorMessage(roleError));
    } finally {
      setBusy(false);
    }
  }

  async function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resetTarget) {
      return;
    }
    setBusy(true);
    setActionError(null);
    setStatusMessage(null);
    try {
      await resetUserPassword(resetTarget.id, resetPassword);
      setStatusMessage(`已重置 ${resetTarget.username} 的密码`);
      setResetTarget(null);
      setResetPassword('');
      void loadAuditLogs();
    } catch (resetError) {
      setActionError(getErrorMessage(resetError));
    } finally {
      setBusy(false);
    }
  }

  async function handleNameSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!nameTarget) {
      return;
    }
    setBusy(true);
    setActionError(null);
    setStatusMessage(null);
    try {
      const updated = await updateUserName(nameTarget.id, newName);
      setUsers((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setStatusMessage(`已修改 ${updated.username} 的姓名`);
      setNameTarget(null);
      setNewName('');
      void loadAuditLogs();
    } catch (nameError) {
      setActionError(getErrorMessage(nameError));
    } finally {
      setBusy(false);
    }
  }

  async function handleActiveChange(user: ManagedUser, active: boolean) {
    setBusy(true);
    setActionError(null);
    setStatusMessage(null);
    try {
      const updated = await updateUserActive(user.id, active);
      setUsers((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setStatusMessage(`已${active ? '启用' : '禁用'}用户 ${updated.username}`);
      void loadAuditLogs();
    } catch (activeError) {
      setActionError(getErrorMessage(activeError));
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(user: ManagedUser) {
    if (!window.confirm(`确认删除用户 ${user.username} 吗？`)) {
      return;
    }
    setBusy(true);
    setActionError(null);
    setStatusMessage(null);
    try {
      await deleteUser(user.id);
      setUsers((current) => current.filter((item) => item.id !== user.id));
      setStatusMessage(`已删除用户 ${user.username}`);
      if (resetTarget?.id === user.id) {
        setResetTarget(null);
      }
      if (nameTarget?.id === user.id) {
        setNameTarget(null);
      }
      void loadAuditLogs();
    } catch (deleteError) {
      setActionError(getErrorMessage(deleteError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={page} data-testid="users-page">
      <header>
        <h1 className={title}>用户管理</h1>
        <p className={subtitle}>
          管理演示用户、角色、状态和密码；所有接口都需要管理员 token。
        </p>
      </header>

      {actionError && <div className={errorBox}>{actionError}</div>}
      {statusMessage && <div className={okBox}>{statusMessage}</div>}

      <form className={card} onSubmit={handleCreate}>
        <div className={formRow}>
          <label className={field}>
            用户名
            <input
              className={input}
              data-testid="new-user-username"
              value={newUser.username}
              onChange={(event) =>
                setNewUser({ ...newUser, username: event.target.value })
              }
            />
          </label>
          <label className={field}>
            姓名
            <input
              className={input}
              data-testid="new-user-name"
              value={newUser.name}
              onChange={(event) =>
                setNewUser({ ...newUser, name: event.target.value })
              }
            />
          </label>
          <label className={field}>
            初始密码
            <input
              className={input}
              type="password"
              data-testid="new-user-password"
              value={newUser.password}
              onChange={(event) =>
                setNewUser({ ...newUser, password: event.target.value })
              }
            />
          </label>
          <label className={field}>
            角色
            <select
              className={input}
              data-testid="new-user-role"
              value={newUser.role}
              onChange={(event) =>
                setNewUser({ ...newUser, role: event.target.value as UserRole })
              }
            >
              <option value="readonly">只读</option>
              <option value="admin">管理员</option>
            </select>
          </label>
          <button
            type="submit"
            className={`${button} ${primaryButton}`}
            data-testid="new-user-submit"
            disabled={busy}
          >
            新增用户
          </button>
        </div>
      </form>

      <div className={card}>
        {error && (
          <div className={errorBox} data-testid="users-error">
            {error}
          </div>
        )}
        {loading && <p>正在加载用户…</p>}
        {!loading && !error && (
          <div className={tableWrap}>
            <table className={table} data-testid="users-table">
              <thead>
                <tr>
                  <th>用户名</th>
                  <th>姓名</th>
                  <th>角色</th>
                  <th>状态</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} data-testid={`user-row-${user.username}`}>
                    <td>{user.username}</td>
                    <td>{user.name}</td>
                    <td>
                      <select
                        className={input}
                        data-testid={`user-role-${user.username}`}
                        value={user.role}
                        disabled={busy}
                        onChange={(event) =>
                          void handleRoleChange(
                            user,
                            event.target.value as UserRole,
                          )
                        }
                      >
                        <option value="admin">管理员</option>
                        <option value="readonly">只读</option>
                      </select>
                    </td>
                    <td>{user.active ? '启用' : '已禁用'}</td>
                    <td>
                      <div className={rowActions}>
                        <button
                          type="button"
                          className={button}
                          data-testid={`user-name-${user.username}`}
                          disabled={busy}
                          onClick={() => {
                            setNameTarget(user);
                            setNewName(user.name);
                            setActionError(null);
                            setStatusMessage(null);
                          }}
                        >
                          改名
                        </button>
                        <button
                          type="button"
                          className={button}
                          data-testid={`user-reset-${user.username}`}
                          disabled={busy}
                          onClick={() => {
                            setResetTarget(user);
                            setResetPassword('');
                            setActionError(null);
                            setStatusMessage(null);
                          }}
                        >
                          重置密码
                        </button>
                        <button
                          type="button"
                          className={button}
                          data-testid={`user-active-${user.username}`}
                          disabled={busy}
                          onClick={() =>
                            void handleActiveChange(user, !user.active)
                          }
                        >
                          {user.active ? '禁用' : '启用'}
                        </button>
                        <button
                          type="button"
                          className={button}
                          data-testid={`user-delete-${user.username}`}
                          disabled={busy}
                          onClick={() => void handleDelete(user)}
                        >
                          删除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {resetTarget && (
          <form className={resetPanel} onSubmit={handleResetPassword}>
            <span>重置 {resetTarget.username} 的密码</span>
            <input
              className={input}
              type="password"
              placeholder="新密码（至少 6 位）"
              value={resetPassword}
              onChange={(event) => setResetPassword(event.target.value)}
              data-testid="reset-password-input"
            />
            <button
              type="submit"
              className={`${button} ${primaryButton}`}
              data-testid="reset-password-submit"
              disabled={busy}
            >
              确认
            </button>
            <button
              type="button"
              className={button}
              onClick={() => setResetTarget(null)}
              disabled={busy}
            >
              取消
            </button>
          </form>
        )}

        {nameTarget && (
          <form className={resetPanel} onSubmit={handleNameSubmit}>
            <span>修改 {nameTarget.username} 的姓名</span>
            <input
              className={input}
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              data-testid="name-input"
            />
            <button
              type="submit"
              className={`${button} ${primaryButton}`}
              data-testid="name-submit"
              disabled={busy}
            >
              确认
            </button>
            <button
              type="button"
              className={button}
              onClick={() => setNameTarget(null)}
              disabled={busy}
            >
              取消
            </button>
          </form>
        )}
      </div>

      <div className={card}>
        <h2 className={sectionTitle}>最近审计日志</h2>
        {auditError && <div className={errorBox}>{auditError}</div>}
        {!auditError && auditLogs.length === 0 && <p>暂无审计日志</p>}
        {!auditError && auditLogs.length > 0 && (
          <div className={tableWrap}>
            <table className={table} data-testid="audit-logs">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>操作人</th>
                  <th>操作</th>
                  <th>目标</th>
                  <th>详情</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td>{log.createdAt}</td>
                    <td>{log.actor}</td>
                    <td>{actionLabel[log.action] ?? log.action}</td>
                    <td>{log.target}</td>
                    <td>{log.detail ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

export default UsersPage;
