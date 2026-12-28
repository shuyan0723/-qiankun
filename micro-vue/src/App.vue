<script setup lang="ts">
import { ref } from 'vue';
import { RouterView } from 'vue-router';
import { css } from '@emotion/css';

const count = ref(0);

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

const header = css({
  display: 'flex',
  alignItems: 'center',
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

const title = css({
  margin: '6px 0 0',
  color: '#10231b',
  fontSize: 22,
  fontWeight: 800,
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
</script>

<template>
  <section :class="shell" data-testid="vue-app">
    <header :class="header">
      <div>
        <span :class="badge">Vue 3 子应用 · Vue Router</span>
        <h2 :class="title">订单管理</h2>
      </div>
      <button
        type="button"
        :class="counter"
        data-testid="vue-inc"
        @click="count += 1"
      >
        Vue +1：{{ count }}
      </button>
    </header>

    <RouterView />
  </section>
</template>
