import { apiRequest } from './apiClient';

const PUBLIC_CATALOG = '/api/catalog';

const ADMIN_CATEGORIES = '/api/admin/catalog/categories';
const ADMIN_SERVICE_TYPES = '/api/admin/catalog/service-types';
const ADMIN_ITEMS = '/api/admin/catalog/items';
const ADMIN_PRICES = '/api/admin/catalog/prices';

// --- Public ---

export type PublicCatalogResponse = {
  categories: CatalogCategory[];
  serviceTypes: CatalogServiceType[];
  items: PublicCatalogItem[];
};

export type PublicCatalogItem = {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  unit: string;
  sortOrder: number;
  prices: {
    id: string;
    serviceTypeId: string;
    serviceTypeCode: string | null;
    serviceTypeName: string | null;
    amount: number;
    currency: string;
    unit: string | null;
  }[];
};

export const getPublicCatalog = async () => {
  return apiRequest<PublicCatalogResponse>({
    path: PUBLIC_CATALOG,
    method: 'GET',
  });
};

// --- Categories ---

export type CatalogCategory = {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CreateCategoryPayload = {
  name: string;
  slug?: string;
  sortOrder?: number;
  isActive?: boolean;
};

export type UpdateCategoryPayload = Partial<{
  name: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
}>;

export const createCategory = async (accessToken: string, payload: CreateCategoryPayload) => {
  return apiRequest<{ category: CatalogCategory }>({
    path: ADMIN_CATEGORIES,
    method: 'POST',
    accessToken,
    body: payload,
  });
};

export const listCategories = async (accessToken: string, includeInactive = false) => {
  const q = includeInactive ? '?includeInactive=true' : '';
  return apiRequest<{ categories: CatalogCategory[] }>({
    path: `${ADMIN_CATEGORIES}${q}`,
    method: 'GET',
    accessToken,
  });
};

export const updateCategory = async (
  accessToken: string,
  id: string,
  body: UpdateCategoryPayload,
) => {
  return apiRequest<{ category: CatalogCategory }>({
    path: `${ADMIN_CATEGORIES}/${encodeURIComponent(id)}`,
    method: 'PATCH',
    accessToken,
    body,
  });
};

export const deleteCategory = async (accessToken: string, id: string) => {
  return apiRequest<{ deleted: boolean }>({
    path: `${ADMIN_CATEGORIES}/${encodeURIComponent(id)}`,
    method: 'DELETE',
    accessToken,
  });
};

// --- Service types ---

export type CatalogServiceType = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CreateServiceTypePayload = {
  code: string;
  name: string;
  description?: string;
  sortOrder?: number;
  isActive?: boolean;
};

export type UpdateServiceTypePayload = Partial<{
  name: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
}>;

export const createServiceType = async (
  accessToken: string,
  payload: CreateServiceTypePayload,
) => {
  return apiRequest<{ serviceType: CatalogServiceType }>({
    path: ADMIN_SERVICE_TYPES,
    method: 'POST',
    accessToken,
    body: payload,
  });
};

export const listServiceTypes = async (accessToken: string, includeInactive = false) => {
  const q = includeInactive ? '?includeInactive=true' : '';
  return apiRequest<{ serviceTypes: CatalogServiceType[] }>({
    path: `${ADMIN_SERVICE_TYPES}${q}`,
    method: 'GET',
    accessToken,
  });
};

export const updateServiceType = async (
  accessToken: string,
  id: string,
  body: UpdateServiceTypePayload,
) => {
  return apiRequest<{ serviceType: CatalogServiceType }>({
    path: `${ADMIN_SERVICE_TYPES}/${encodeURIComponent(id)}`,
    method: 'PATCH',
    accessToken,
    body,
  });
};

export const deleteServiceType = async (accessToken: string, id: string) => {
  return apiRequest<{ deleted: boolean }>({
    path: `${ADMIN_SERVICE_TYPES}/${encodeURIComponent(id)}`,
    method: 'DELETE',
    accessToken,
  });
};

// --- Items ---

export const CATALOG_UNITS = ['PIECE', 'KG', 'SET'] as const;
export type CatalogUnit = (typeof CATALOG_UNITS)[number];

export type CatalogItem = {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  unit: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CreateItemPayload = {
  categoryId: string;
  name: string;
  slug?: string;
  unit: CatalogUnit | string;
  sortOrder?: number;
  isActive?: boolean;
};

export type UpdateItemPayload = Partial<{
  categoryId: string;
  name: string;
  slug: string;
  unit: string;
  sortOrder: number;
  isActive: boolean;
}>;

export const createItem = async (accessToken: string, payload: CreateItemPayload) => {
  return apiRequest<{ item: CatalogItem }>({
    path: ADMIN_ITEMS,
    method: 'POST',
    accessToken,
    body: payload,
  });
};

export const listItems = async (
  accessToken: string,
  options?: { categoryId?: string; includeInactive?: boolean },
) => {
  const params = new URLSearchParams();
  if (options?.categoryId) params.set('categoryId', options.categoryId);
  if (options?.includeInactive) params.set('includeInactive', 'true');
  const q = params.toString();
  return apiRequest<{ items: CatalogItem[] }>({
    path: q ? `${ADMIN_ITEMS}?${q}` : ADMIN_ITEMS,
    method: 'GET',
    accessToken,
  });
};

export const updateItem = async (accessToken: string, id: string, body: UpdateItemPayload) => {
  return apiRequest<{ item: CatalogItem }>({
    path: `${ADMIN_ITEMS}/${encodeURIComponent(id)}`,
    method: 'PATCH',
    accessToken,
    body,
  });
};

export const deleteItem = async (accessToken: string, id: string) => {
  return apiRequest<{ deleted: boolean }>({
    path: `${ADMIN_ITEMS}/${encodeURIComponent(id)}`,
    method: 'DELETE',
    accessToken,
  });
};

// --- Prices ---

export type CatalogPrice = {
  id: string;
  itemId: string;
  serviceTypeId: string;
  amount: number;
  currency: string;
  unit: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CreatePricePayload = {
  itemId: string;
  serviceTypeId: string;
  amount: number;
  currency?: string;
  unit?: string | null;
};

export type UpdatePricePayload = Partial<{
  amount: number;
  currency: string;
  unit: string | null;
  isActive: boolean;
}>;

export const createPrice = async (accessToken: string, payload: CreatePricePayload) => {
  return apiRequest<{ price: CatalogPrice }>({
    path: ADMIN_PRICES,
    method: 'POST',
    accessToken,
    body: payload,
  });
};

export const listPrices = async (
  accessToken: string,
  options?: { itemId?: string; includeInactive?: boolean },
) => {
  const params = new URLSearchParams();
  if (options?.itemId) params.set('itemId', options.itemId);
  if (options?.includeInactive) params.set('includeInactive', 'true');
  const q = params.toString();
  return apiRequest<{ prices: CatalogPrice[] }>({
    path: q ? `${ADMIN_PRICES}?${q}` : ADMIN_PRICES,
    method: 'GET',
    accessToken,
  });
};

export const updatePrice = async (accessToken: string, id: string, body: UpdatePricePayload) => {
  return apiRequest<{ price: CatalogPrice }>({
    path: `${ADMIN_PRICES}/${encodeURIComponent(id)}`,
    method: 'PATCH',
    accessToken,
    body,
  });
};

export const deletePrice = async (accessToken: string, id: string) => {
  return apiRequest<{ deleted: boolean }>({
    path: `${ADMIN_PRICES}/${encodeURIComponent(id)}`,
    method: 'DELETE',
    accessToken,
  });
};
