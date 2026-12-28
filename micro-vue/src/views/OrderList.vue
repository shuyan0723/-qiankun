<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { css } from '@emotion/css';
import { RouterLink } from 'vue-router';
import { fetchOrders, type Order } from '../api/orders';
import OrderStatusBadge from '../components/OrderStatusBadge.vue';
import RequestState from '../components/RequestState.vue';

const orders = ref<Order[]>([]);
const loading = ref(true);
const errorMessage = ref<string | null>(null);

async function loadOrders() {
  loading.value = true;
  errorMessage.value = null;

  try {
    orders.value = await fetchOrders();
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : '加载订单失败';
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void loadOrders();
});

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
    <RequestState
      :loading="loading"
      :error="errorMessage"
      loading-text="正在加载订单…"
      @retry="loadOrders"
    />

    <template v-if="!loading && !errorMessage">
      <p :class="ui.summary">
        共 {{ orders.length }} 笔订单 · 数据来自 FastAPI
      </p>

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
                <OrderStatusBadge :status="order.status" />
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
    </template>
  </section>
</template>
