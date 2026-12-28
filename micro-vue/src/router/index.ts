import { createRouter, createWebHistory } from 'vue-router';
import OrderList from '../views/OrderList.vue';
import OrderDetail from '../views/OrderDetail.vue';

export function createAppRouter() {
  return createRouter({
    history: createWebHistory(
      window.__POWERED_BY_QIANKUN__ ? '/orders' : '/',
    ),
    routes: [
      {
        path: '/',
        name: 'order-list',
        component: OrderList,
      },
      {
        path: '/detail/:id',
        name: 'order-detail',
        component: OrderDetail,
      },
    ],
  });
}
