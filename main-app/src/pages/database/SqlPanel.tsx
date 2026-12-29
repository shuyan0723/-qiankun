import { useState, type KeyboardEvent } from 'react';
import { css } from '@emotion/css';
import {
  executeSql,
  getErrorMessage,
  type SqlResult,
} from '../../api/database';
import CellValue from './CellValue';
import { databaseUi as ui } from './styles';

const wrapper = css({
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
});

const intro = css({
  margin: 0,
  color: '#475467',
  fontSize: 12.5,
  lineHeight: 1.75,
});

const editor = css({
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
});

const toolbar = css({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: 10,
});

const options = css({
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: 10,
  color: '#344054',
  fontSize: 12.5,
});

const checkboxLabel = css({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  cursor: 'pointer',
});

const resultTitle = css({
  margin: '0 0 8px',
  color: '#475467',
  fontSize: 12.5,
});

const defaultSql = 'SELECT * FROM orders ORDER BY id LIMIT 20;';

function SqlPanel({
  onDatabaseChanged,
}: {
  onDatabaseChanged?: () => void;
}) {
  const [sql, setSql] = useState(defaultSql);
  const [readOnly, setReadOnly] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SqlResult | null>(null);

  async function handleRun() {
    if (!sql.trim() || running) {
      return;
    }

    setRunning(true);
    setError(null);
    setResult(null);

    try {
      const nextResult = await executeSql(sql, readOnly);
      setResult(nextResult);
      if (nextResult.type === 'command') {
        onDatabaseChanged?.();
      }
    } catch (runError) {
      setError(getErrorMessage(runError));
    } finally {
      setRunning(false);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      void handleRun();
    }
  }

  return (
    <section className={wrapper} data-testid="sql-panel">
      <p className={intro}>
        直接在当前 PostgreSQL 数据库上执行 SQL。默认只读；需要 INSERT、UPDATE、DELETE
        或 DDL 时取消勾选「只读模式」。支持 Ctrl/⌘ + Enter 执行。
      </p>

      {!readOnly && (
        <div className={ui.warningBox}>
          写模式已开启：SQL 会直接提交到数据库，请确认语句正确。
        </div>
      )}

      <div className={editor}>
        <textarea
          className={`${ui.textarea} ${ui.mono}`}
          aria-label="SQL 编辑器"
          data-testid="sql-input"
          spellCheck={false}
          value={sql}
          onChange={(event) => setSql(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        <div className={toolbar}>
          <div className={options}>
            <label className={checkboxLabel}>
              <input
                type="checkbox"
                checked={readOnly}
                data-testid="sql-readonly"
                onChange={(event) => setReadOnly(event.target.checked)}
              />
              只读模式
            </label>
            <span className={ui.muted}>写操作需要取消只读</span>
          </div>
          <button
            type="button"
            className={`${ui.button} ${ui.primaryButton}`}
            data-testid="sql-run"
            disabled={running || !sql.trim()}
            onClick={() => void handleRun()}
          >
            {running ? '执行中…' : '执行 SQL'}
          </button>
        </div>
      </div>

      {error && (
        <div className={ui.errorBox} data-testid="sql-error">
          {error}
        </div>
      )}

      {result?.type === 'command' && (
        <div className={ui.successBox} data-testid="sql-command-result">
          执行成功，影响 {result.rowCount} 行。
        </div>
      )}

      {result?.type === 'rows' && (
        <div data-testid="sql-rows-result">
          <p className={resultTitle}>返回 {result.rowCount} 行</p>
          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead>
                <tr>
                  {result.columns.map((column, index) => (
                    <th key={`${column}-${index}`} scope="col">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    {result.columns.map((column, index) => (
                      <td key={`${column}-${index}`}>
                        <CellValue value={row[column]} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {result.rows.length === 0 && (
            <p className={ui.muted}>查询成功，但没有返回数据行。</p>
          )}
        </div>
      )}
    </section>
  );
}

export default SqlPanel;
