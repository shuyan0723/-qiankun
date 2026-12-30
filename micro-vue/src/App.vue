<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue';
import { RouterView } from 'vue-router';
import { css } from '@emotion/css';
import { hostState, notifyHost } from './bridge';
import {
  counterState,
  incrementCount,
  watchCountCookie,
} from './counter';

let stopCountWatch: (() => void) | undefined;

onMounted(() => {
  stopCountWatch = watchCountCookie();
});

onBeforeUnmount(() => {
  stopCountWatch?.();
});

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
  border: '1px solid #dceae2',
  borderRadius: 14,
  background: '#f7fbf9',
  color: '#10231b',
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
  borderColor: '#234336',
  background: '#0f1e17',
  color: '#e6f4ec',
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
  background: '#e3f6ee',
  color: '#087f5b',
  fontSize: 11,
  fontWeight: 700,
});

const badgeDark = css({
  background: '#16382b',
  color: '#7ee2b8',
});

const title = css({
  margin: '6px 0 0',
  color: '#10231b',
  fontSize: 22,
  fontWeight: 800,
});

const titleDark = css({
  color: '#e6f4ec',
});

const meta = css({
  margin: '6px 0 0',
  color: '#738b80',
  fontSize: 11.5,
  lineHeight: 1.6,
});

const metaDark = css({
  color: '#8fb3a2',
});

const actions = css({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: 8,
});

const actionButton = css({
  padding: '6px 10px',
  border: '1px solid #cfe5d8',
  borderRadius: 9,
  background: '#ffffff',
  color: '#194a36',
  fontSize: 11.5,
  fontWeight: 600,

  '&:hover': {
    borderColor: '#0f9f6e',
  },

  '&:disabled': {
    cursor: 'not-allowed',
    opacity: 0.45,
  },
});

const actionButtonDark = css({
  borderColor: '#234336',
  background: '#13291f',
  color: '#c7e9d8',
});

const counter = css({
  padding: '7px 11px',
  border: '1px solid #cfe5d8',
  borderRadius: 9,
  background: '#ffffff',
  color: '#194a36',
  fontSize: 12,
  fontWeight: 600,

  '&:hover': {
    borderColor: '#0f9f6e',
  },
});

const counterDark = css({
  borderColor: '#234336',
  background: '#13291f',
  color: '#c7e9d8',
});

function notify() {
  notifyHost('Vue 子应用：订单数据已刷新', 'success');
}
</script>

<template>
  <section
    :class="dark ? [shell, shellDark] : shell"
    data-testid="vue-app"
    :data-theme="hostState.theme"
  >
    <header :class="header">
      <div>
        <span :class="dark ? [badge, badgeDark] : badge">
          Vue 3 子应用 · Vue Router
        </span>
        <h2 :class="dark ? [title, titleDark] : title">订单管理</h2>
        <p :class="dark ? [meta, metaDark] : meta">
          当前用户：<span data-testid="vue-user">{{ userLabel }}</span>
          · 主题：<span data-testid="vue-theme">{{ themeLabel }}</span>
          · 沙箱：<span data-testid="vue-sandbox">{{ sandboxLabel }}</span>
        </p>
      </div>

      <div :class="actions">
        <button
          type="button"
          :class="dark ? [actionButton, actionButtonDark] : actionButton"
          :disabled="!hostState.connected"
          data-testid="vue-notify"
          @click="notify"
        >
          通知主应用
        </button>
        <button
          type="button"
          :class="dark ? [counter, counterDark] : counter"
          data-testid="vue-inc"
          @click="incrementCount"
        >
          Vue +1：{{ counterState.count }}
        </button>
      </div>
    </header>

    <RouterView />
  </section>
</template>
