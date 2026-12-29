import { useEffect, useState, type FormEvent } from 'react';
import { css } from '@emotion/css';
import {
  getErrorMessage,
  type ColumnInfo,
  type RowData,
  type TableStructure,
} from '../../api/database';
import { cellText } from './CellValue';
import { databaseUi as ui } from './styles';

type Props = {
  mode: 'create' | 'edit';
  table: TableStructure;
  row?: RowData;
  onClose: () => void;
  onSubmit: (values: RowData) => Promise<void>;
};

const overlay = css({
  position: 'fixed',
  inset: 0,
  zIndex: 100,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 20,
  background: 'rgba(15, 23, 42, 0.45)',
  overflowY: 'auto',
});

const card = css({
  width: 'min(620px, 100%)',
  maxHeight: 'calc(100vh - 40px)',
  overflowY: 'auto',
  padding: 22,
  borderRadius: 16,
  background: '#ffffff',
  boxShadow: '0 30px 70px -20px rgba(15, 23, 42, 0.45)',
});

const header = css({
  marginBottom: 16,
});

const title = css({
  margin: 0,
  color: '#111827',
  fontSize: 19,
  fontWeight: 800,
});

const subtitle = css({
  margin: '5px 0 0',
});

const form = css({
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
});

const field = css({
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
});

const label = css({
  display: 'flex',
  alignItems: 'baseline',
  flexWrap: 'wrap',
  gap: 8,
  color: '#344054',
  fontSize: 12.5,
  fontWeight: 600,
});

const meta = css({
  color: '#98a2b3',
  fontSize: 11,
  fontWeight: 400,
});

const actions = css({
  display: 'flex',
  justifyContent: 'flex-end',
  flexWrap: 'wrap',
  gap: 8,
  marginTop: 4,
});

const isJsonColumn = (column: ColumnInfo) =>
  column.dataType === 'json' || column.dataType === 'jsonb';

function initialFieldValues(fields: ColumnInfo[], row?: RowData) {
  const initial: Record<string, string> = {};
  for (const column of fields) {
    const value = row?.[column.name];
    if (value === null || value === undefined) {
      initial[column.name] = '';
    } else if (typeof value === 'object') {
      initial[column.name] = JSON.stringify(value);
    } else {
      initial[column.name] = String(value);
    }
  }
  return initial;
}

function parseFieldValue(column: ColumnInfo, raw: string): unknown {
  const trimmed = raw.trim();
  const type = column.dataType.toLowerCase();

  if (
    type.includes('int') ||
    type.includes('numeric') ||
    type.includes('decimal') ||
    type.includes('double') ||
    type.includes('real')
  ) {
    const numberValue = Number(trimmed);
    if (!Number.isFinite(numberValue)) {
      throw new Error(`${column.name} 需要填写数字`);
    }
    return numberValue;
  }

  if (type === 'boolean') {
    const normalized = trimmed.toLowerCase();
    if (['true', 't', '1'].includes(normalized)) {
      return true;
    }
    if (['false', 'f', '0'].includes(normalized)) {
      return false;
    }
    throw new Error(`${column.name} 需要填写 true 或 false`);
  }

  if (type === 'json' || type === 'jsonb') {
    try {
      return JSON.parse(raw);
    } catch {
      throw new Error(`${column.name} 不是合法的 JSON`);
    }
  }

  return trimmed;
}

function RowEditorModal({ mode, table, row, onClose, onSubmit }: Props) {
  const fields = table.columns.filter((column) =>
    mode === 'create'
      ? true
      : !column.isPrimaryKey && !column.isIdentity,
  );

  const [values, setValues] = useState<Record<string, string>>(() =>
    initialFieldValues(fields, row),
  );
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  function buildPayload() {
    const payload: RowData = {};

    for (const column of fields) {
      const raw = values[column.name] ?? '';
      const isBlank = raw.trim() === '';

      if (mode === 'create') {
        if (isBlank) {
          const required =
            !column.nullable &&
            column.defaultValue === null &&
            !column.isIdentity;
          if (required) {
            throw new Error(`请填写 ${column.name}`);
          }
          continue;
        }
        payload[column.name] = parseFieldValue(column, raw);
        continue;
      }

      if (isBlank) {
        if (!column.nullable) {
          throw new Error(`${column.name} 不能为空`);
        }
        payload[column.name] = null;
      } else {
        payload[column.name] = parseFieldValue(column, raw);
      }
    }

    return payload;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);

    try {
      const payload = buildPayload();
      await onSubmit(payload);
      onClose();
    } catch (error) {
      setFormError(getErrorMessage(error));
      setSubmitting(false);
    }
  }

  return (
    <div className={overlay} role="presentation">
      <div
        className={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby="row-editor-title"
        data-testid="row-modal"
      >
        <header className={header}>
          <h2 id="row-editor-title" className={title}>
            {mode === 'create' ? '新增行' : `编辑 ${table.name} 中的行`}
          </h2>
          <p className={`${ui.muted} ${subtitle}`}>
            {mode === 'create'
              ? '留空的可选字段会使用数据库默认值或 NULL。'
              : '留空的字段会写成 NULL；主键和自增列不能在这里修改。'}
          </p>
          {mode === 'edit' && row && (
            <p className={`${ui.muted} ${subtitle} ${ui.mono}`}>
              主键：
              {table.primaryKey
                .map((name) => `${name}=${cellText(row[name])}`)
                .join('，')}
            </p>
          )}
        </header>

        {formError && (
          <div className={ui.errorBox} data-testid="row-form-error">
            {formError}
          </div>
        )}

        <form className={form} onSubmit={(event) => void handleSubmit(event)}>
          {fields.map((column) => {
            const required =
              !column.nullable &&
              (mode === 'edit' ||
                (column.defaultValue === null && !column.isIdentity));
            const placeholder =
              mode === 'edit'
                ? '留空 = NULL'
                : column.isIdentity
                  ? '留空自动生成'
                  : required
                    ? '必填'
                    : '留空使用默认值 / NULL';

            return (
              <label key={column.name} className={field}>
                <span className={label}>
                  {column.name}
                  <span className={meta}>
                    {column.dataType}
                    {column.isPrimaryKey ? ' · 主键' : ''}
                    {column.isIdentity ? ' · 自增' : ''}
                    {required ? ' · 必填' : ''}
                  </span>
                </span>
                {isJsonColumn(column) ? (
                  <textarea
                    className={`${ui.textarea} ${ui.mono}`}
                    name={column.name}
                    data-testid={`field-${column.name}`}
                    value={values[column.name] ?? ''}
                    placeholder={placeholder}
                    onChange={(event) =>
                      setValues((current) => ({
                        ...current,
                        [column.name]: event.target.value,
                      }))
                    }
                  />
                ) : (
                  <input
                    className={ui.input}
                    name={column.name}
                    data-testid={`field-${column.name}`}
                    value={values[column.name] ?? ''}
                    placeholder={placeholder}
                    onChange={(event) =>
                      setValues((current) => ({
                        ...current,
                        [column.name]: event.target.value,
                      }))
                    }
                  />
                )}
              </label>
            );
          })}

          {fields.length === 0 && (
            <p className={ui.muted}>这个表没有可编辑的非主键字段。</p>
          )}

          <div className={actions}>
            <button
              type="button"
              className={ui.button}
              data-testid="row-cancel"
              onClick={onClose}
            >
              取消
            </button>
            <button
              type="submit"
              className={`${ui.button} ${ui.primaryButton}`}
              data-testid="row-save"
              disabled={submitting || fields.length === 0}
            >
              {submitting ? '保存中…' : '保存'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default RowEditorModal;
