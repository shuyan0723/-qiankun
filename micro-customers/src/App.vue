<script setup lang="ts">
import { computed } from 'vue';
import { RouterView } from 'vue-router';
import { css } from '@emotion/css';
import { hostState, notifyHost } from './bridge';

const dark = computed(() => hostState.theme === 'dark');
const userLabel = computed(() =>
  hostState.connected
    ? (hostState.user?.name ?? '未登录')
    : '独立运行（无主应用）',
);
const themeLabel = computed(() => (dark.value ? '深色' : '浅色'));
const sandboxLabel = window.__QIANKUN_LAB__ ?? '未注入';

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

  button: {
    font: 'inherit',
    cursor: 'pointer',
  },
});

const shellDark = css({
  borderColor: '#2a4160',
  background: '#0f1c2e',
  color: '#e5eefb',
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

const badgeDark = css({
  background: '#1b3350',
  color: '#8fc3ff',
});

const title = css({
  margin: '6px 0 0',
  color: '#132238',
  fontSize: 22,
  fontWeight: 800,
});

const titleDark = css({
  color: '#e5eefb',
});

const meta = css({
  margin: '6px 0 0',
  color: '#6b7f96',
  fontSize: 11.5,
  lineHeight: 1.6,
});

const metaDark = css({
  color: '#93a9c4',
});

const actionButton = css({
  padding: '6px 10px',
  border: '1px solid #cfe0f3',
  borderRadius: 9,
  background: '#ffffff',
  color: '#1d4ed8',
  fontSize: 11.5,
  fontWeight: 600,

  '&:hover': {
    borderColor: '#1d4ed8',
  },

  '&:disabled': {
    cursor: 'not-allowed',
    opacity: 0.45,
  },
});

const actionButtonDark = css({
  borderColor: '#2a4160',
  background: '#13273f',
  color: '#c7ddf7',
});

function notify() {
  notifyHost('客户子应用：客户数据已刷新', 'success');
}
</script>

<template>
  <section
    :class="dark ? [shell, shellDark] : shell"
    data-testid="customers-app"
    :data-theme="hostState.theme"
  >
    <header :class="header">
      <div>
        <span :class="dark ? [badge, badgeDark] : badge">
          Vue 3 子应用 · 客户管理
        </span>
        <h2 :class="dark ? [title, titleDark] : title">客户管理</h2>
        <p :class="dark ? [meta, metaDark] : meta">
          当前用户：<span data-testid="customers-user">{{ userLabel }}</span>
          · 主题：<span data-testid="customers-theme">{{ themeLabel }}</span>
          · 沙箱：<span data-testid="customers-sandbox">{{ sandboxLabel }}</span>
        </p>
      </div>

      <button
        type="button"
        :class="dark ? [actionButton, actionButtonDark] : actionButton"
        :disabled="!hostState.connected"
        data-testid="customers-notify"
        @click="notify"
      >
        通知主应用
      </button>
    </header>

    <RouterView />
  </section>
</template>
