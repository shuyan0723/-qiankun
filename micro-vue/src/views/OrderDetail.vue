<script setup lang="ts">
import { ref, watch } from 'vue';
import { css } from '@emotion/css';
import { RouterLink, useRoute } from 'vue-router';
import {
  ApiError,
  fetchOrderById,
  type Order,
} from '../api/orders';
import OrderStatusBadge from '../components/OrderStatusBadge.vue';
import RequestState from '../components/RequestState.vue';

const route = useRoute();
const order = ref<Order | null>(null);
const loading = ref(true);
const errorMessage = ref<string | null>(null);
const notFound = ref(false);

async function loadOrder() {
  loading.value = true;
  errorMessage.value = null;
  notFound.value = false;
  order.value = null;

  try {
    order.value = await fetchOrderById(String(route.params.id));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound.value = true;
    } else {
      errorMessage.value =
        error instanceof Error ? error.message : '加载订单详情失败';
    }
  } finally {
    loading.value = false;
  }
}

watch(
  () => String(route.params.id),
  () => {
    void loadOrder();
  },
  { immediate: true },
);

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

    <RequestState
      :loading="loading"
      :error="errorMessage"
      loading-text="正在加载订单详情…"
      @retry="loadOrder"
    />

    <template v-if="!loading && !errorMessage">
      <div v-if="notFound" :class="ui.card" data-testid="order-not-found">
        <h3 :class="ui.title">订单不存在</h3>
        <p :class="ui.missing">
          没有找到编号为 {{ route.params.id }} 的订单，请返回列表重新选择。
        </p>
      </div>

      <div v-else-if="order" :class="ui.card">
        <div :class="ui.head">
          <div>
            <span :class="ui.label">订单详情</span>
            <h3 :class="ui.title">{{ order.id }}</h3>
          </div>
          <OrderStatusBadge :status="order.status" />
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
    </template>
  </section>
</template>
