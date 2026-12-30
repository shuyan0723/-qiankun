import { getAuthToken } from '../bridge';

export type OrderStatus = '待发货' | '已完成' | '已取消';

export type Order = {
  id: string;
  customer: string;
  product: string;
  amount: number;
  status: OrderStatus;
  createdAt: string;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const API_BASE = (
  import.meta.env.VITE_API_BASE ?? 'http://localhost:8000'
).replace(/\/$/, '');

async function request<T>(path: string): Promise<T> {
  let response: Response;
  const headers = new Headers({ Accept: 'application/json' });
  const token = getAuthToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers,
    });
  } catch {
    throw new ApiError(
      '无法连接订单服务，请确认 FastAPI 已在 8000 端口启动',
      0,
    );
  }

  if (!response.ok) {
    let message = `请求失败（HTTP ${response.status}）`;
    try {
      const data = (await response.json()) as { detail?: unknown };
      if (typeof data.detail === 'string') {
        message = data.detail;
      }
    } catch {
      // 响应不是 JSON 时使用默认错误信息
    }
    throw new ApiError(message, response.status);
  }

  return (await response.json()) as T;
}

export function fetchOrders() {
  return request<Order[]>('/api/orders');
}

export function fetchOrderById(id: string) {
  return request<Order>(`/api/orders/${encodeURIComponent(id)}`);
}
