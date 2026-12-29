import { css } from '@emotion/css';

export const page = css({
  maxWidth: 960,
  margin: '0 auto',
});

export const notice = css({
  margin: '0 0 12px',
  color: '#6b7280',
  fontSize: 12.5,
});

export const errorNotice = css({
  margin: '0 0 12px',
  padding: '9px 11px',
  borderRadius: 9,
  background: '#fef3f2',
  color: '#b42318',
  fontSize: 12.5,
  lineHeight: 1.7,
  overflowWrap: 'anywhere',
});

export const errorActions = css({
  marginTop: 8,
});

export const retryButton = css({
  padding: '6px 12px',
  border: '1px solid #f1b5ae',
  borderRadius: 8,
  background: '#ffffff',
  color: '#b42318',
  fontSize: 12,
  fontWeight: 600,

  '&:hover': {
    background: '#fff7f6',
  },
});

export const frame = css({
  minHeight: 220,
  padding: 16,
  overflow: 'hidden',
  border: '1px solid #e4e7f0',
  borderRadius: 18,
  background: '#ffffff',
  boxShadow: '0 18px 42px -28px rgba(17, 24, 39, 0.3)',
});

export const slot = css({
  minHeight: 188,
});

export const skeleton = css({
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  marginBottom: 16,
});

export const skeletonLine = css({
  height: 14,
  borderRadius: 7,
  background: '#eef0f5',
});
