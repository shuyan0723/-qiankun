import { createRouter, createWebHistory } from 'vue-router';
import CustomerList from '../views/CustomerList.vue';

export function createAppRouter() {
  return createRouter({
    history: createWebHistory(
      window.__POWERED_BY_QIANKUN__ ? '/customers' : '/',
    ),
    routes: [
      {
        path: '/',
        name: 'customer-list',
        component: CustomerList,
      },
    ],
  });
}
