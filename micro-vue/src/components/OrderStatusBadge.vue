<script setup lang="ts">
import { computed } from 'vue';
import { css } from '@emotion/css';
import type { OrderStatus } from '../mock/orders';

const props = defineProps<{
  status: OrderStatus;
}>();

const base = css({
  display: 'inline-flex',
  alignItems: 'center',
  padding: '3px 8px',
  borderRadius: 999,
  fontSize: 11,
  fontWeight: 600,
  whiteSpace: 'nowrap',
});

const variants: Record<OrderStatus, string> = {
  待发货: css({
    color: '#b45309',
    background: '#fff4e5',
  }),
  已完成: css({
    color: '#087f5b',
    background: '#e3f6ee',
  }),
  已取消: css({
    color: '#b42318',
    background: '#fdecea',
  }),
};

const badgeClass = computed(() => `${base} ${variants[props.status]}`);
</script>

<template>
  <span :class="badgeClass">{{ status }}</span>
</template>
