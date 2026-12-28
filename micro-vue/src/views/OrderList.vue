<script setup lang="ts">
import { css } from '@emotion/css';
import { RouterLink } from 'vue-router';
import { orders, type OrderStatus } from '../mock/orders';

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
  summary: css({
    margin: '0 0 10px',
    color: '#738b80',
    fontSize: 12,
  }),
  tableWrap: css({
    overflowX: 'auto',
    border: '1px solid #dceae2',
    borderRadius: 12,
    background: '#ffffff',
  }),
  table: css({
    width: '100%',
    minWidth: 720,
    borderCollapse: 'collapse',
    fontSize: 12.5,

    th: {
      padding: '10px 12px',
      borderBottom: '1px solid #dceae2',
      background: '#eff8f4',
      color: '#466154',
      fontSize: 11,
      fontWeight: 700,
      textAlign: 'left',
      whiteSpace: 'nowrap',
    },

    td: {
      padding: '11px 12px',
      borderTop: '1px solid #eef5f1',
      color: '#10231b',
      verticalAlign: 'middle',
    },

    'tbody tr:first-child td': {
      borderTop: 'none',
    },

    'tbody tr:hover td': {
      background: '#f8fcfa',
    },

    'th:last-child, td:last-child': {
      textAlign: 'right',
    },
  }),
  status: css({
    display: 'inline-flex',
    padding: '3px 8px',
    borderRadius: 999,
    fontSize: 11,
    fontWeight: 600,
    whiteSpace: 'nowrap',
  }),
  link: css({
    color: '#0b7a58',
    fontSize: 12,
    fontWeight: 600,
    whiteSpace: 'nowrap',

    '&:hover': {
      textDecoration: 'underline',
    },
  }),
};
</script>

<template>
  <section data-testid="order-list">
    <p :class="ui.summary">共 {{ orders.length }} 笔订单 · 当前使用 mock 数据</p>

    <div :class="ui.tableWrap">
      <table :class="ui.table">
        <thead>
          <tr>
            <th>订单号</th>
            <th>客户</th>
            <th>商品</th>
            <th>金额</th>
            <th>状态</th>
            <th>创建时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="order in orders" :key="order.id">
            <td>
              <strong>{{ order.id }}</strong>
            </td>
            <td>{{ order.customer }}</td>
            <td>{{ order.product }}</td>
            <td>¥{{ order.amount.toFixed(2) }}</td>
            <td>
              <span :class="[ui.status, statusStyles[order.status]]">
                {{ order.status }}
              </span>
            </td>
            <td>{{ order.createdAt }}</td>
            <td>
              <RouterLink
                :to="{ name: 'order-detail', params: { id: order.id } }"
                :class="ui.link"
                :data-testid="`order-link-${order.id}`"
              >
                详情 →
              </RouterLink>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
