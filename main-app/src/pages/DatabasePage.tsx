import { useEffect, useState } from 'react';
import { css } from '@emotion/css';
import {
  fetchTableStructure,
  fetchTables,
  getErrorMessage,
  type TableInfo,
  type TableStructure,
} from '../api/database';
import RowsPanel from './database/RowsPanel';
import SqlPanel from './database/SqlPanel';
import StructurePanel from './database/StructurePanel';
import { databaseUi as ui } from './database/styles';
import { useAppState } from '../stores/appStore';

type Tab = 'rows' | 'structure' | 'sql';

const page = css({
  maxWidth: 1280,
  margin: '0 auto',
  display: 'flex',
  flexDirection: 'column',
  gap: 14,
});

const header = css({
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: 12,
});

const title = css({
  margin: 0,
  color: '#111827',
  fontSize: 24,
  fontWeight: 800,
  letterSpacing: '-0.02em',
});

const subtitle = css({
  margin: '6px 0 0',
  color: '#6b7280',
  fontSize: 12.5,
  lineHeight: 1.7,
});

const warning = css({
  padding: '9px 12px',
  border: '1px solid #f4d7a8',
  borderRadius: 10,
  background: '#fff8ec',
  color: '#9a5b13',
  fontSize: 12,
  lineHeight: 1.7,
});

const layout = css({
  display: 'grid',
  gridTemplateColumns: '220px minmax(0, 1fr)',
  alignItems: 'start',
  gap: 14,

  '@media (max-width: 960px)': {
    gridTemplateColumns: 'minmax(0, 1fr)',
  },
});

const tableList = css({
  minWidth: 0,
  padding: 12,
  border: '1px solid #e4e7f0',
  borderRadius: 14,
  background: '#ffffff',
});

const listHeader = css({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
  marginBottom: 10,
});

const listTitle = css({
  color: '#667085',
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
});

const refreshButton = css({
  padding: '4px 8px',
  borderRadius: 7,
  fontSize: 11.5,
});

const tableButton = css({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
  width: '100%',
  padding: '8px 9px',
  border: '1px solid transparent',
  borderRadius: 8,
  background: 'transparent',
  color: '#344054',
  fontSize: 12.5,
  textAlign: 'left',
  cursor: 'pointer',

  '&:hover': {
    background: '#f8fafc',
  },
});

const tableButtonActive = css({
  borderColor: '#c7d2fe',
  background: '#eef0ff',
  color: '#3730a3',
  fontWeight: 600,

  '&:hover': {
    background: '#eef0ff',
  },
});

const tableCount = css({
  color: '#98a2b3',
  fontSize: 11,
  fontVariantNumeric: 'tabular-nums',
});

const listMessage = css({
  margin: '8px 2px',
});

const mainPanel = css({
  minWidth: 0,
  overflow: 'hidden',
  border: '1px solid #e4e7f0',
  borderRadius: 14,
  background: '#ffffff',
});

const mainHeader = css({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: 10,
  padding: '12px 16px',
  borderBottom: '1px solid #e4e7f0',
});

const currentTable = css({
  display: 'flex',
  alignItems: 'baseline',
  flexWrap: 'wrap',
  gap: 8,
  minWidth: 0,
});

const tableName = css({
  color: '#111827',
  fontSize: 15,
  fontWeight: 700,
});

const tablePath = css({
  color: '#98a2b3',
  fontSize: 11,
});

const tabs = css({
  display: 'flex',
  flexWrap: 'wrap',
  gap: 4,
});

const tabButton = css({
  padding: '6px 11px',
  border: '1px solid transparent',
  borderRadius: 8,
  background: 'transparent',
  color: '#667085',
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',

  '&:hover:not(:disabled)': {
    color: '#111827',
    background: '#f8fafc',
  },

  '&:disabled': {
    opacity: 0.45,
    cursor: 'not-allowed',
  },
});

const tabActive = css({
  borderColor: '#c7d2fe',
  background: '#eef0ff',
  color: '#3730a3',

  '&:hover:not(:disabled)': {
    background: '#eef0ff',
  },
});

const body = css({
  padding: 16,
});

const retryRow = css({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: 8,
});

function DatabasePage() {
  const { user } = useAppState();
  const isAdmin = user?.roles.includes('管理员') ?? false;
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [tablesLoading, setTablesLoading] = useState(true);
  const [tablesError, setTablesError] = useState<string | null>(null);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [structure, setStructure] = useState<TableStructure | null>(null);
  const [structureLoading, setStructureLoading] = useState(false);
  const [structureError, setStructureError] = useState<string | null>(null);
  const [structureVersion, setStructureVersion] = useState(0);
  const [tab, setTab] = useState<Tab>('rows');

  async function refreshTables() {
    setTablesLoading(true);
    setTablesError(null);

    try {
      const nextTables = await fetchTables();
      setTables(nextTables);
      setSelectedTable((current) =>
        current && nextTables.some((table) => table.name === current)
          ? current
          : nextTables[0]?.name ?? null,
      );
    } catch (error) {
      setTablesError(getErrorMessage(error));
    } finally {
      setTablesLoading(false);
    }
  }

  useEffect(() => {
    void refreshTables();
  }, []);

  useEffect(() => {
    if (!selectedTable) {
      setStructure(null);
      setStructureError(null);
      setStructureLoading(false);
      return;
    }

    let cancelled = false;
    setStructure(null);
    setStructureError(null);
    setStructureLoading(true);

    fetchTableStructure(selectedTable)
      .then((nextStructure) => {
        if (!cancelled) {
          setStructure(nextStructure);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setStructureError(getErrorMessage(error));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setStructureLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedTable, structureVersion]);

  function handleTableSelect(name: string) {
    setSelectedTable(name);
    if (tab !== 'sql') {
      setTab('rows');
    }
  }

  function handleRefresh() {
    void refreshTables();
    setStructureVersion((value) => value + 1);
  }

  function handleDatabaseChanged() {
    void refreshTables();
    setStructureVersion((value) => value + 1);
  }

  const tabClassName = (value: Tab) =>
    tab === value ? `${tabButton} ${tabActive}` : tabButton;

  return (
    <div className={page} data-testid="database-page">
      <header className={header}>
        <div>
          <h1 className={title}>数据库浏览器</h1>
          <p className={subtitle}>
            PostgreSQL · public schema ·{' '}
            {isAdmin
              ? '浏览表数据、查看结构和执行 SQL'
              : '浏览表数据和表结构'}
          </p>
        </div>
      </header>

      <div className={warning}>
        {isAdmin
          ? '已登录管理员账号，支持写操作和任意 SQL。仅用于本地开发，请不要暴露到公网。'
          : '只读账号：可以浏览表数据和表结构，不能新增、编辑、删除行或使用 SQL 控制台。'}
      </div>

      <div className={layout}>
        <aside className={tableList} data-testid="db-table-list">
          <div className={listHeader}>
            <span className={listTitle}>Tables</span>
            <button
              type="button"
              className={`${ui.button} ${refreshButton}`}
              onClick={handleRefresh}
              disabled={tablesLoading}
            >
              刷新
            </button>
          </div>

          {tablesError && (
            <div className={retryRow}>
              <div className={ui.errorBox}>{tablesError}</div>
              <button
                type="button"
                className={ui.button}
                onClick={handleRefresh}
              >
                重试
              </button>
            </div>
          )}

          {!tablesError && tablesLoading && tables.length === 0 && (
            <p className={`${ui.muted} ${listMessage}`}>正在加载表…</p>
          )}

          {!tablesError && !tablesLoading && tables.length === 0 && (
            <p className={`${ui.muted} ${listMessage}`}>
              还没有表，切到 SQL 创建一个。
            </p>
          )}

          {tables.map((table) => (
            <button
              key={table.name}
              type="button"
              className={
                table.name === selectedTable
                  ? `${tableButton} ${tableButtonActive}`
                  : tableButton
              }
              data-testid={`db-table-${table.name}`}
              onClick={() => handleTableSelect(table.name)}
            >
              <span>{table.name}</span>
              <span className={tableCount}>{table.rowCount}</span>
            </button>
          ))}
        </aside>

        <section className={mainPanel}>
          <div className={mainHeader}>
            <div className={currentTable}>
              <span className={tableName}>{selectedTable ?? '数据库'}</span>
              {selectedTable && (
                <span className={`${ui.mono} ${tablePath}`}>
                  public.{selectedTable}
                </span>
              )}
            </div>
            <div className={tabs}>
              <button
                type="button"
                className={tabClassName('rows')}
                data-testid="db-tab-rows"
                disabled={!selectedTable}
                onClick={() => setTab('rows')}
              >
                数据
              </button>
              <button
                type="button"
                className={tabClassName('structure')}
                data-testid="db-tab-structure"
                disabled={!selectedTable}
                onClick={() => setTab('structure')}
              >
                结构
              </button>
              {isAdmin && (
                <button
                  type="button"
                  className={tabClassName('sql')}
                  data-testid="db-tab-sql"
                  onClick={() => setTab('sql')}
                >
                  SQL
                </button>
              )}
            </div>
          </div>

          <div className={body}>
            {tab === 'sql' && isAdmin ? (
              <SqlPanel onDatabaseChanged={handleDatabaseChanged} />
            ) : !selectedTable ? (
              <p className={ui.muted}>
                还没有可浏览的表。可以切到 SQL 标签创建表。
              </p>
            ) : structureLoading ? (
              <p className={ui.muted} data-testid="structure-loading">
                正在加载表结构…
              </p>
            ) : structureError ? (
              <div className={retryRow}>
                <div className={ui.errorBox}>{structureError}</div>
                <button
                  type="button"
                  className={ui.button}
                  onClick={() =>
                    setStructureVersion((value) => value + 1)
                  }
                >
                  重试
                </button>
              </div>
            ) : structure && tab === 'rows' ? (
              <RowsPanel
                key={`${structure.name}-${structureVersion}`}
                table={structure}
                readOnly={!isAdmin}
                onRowsChanged={() => void refreshTables()}
              />
            ) : structure && tab === 'structure' ? (
              <StructurePanel structure={structure} />
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}

export default DatabasePage;
