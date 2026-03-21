import { apiRequest } from './apiClient';

export type OrderLineInput = {
  itemId: string;
  serviceTypeId: string;
  quantity: number;
};

export type CreateOrderPayload = {
  branchId: string;
  customerId?: string;
  neededAt: string;
  items: OrderLineInput[];
};

export type UpdateOrderPayload = Partial<{
  neededAt: string;
  items: OrderLineInput[];
  status: string;
}>;

export type OrderItem = {
  categoryId: string | null;
  itemId: string;
  itemName: string | null;
  unit: string | null;
  serviceTypeId: string;
  serviceTypeCode: string | null;
  serviceTypeName: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

/** Normalized snapshot from API: { name, phone } */
export type CustomerSnapshot = {
  name?: string | null;
  phone?: string | null;
};

export type Order = {
  id: string;
  branchId: string;
  createdByUserId: string;
  createdByRole: string;
  /** Present when order is tied to a customer profile */
  customerId?: string;
  /** Top-level convenience fields (list + detail) */
  customerName?: string | null;
  customerPhone?: string | null;
  /** Always normalized to { name, phone } when present */
  customerSnapshot?: CustomerSnapshot | null;
  orderNumber?: string;
  orderSequence?: number;
  status: 'CREATED' | 'DONE' | 'PAID' | string;
  neededAt: string;
  items: OrderItem[];
  subtotal: number;
  totalAmount: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
  statusHistory: Array<{
    status: string;
    at: string;
    byUserId: string;
    byRole: string;
  }>;
};

/**
 * Resolves display name & phone from API top-level fields or customerSnapshot.
 */
export function getOrderCustomerDisplay(order: Order): { name: string; phone: string } | null {
  const name = String(order.customerName ?? order.customerSnapshot?.name ?? '').trim();
  const phone = String(order.customerPhone ?? order.customerSnapshot?.phone ?? '').trim();
  if (!name && !phone) return null;
  return {
    name: name || '—',
    phone: phone || '—',
  };
}

export const createOrder = async (payload: CreateOrderPayload, accessToken: string) => {
  return apiRequest<{ order: Order }>({
    path: '/api/orders',
    method: 'POST',
    body: payload,
    accessToken,
  });
};

export const listOrders = async (accessToken: string) => {
  return apiRequest<{ orders: Order[] }>({
    path: '/api/orders',
    method: 'GET',
    accessToken,
  });
};

export const getOrderById = async (id: string, accessToken: string) => {
  return apiRequest<{ order: Order }>({
    path: `/api/orders/${encodeURIComponent(id)}`,
    method: 'GET',
    accessToken,
  });
};

export const updateOrder = async (id: string, payload: UpdateOrderPayload, accessToken: string) => {
  return apiRequest<{ order: Order }>({
    path: `/api/orders/${encodeURIComponent(id)}`,
    method: 'PATCH',
    body: payload,
    accessToken,
  });
};

export const deleteOrder = async (id: string, accessToken: string) => {
  return apiRequest<{ deleted: boolean }>({
    path: `/api/orders/${encodeURIComponent(id)}`,
    method: 'DELETE',
    accessToken,
  });
};
