import { css } from '@emotion/css';

const monoFont =
  "'JetBrains Mono', 'SFMono-Regular', Consolas, 'Liberation Mono', monospace";

export const databaseUi = {
  button: css({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: '7px 11px',
    border: '1px solid #d9deea',
    borderRadius: 8,
    background: '#ffffff',
    color: '#344054',
    fontSize: 12,
    fontWeight: 600,
    lineHeight: 1.4,
    whiteSpace: 'nowrap',

    '&:hover:not(:disabled)': {
      borderColor: '#b9c2d6',
      background: '#f8fafc',
    },

    '&:disabled': {
      opacity: 0.5,
      cursor: 'not-allowed',
    },
  }),

  primaryButton: css({
    borderColor: '#4f46e5',
    background: '#4f46e5',
    color: '#ffffff',

    '&:hover:not(:disabled)': {
      borderColor: '#4338ca',
      background: '#4338ca',
      color: '#ffffff',
    },
  }),

  dangerButton: css({
    borderColor: '#f1c6c1',
    color: '#b42318',

    '&:hover:not(:disabled)': {
      borderColor: '#e8a39b',
      background: '#fef3f2',
    },
  }),

  input: css({
    height: 32,
    minWidth: 0,
    padding: '0 9px',
    border: '1px solid #d9deea',
    borderRadius: 8,
    background: '#ffffff',
    color: '#111827',
    fontSize: 12.5,
    outline: 'none',

    '&:focus': {
      borderColor: '#818cf8',
      boxShadow: '0 0 0 3px rgba(99, 102, 241, 0.12)',
    },
  }),

  select: css({
    height: 32,
    minWidth: 0,
    padding: '0 8px',
    border: '1px solid #d9deea',
    borderRadius: 8,
    background: '#ffffff',
    color: '#111827',
    fontSize: 12.5,
    outline: 'none',

    '&:focus': {
      borderColor: '#818cf8',
      boxShadow: '0 0 0 3px rgba(99, 102, 241, 0.12)',
    },
  }),

  textarea: css({
    minHeight: 140,
    padding: 10,
    border: '1px solid #d9deea',
    borderRadius: 8,
    background: '#ffffff',
    color: '#111827',
    fontSize: 12.5,
    lineHeight: 1.6,
    outline: 'none',
    resize: 'vertical',

    '&:focus': {
      borderColor: '#818cf8',
      boxShadow: '0 0 0 3px rgba(99, 102, 241, 0.12)',
    },
  }),

  tableWrap: css({
    overflowX: 'auto',
    border: '1px solid #e4e7f0',
    borderRadius: 10,
    background: '#ffffff',
  }),

  table: css({
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: 12.5,

    th: {
      padding: '9px 12px',
      borderBottom: '1px solid #e4e7f0',
      background: '#f8fafc',
      color: '#475467',
      fontSize: 11,
      fontWeight: 700,
      textAlign: 'left',
      whiteSpace: 'nowrap',
    },

    td: {
      padding: '9px 12px',
      borderTop: '1px solid #eef2f7',
      color: '#111827',
      fontSize: 12.5,
      verticalAlign: 'top',
      whiteSpace: 'nowrap',
    },

    'tbody tr:hover td': {
      background: '#f8faff',
    },
  }),

  mono: css({
    fontFamily: monoFont,
  }),

  muted: css({
    margin: 0,
    color: '#6b7280',
    fontSize: 12.5,
    lineHeight: 1.7,
  }),

  errorBox: css({
    margin: '0 0 12px',
    padding: '10px 12px',
    border: '1px solid #f4c7c3',
    borderRadius: 10,
    background: '#fef3f2',
    color: '#b42318',
    fontSize: 12.5,
    lineHeight: 1.7,
    overflowWrap: 'anywhere',
    whiteSpace: 'pre-wrap',
  }),

  successBox: css({
    margin: '0 0 12px',
    padding: '10px 12px',
    border: '1px solid #b7e4cf',
    borderRadius: 10,
    background: '#ecfdf3',
    color: '#067647',
    fontSize: 12.5,
    lineHeight: 1.7,
  }),

  warningBox: css({
    margin: '0 0 12px',
    padding: '10px 12px',
    border: '1px solid #f4d7a8',
    borderRadius: 10,
    background: '#fff8ec',
    color: '#9a5b13',
    fontSize: 12.5,
    lineHeight: 1.7,
  }),

  nullValue: css({
    color: '#98a2b3',
    fontSize: 11.5,
    fontStyle: 'italic',
  }),

  pkBadge: css({
    display: 'inline-flex',
    marginLeft: 6,
    padding: '1px 5px',
    borderRadius: 4,
    background: '#eef0ff',
    color: '#4f46e5',
    fontSize: 9.5,
    fontWeight: 700,
  }),

  sortButton: css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    padding: 0,
    border: 'none',
    background: 'transparent',
    color: 'inherit',
    font: 'inherit',
    fontWeight: 700,
    cursor: 'pointer',

    '&:hover': {
      color: '#4f46e5',
    },
  }),
};

export const databaseMonoFont = monoFont;
