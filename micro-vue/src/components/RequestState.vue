<script setup lang="ts">
import { css } from '@emotion/css';

defineProps<{
  loading: boolean;
  error: string | null;
  loadingText: string;
}>();

defineEmits<{
  retry: [];
}>();

const ui = {
  notice: css({
    margin: '0 0 10px',
    color: '#738b80',
    fontSize: 12.5,
  }),
  errorBox: css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
    margin: '0 0 12px',
    padding: '10px 12px',
    border: '1px solid #f4c7c3',
    borderRadius: 10,
    background: '#fef3f2',
    color: '#b42318',
    fontSize: 12.5,
    lineHeight: 1.7,
  }),
  retry: css({
    padding: '6px 10px',
    border: '1px solid #f1b5ae',
    borderRadius: 8,
    background: '#ffffff',
    color: '#b42318',
    fontSize: 12,
    fontWeight: 600,

    '&:hover': {
      background: '#fff7f6',
    },
  }),
};
</script>

<template>
  <p v-if="loading" :class="ui.notice" data-testid="loading-state">
    {{ loadingText }}
  </p>
  <div v-else-if="error" :class="ui.errorBox" data-testid="error-state">
    <span>{{ error }}</span>
    <button type="button" :class="ui.retry" @click="$emit('retry')">
      重试
    </button>
  </div>
</template>
