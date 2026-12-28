<script setup lang="ts">
import { computed } from 'vue';
import { css } from '@emotion/css';
import { RouterLink, useRoute } from 'vue-router';
import {
  getOrderById,
  type OrderStatus,
} from '../mock/orders';

const route = useRoute();
const order = computed(() => getOrderById(String(route.params.id)));

const statusStyles: Record<OrderStatus, string> = {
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

const ui = {
  back: css({
    display: 'inline-flex',
    marginBottom: 12,
    color: '#0b7a58',
    fontSize: 12.5,
    fontWeight: 600,

    '&:hover': {
      textDecoration: 'underline',
    },
  }),
  card: css({
    padding: 20,
    border: '1px solid #dceae2',
    borderRadius: 14,
    background: '#ffffff',
  }),
  head: css({
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  }),
  label: css({
    color: '#0f9f6e',
    fontSize: 10.5,
    fontWeight: 700,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
  }),
  title: css({
    margin: '5px 0 0',
    color: '#10231b',
    fontSize: 22,
    fontWeight: 800,
  }),
  status: css({
    display: 'inline-flex',
    padding: '3px 8px',
    borderRadius: 999,
    fontSize: 11,
    fontWeight: 600,
    whiteSpace: 'nowrap',
  }),
  meta: css({
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: '14px 20px',
    margin: '18px 0 0',
    paddingTop: 16,
    borderTop: '1px dashed #dceae2',

    dt: {
      color: '#738b80',
      fontSize: 11,
    },

    dd: {
      margin: '4px 0 0',
      color: '#10231b',
      fontSize: 13,
      fontWeight: 600,
    },

    '@media (max-width: 520px)': {
      gridTemplateColumns: 'minmax(0, 1fr)',
    },
  }),
  missing: css({
    margin: '8px 0 0',
    color: '#738b80',
    fontSize: 12.5,
    lineHeight: 1.7,
  }),
};
</script>

<template>
  <section data-testid="order-detail">
    <RouterLink to="/" :class="ui.back" data-testid="back-to-list">
      ← 返回订单列表
    </RouterLink>

    <div v-if="order" :class="ui.card">
      <div :class="ui.head">
        <div>
          <span :class="ui.label">订单详情</span>
          <h3 :class="ui.title">{{ order.id }}</h3>
        </div>
        <span :class="[ui.status, statusStyles[order.status]]">
          {{ order.status }}
        </span>
      </div>

      <dl :class="ui.meta">
        <div>
          <dt>客户</dt>
          <dd>{{ order.customer }}</dd>
        </div>
        <div>
          <dt>商品</dt>
          <dd>{{ order.product }}</dd>
        </div>
        <div>
          <dt>金额</dt>
          <dd>¥{{ order.amount.toFixed(2) }}</dd>
        </div>
        <div>
          <dt>创建时间</dt>
          <dd>{{ order.createdAt }}</dd>
        </div>
      </dl>
    </div>

    <div v-else :class="ui.card" data-testid="order-not-found">
      <h3 :class="ui.title">订单不存在</h3>
      <p :class="ui.missing">
        没有找到编号为 {{ route.params.id }} 的订单，请返回列表重新选择。
      </p>
    </div>
  </section>
</template>
