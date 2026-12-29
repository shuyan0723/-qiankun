<script setup lang="ts">
import { RouterView } from 'vue-router';
import { css } from '@emotion/css';

const shell = css({
  padding: 24,
  border: '1px solid #d5e3f2',
  borderRadius: 14,
  background: '#f7faff',
  color: '#132238',
  fontFamily:
    "'Inter', 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif",

  '&, & *, & *::before, & *::after': {
    boxSizing: 'border-box',
  },
});

const header = css({
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: 12,
  marginBottom: 18,
});

const badge = css({
  display: 'inline-flex',
  padding: '4px 9px',
  borderRadius: 999,
  background: '#e3eefc',
  color: '#1d4ed8',
  fontSize: 11,
  fontWeight: 700,
});

const title = css({
  margin: '6px 0 0',
  color: '#132238',
  fontSize: 22,
  fontWeight: 800,
});

const meta = css({
  margin: '6px 0 0',
  color: '#6b7f96',
  fontSize: 11.5,
  lineHeight: 1.6,
});
</script>

<template>
  <section :class="shell" data-testid="customers-app">
    <header :class="header">
      <div>
        <span :class="badge">Vue 3 子应用 · 客户管理</span>
        <h2 :class="title">客户管理</h2>
        <p :class="meta">第二个子应用 · 独立端口 7102 · 独立构建</p>
      </div>
    </header>

    <RouterView />
  </section>
</template>
