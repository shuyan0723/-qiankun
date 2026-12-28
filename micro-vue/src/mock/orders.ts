export type OrderStatus = '待发货' | '已完成' | '已取消';

export type Order = {
  id: string;
  customer: string;
  product: string;
  amount: number;
  status: OrderStatus;
  createdAt: string;
};

export const orders: Order[] = [
  {
    id: 'ORD-1001',
    customer: '张三',
    product: '无线机械键盘',
    amount: 399,
    status: '待发货',
    createdAt: '2026-12-28 10:20',
  },
  {
    id: 'ORD-1002',
    customer: '李四',
    product: '27 英寸显示器',
    amount: 1599,
    status: '已完成',
    createdAt: '2026-12-27 16:45',
  },
  {
    id: 'ORD-1003',
    customer: '王五',
    product: '降噪耳机',
    amount: 899,
    status: '待发货',
    createdAt: '2026-12-27 09:10',
  },
  {
    id: 'ORD-1004',
    customer: '赵六',
    product: '人体工学椅',
    amount: 1299,
    status: '已取消',
    createdAt: '2026-12-26 14:05',
  },
];

export function getOrderById(id: string) {
  return orders.find((order) => order.id === id);
}
