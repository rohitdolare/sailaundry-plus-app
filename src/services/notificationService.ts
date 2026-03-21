import { apiRequest } from './apiClient';

export type NotificationType = 'order_created' | string;
export type BroadcastNotificationType = 'notice' | 'leave_notice' | 'catalog_update' | 'offer';

export type AppNotification = {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  data?: {
    orderId?: string;
    deepLink?: string;
    [key: string]: string | number | boolean | null | undefined;
  } | null;
};

export type BroadcastHistoryItem = {
  id: string;
  type?: BroadcastNotificationType | string;
  category?: BroadcastNotificationType | string;
  title: string;
  body: string;
  deepLink?: string | null;
  sentByUserId?: string | null;
  sentByRole?: string | null;
  createdAt: string;
};

type ListNotificationsResponse = {
  notifications: AppNotification[];
  nextCursor?: string | null;
};

type BroadcastHistoryResponse = {
  items: BroadcastHistoryItem[];
  nextCursor?: string | null;
};

export const listNotifications = async (accessToken: string, cursor?: string) => {
  const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';
  return apiRequest<ListNotificationsResponse>({
    path: `/api/notifications${query}`,
    method: 'GET',
    accessToken,
  });
};

export const markNotificationRead = async (notificationId: string, accessToken: string) => {
  return apiRequest<{ notification: AppNotification }>({
    path: `/api/notifications/${encodeURIComponent(notificationId)}/read`,
    method: 'PATCH',
    accessToken,
  });
};

export const markAllNotificationsRead = async (accessToken: string) => {
  return apiRequest<{ updatedCount: number }>({
    path: '/api/notifications/read-all',
    method: 'PATCH',
    accessToken,
  });
};

export const registerPushToken = async (
  payload: { pushToken: string; platform: 'ios' | 'android'; appVersion?: string },
  accessToken: string,
) => {
  return apiRequest<{ registered: boolean }>({
    path: '/api/push-tokens',
    method: 'POST',
    body: payload,
    accessToken,
  });
};

export const notifyOrderCreated = async (
  payload: { orderId: string; customerId: string },
  accessToken: string,
) => {
  return apiRequest<{ accepted: boolean }>({
    path: '/api/notifications/events/order-created',
    method: 'POST',
    body: payload,
    accessToken,
    headers: {
      'X-Idempotency-Key': `order-created:${payload.orderId}:${payload.customerId}`,
    },
  });
};

export const sendBroadcastNotification = async (
  payload: {
    type: BroadcastNotificationType;
    title: string;
    body: string;
    deepLink?: string | null;
  },
  accessToken: string,
) => {
  return apiRequest<BroadcastHistoryItem>({
    path: '/api/notifications/broadcast',
    method: 'POST',
    body: payload,
    accessToken,
  });
};

export const listBroadcastHistory = async (
  accessToken: string,
  options?: { cursor?: string; limit?: number },
) => {
  const queryParams = new URLSearchParams();
  if (options?.cursor) queryParams.set('cursor', options.cursor);
  if (typeof options?.limit === 'number' && Number.isFinite(options.limit)) {
    queryParams.set('limit', String(options.limit));
  }
  const query = queryParams.toString();
  const raw = await apiRequest<
    | BroadcastHistoryItem[]
    | {
        broadcasts?: BroadcastHistoryItem[];
        items?: BroadcastHistoryItem[];
        history?: BroadcastHistoryItem[];
        notifications?: BroadcastHistoryItem[];
        records?: BroadcastHistoryItem[];
        rows?: BroadcastHistoryItem[];
        nextCursor?: string | null;
        cursor?: string | null;
      }
  >({
    path: `/api/notifications/broadcast/history${query ? `?${query}` : ''}`,
    method: 'GET',
    accessToken,
  });
  const normalizedItems = Array.isArray(raw)
    ? raw
    : raw.broadcasts ||
      raw.items ||
      raw.history ||
      raw.notifications ||
      raw.records ||
      raw.rows ||
      [];

    console.log("history response raw:", raw);
    
  return {
    items: normalizedItems,
    nextCursor: Array.isArray(raw) ? null : raw.nextCursor ?? raw.cursor ?? null,
  } satisfies BroadcastHistoryResponse;
};
