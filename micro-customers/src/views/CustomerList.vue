<script setup lang="ts">
import { css } from '@emotion/css';

type Customer = {
  id: number;
  name: string;
  email: string;
  city: string;
};

const customers: Customer[] = [
  { id: 1, name: '张三', email: 'zhangsan@example.com', city: '北京' },
  { id: 2, name: '李四', email: 'lisi@example.com', city: '上海' },
  { id: 3, name: '王五', email: 'wangwu@example.com', city: '深圳' },
  { id: 4, name: '赵六', email: 'zhaoliu@example.com', city: '杭州' },
];

const ui = {
  summary: css({
    margin: '0 0 10px',
    color: '#6b7f96',
    fontSize: 12,
  }),
  tableWrap: css({
    overflowX: 'auto',
    border: '1px solid #d5e3f2',
    borderRadius: 12,
    background: '#ffffff',
  }),
  table: css({
    width: '100%',
    minWidth: 520,
    borderCollapse: 'collapse',
    fontSize: 12.5,

    th: {
      padding: '10px 12px',
      borderBottom: '1px solid #d5e3f2',
      background: '#eff5fd',
      color: '#4a607a',
      fontSize: 11,
      fontWeight: 700,
      textAlign: 'left',
      whiteSpace: 'nowrap',
    },

    td: {
      padding: '11px 12px',
      borderTop: '1px solid #eef3fa',
      color: '#132238',
      verticalAlign: 'middle',
    },

    'tbody tr:first-child td': {
      borderTop: 'none',
    },

    'tbody tr:hover td': {
      background: '#f8fbff',
    },
  }),
};
</script>

<template>
  <section data-testid="customer-list">
    <p :class="ui.summary">共 {{ customers.length }} 位客户 · 示例数据</p>

    <div :class="ui.tableWrap">
      <table :class="ui.table">
        <thead>
          <tr>
            <th>客户</th>
            <th>邮箱</th>
            <th>城市</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="customer in customers" :key="customer.id">
            <td>
              <strong>{{ customer.name }}</strong>
            </td>
            <td>{{ customer.email }}</td>
            <td>{{ customer.city }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
