import { useEffect, useState } from 'react';
import { css } from '@emotion/css';
import {
  deleteRow,
  fetchRows,
  getErrorMessage,
  insertRow,
  updateRow,
  type RowData,
  type RowsQuery,
  type TableStructure,
} from '../../api/database';
import CellValue from './CellValue';
import RowEditorModal from './RowEditorModal';
import { databaseUi as ui } from './styles';

type ModalState =
  | { mode: 'create' }
  | { mode: 'edit'; row: RowData }
  | null;

const wrapper = css({
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
});

const topBar = css({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: 10,
});

const summary = css({
  color: '#475467',
  fontSize: 12.5,
});

const topActions = css({
  display: 'flex',
  flexWrap: 'wrap',
  gap: 8,
});

const filterBar = css({
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: 8,
  padding: 10,
  border: '1px solid #eef2f7',
  borderRadius: 10,
  background: '#fafbfd',
});

const filterSelect = css({
  minWidth: 120,
});

const filterInput = css({
  width: 190,

  '@media (max-width: 600px)': {
    width: '100%',
  },
});

const smallButton = css({
  padding: '4px 8px',
  borderRadius: 7,
  fontSize: 11.5,
});

const rowActions = css({
  display: 'flex',
  gap: 6,
});

const emptyState = css({
  padding: '28px 12px',
  textAlign: 'center',
});

const pagination = css({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: 10,
});

const paginationControls = css({
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: 6,
});

function RowsPanel({
  table,
  onRowsChanged,
  readOnly = false,
}: {
  table: TableStructure;
  onRowsChanged: () => void;
  readOnly?: boolean;
}) {
  const canEdit = table.primaryKey.length > 0;
  const canMutate = canEdit && !readOnly;
  const initialSort = table.primaryKey[0] ?? table.columns[0]?.name ?? null;
  const initialFilterColumn = table.columns[0]?.name ?? '';

  const [query, setQuery] = useState<RowsQuery>({
    page: 1,
    pageSize: 20,
    sort: initialSort,
    order: 'asc',
    filterColumn: null,
    filterOp: 'contains',
    filterValue: '',
  });
  const [filterColumn, setFilterColumn] = useState(initialFilterColumn);
  const [filterOp, setFilterOp] = useState<'contains' | 'equals'>('contains');
  const [filterValue, setFilterValue] = useState('');
  const [rows, setRows] = useState<RowData[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [modal, setModal] = useState<ModalState>(null);
  const [mutating, setMutating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchRows(table.name, query)
      .then((result) => {
        if (cancelled) {
          return;
        }
        setRows(result.rows);
        setTotal(result.total);
      })
      .catch((fetchError: unknown) => {
        if (!cancelled) {
          setError(getErrorMessage(fetchError));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [table.name, query, refreshKey]);

  function getPk(row: RowData): RowData {
    const pk: RowData = {};
    for (const name of table.primaryKey) {
      pk[name] = row[name];
    }
    return pk;
  }

  function getRowKey(row: RowData) {
    return table.primaryKey
      .map((name) => `${name}=${JSON.stringify(row[name])}`)
      .join('|');
  }

  function reload() {
    setRefreshKey((value) => value + 1);
  }

  function applyFilter() {
    const value = filterValue.trim();
    setQuery((current) => ({
      ...current,
      page: 1,
      filterColumn: value ? filterColumn || null : null,
      filterOp,
      filterValue: value,
    }));
  }

  function resetFilter() {
    setFilterColumn(initialFilterColumn);
    setFilterOp('contains');
    setFilterValue('');
    setQuery((current) => ({
      ...current,
      page: 1,
      filterColumn: null,
      filterValue: '',
    }));
  }

  function handleSort(column: string) {
    setQuery((current) => ({
      ...current,
      page: 1,
      sort: column,
      order:
        current.sort === column && current.order === 'asc' ? 'desc' : 'asc',
    }));
  }

  async function handleSave(values: RowData) {
    if (!modal || readOnly) {
      return;
    }

    if (modal.mode === 'create') {
      await insertRow(table.name, values);
    } else {
      await updateRow(table.name, getPk(modal.row), values);
    }

    reload();
    onRowsChanged();
  }

  async function handleDelete(row: RowData) {
    if (!canMutate) {
      return;
    }
    if (!window.confirm(`确认删除表 ${table.name} 中的这条记录吗？`)) {
      return;
    }

    setActionError(null);
    setMutating(true);

    try {
      await deleteRow(table.name, getPk(row));
      if (rows.length === 1 && query.page > 1) {
        setQuery((current) => ({
          ...current,
          page: current.page - 1,
        }));
      } else {
        reload();
      }
      onRowsChanged();
    } catch (deleteError) {
      setActionError(getErrorMessage(deleteError));
    } finally {
      setMutating(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / query.pageSize));

  return (
    <div className={wrapper} data-testid="rows-panel">
      <div className={topBar}>
        <span className={summary} data-testid="rows-total">
          共 {total} 行
          {query.filterColumn && query.filterValue
            ? ` · 筛选 ${query.filterColumn} ${query.filterOp === 'contains' ? '包含' : '等于'} ${query.filterValue}`
            : ''}
        </span>
        <div className={topActions}>
          <button
            type="button"
            className={ui.button}
            disabled={loading}
            onClick={reload}
          >
            刷新
          </button>
          {!readOnly && (
            <button
              type="button"
              className={`${ui.button} ${ui.primaryButton}`}
              data-testid="add-row"
              onClick={() => setModal({ mode: 'create' })}
            >
              ＋ 新增行
            </button>
          )}
        </div>
      </div>

      {readOnly ? (
        <div className={ui.warningBox} data-testid="rows-readonly">
          只读账号：不能新增、编辑或删除行。
        </div>
      ) : !canEdit && (
        <div className={ui.warningBox}>
          该表没有主键：可以新增行，但不能在界面中编辑或删除单行。
        </div>
      )}

      <div className={filterBar}>
        <select
          className={`${ui.select} ${filterSelect}`}
          aria-label="筛选列"
          data-testid="filter-column"
          value={filterColumn}
          onChange={(event) => setFilterColumn(event.target.value)}
        >
          {table.columns.map((column) => (
            <option key={column.name} value={column.name}>
              {column.name}
            </option>
          ))}
        </select>
        <select
          className={ui.select}
          aria-label="筛选方式"
          data-testid="filter-op"
          value={filterOp}
          onChange={(event) =>
            setFilterOp(event.target.value === 'equals' ? 'equals' : 'contains')
          }
        >
          <option value="contains">包含</option>
          <option value="equals">等于</option>
        </select>
        <input
          className={`${ui.input} ${filterInput}`}
          aria-label="筛选值"
          data-testid="filter-value"
          placeholder="筛选值"
          value={filterValue}
          onChange={(event) => setFilterValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              applyFilter();
            }
          }}
        />
        <button
          type="button"
          className={`${ui.button} ${ui.primaryButton}`}
          data-testid="filter-apply"
          disabled={loading}
          onClick={applyFilter}
        >
          查询
        </button>
        <button
          type="button"
          className={ui.button}
          data-testid="filter-reset"
          disabled={loading}
          onClick={resetFilter}
        >
          重置
        </button>
      </div>

      {actionError && (
        <div className={ui.errorBox} data-testid="row-action-error">
          {actionError}
        </div>
      )}

      {error && (
        <div>
          <div className={ui.errorBox} data-testid="rows-error">
            {error}
          </div>
          <button type="button" className={ui.button} onClick={reload}>
            重试
          </button>
        </div>
      )}

      {loading && (
        <p className={ui.muted} data-testid="rows-loading">
          正在加载数据…
        </p>
      )}

      {!error && !loading && rows.length === 0 && (
        <p className={`${ui.muted} ${emptyState}`} data-testid="rows-empty">
          没有符合条件的数据
        </p>
      )}

      {!error && rows.length > 0 && (
        <div className={ui.tableWrap}>
          <table className={ui.table} data-testid="rows-table">
            <thead>
              <tr>
                {table.columns.map((column) => (
                  <th key={column.name} scope="col">
                    <button
                      type="button"
                      className={ui.sortButton}
                      onClick={() => handleSort(column.name)}
                    >
                      {column.name}
                      {column.isPrimaryKey && (
                        <span className={ui.pkBadge}>PK</span>
                      )}
                      <span aria-hidden="true">
                        {query.sort === column.name
                          ? query.order === 'asc'
                            ? '▲'
                            : '▼'
                          : '↕'}
                      </span>
                    </button>
                  </th>
                ))}
                <th scope="col">操作</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={getRowKey(row) || rowIndex}>
                  {table.columns.map((column) => (
                    <td key={column.name}>
                      <CellValue value={row[column.name]} />
                    </td>
                  ))}
                  <td>
                    {readOnly ? (
                      <span className={ui.muted}>只读</span>
                    ) : (
                      <div className={rowActions}>
                        <button
                          type="button"
                          className={`${ui.button} ${smallButton}`}
                          disabled={!canEdit || mutating}
                          title={
                            canEdit ? undefined : '该表没有主键，不能编辑或删除单行'
                          }
                          onClick={() => setModal({ mode: 'edit', row })}
                        >
                          编辑
                        </button>
                        <button
                          type="button"
                          className={`${ui.button} ${ui.dangerButton} ${smallButton}`}
                          disabled={!canEdit || mutating}
                          title={
                            canEdit ? undefined : '该表没有主键，不能编辑或删除单行'
                          }
                          onClick={() => void handleDelete(row)}
                        >
                          删除
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className={pagination}>
        <span className={ui.muted} data-testid="rows-page-info">
          第 {query.page} / {totalPages} 页
        </span>
        <div className={paginationControls}>
          <select
            className={ui.select}
            aria-label="每页行数"
            data-testid="rows-page-size"
            value={query.pageSize}
            onChange={(event) =>
              setQuery((current) => ({
                ...current,
                page: 1,
                pageSize: Number(event.target.value),
              }))
            }
          >
            <option value={10}>10 行/页</option>
            <option value={20}>20 行/页</option>
            <option value={50}>50 行/页</option>
          </select>
          <button
            type="button"
            className={ui.button}
            data-testid="rows-prev"
            disabled={query.page <= 1 || loading}
            onClick={() =>
              setQuery((current) => ({
                ...current,
                page: Math.max(1, current.page - 1),
              }))
            }
          >
            上一页
          </button>
          <button
            type="button"
            className={ui.button}
            data-testid="rows-next"
            disabled={query.page >= totalPages || loading}
            onClick={() =>
              setQuery((current) => ({
                ...current,
                page: current.page + 1,
              }))
            }
          >
            下一页
          </button>
        </div>
      </div>

      {modal && !readOnly && (
        <RowEditorModal
          mode={modal.mode}
          table={table}
          row={modal.mode === 'edit' ? modal.row : undefined}
          onClose={() => setModal(null)}
          onSubmit={handleSave}
        />
      )}
    </div>
  );
}

export default RowsPanel;
