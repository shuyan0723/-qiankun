<script setup lang="ts">
import { ref } from 'vue';
import { css } from '@emotion/css';

const count = ref(0);

const container = css({
  padding: 28,
  borderRadius: 14,
  background: '#eef9f4',
  color: '#10231b',
  fontFamily:
    "'Inter', 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif",
});

const title = css({
  margin: '0 0 18px',
  fontSize: 24,
  fontWeight: 800,
});

const button = css({
  padding: '9px 14px',
  border: 'none',
  borderRadius: 9,
  background: '#0f9f6e',
  color: '#ffffff',
  fontSize: 13,
  fontWeight: 600,

  '&:hover': {
    filter: 'brightness(1.06)',
  },
});
</script>

<template>
  <section :class="container" data-testid="vue-app">
    <h2 :class="title">Vue 3 子应用</h2>
    <button
      type="button"
      :class="button"
      data-testid="vue-inc"
      @click="count += 1"
    >
      点我 +1：{{ count }}
    </button>
  </section>
</template>
