import { apiRequest } from './apiClient';

export type RegisteredUser = {
  id: string;
  name: string;
  phone: string;
  role: string;
  /** Set for branch-scoped roles (e.g. BRANCH_ADMIN). */
  branchId?: string | null;
  branch?: {
    id: string;
    branchCode: string;
    locality: string;
    city: string;
    state: string;
    pincode: string;
    addressLine1: string;
    addressLine2: string | null;
    phone: string | null;
    lat: number | null;
    lng: number | null;
    status: string;
    adminUserId: string | null;
    createdAt: string;
    updatedAt: string;
    /** Derived display label (e.g. "BR001 - Andheri"). */
    name?: string;
  } | null;
  createdAt: string;
  updatedAt?: string;
};

export type AdminListUser = {
  id: string;
  name: string;
  phone: string;
  role: string;
  createdAt?: string;
  branchId?: string | null;
};

export type CustomerListItem = {
  id: string;
  name: string;
  phone: string;
  role: string;
  createdAt?: string;
  branchId?: string | null;
};

type CreateBranchAdminPayload = {
  name: string;
  phone: string;
  password: string;
  branchId: string;
};

type RegisterPayload = {
  name: string;
  phone: string;
  password: string;
};

type LoginPayload = {
  phone: string;
  password: string;
};

export type LoginResponse = {
  user: RegisteredUser;
  token: string;
  tokenType: 'Bearer';
  expiresIn: string;
};

export const registerCustomer = async (payload: RegisterPayload) => {
  return apiRequest<{ user: RegisteredUser }>({
    path: '/api/register',
    method: 'POST',
    body: payload,
  });
};

export const loginCustomer = async (payload: LoginPayload) => {
  return apiRequest<LoginResponse>({
    path: '/api/login',
    method: 'POST',
    body: payload,
  });
};

export const getMe = async (accessToken: string) => {
  return apiRequest<{ user: RegisteredUser }>({
    path: '/api/me',
    method: 'GET',
    accessToken,
  });
};

export const listAdminUsers = async (accessToken: string) => {
  return apiRequest<{ users: AdminListUser[] }>({
    path: '/api/admin/users',
    method: 'GET',
    accessToken,
  });
};

export const listBranchAdmins = async (accessToken: string) => {
  return apiRequest<{ users: AdminListUser[] }>({
    path: '/api/admin/branch-admins',
    method: 'GET',
    accessToken,
  });
};

export const createBranchAdmin = async (
  payload: CreateBranchAdminPayload,
  accessToken: string,
) => {
  return apiRequest<{ user: AdminListUser; branch?: { id: string; adminUserId: string | null } }>({
    path: '/api/admin/branch-admins',
    method: 'POST',
    body: payload,
    accessToken,
  });
};

export const searchCustomers = async (query: string, accessToken: string) => {
  return apiRequest<{ customers: CustomerListItem[] }>({
    path: `/api/customers/search?q=${encodeURIComponent(query)}`,
    method: 'GET',
    accessToken,
  });
};

export const createCustomerInline = async (
  payload: { name: string; phone: string },
  accessToken: string,
) => {
  return apiRequest<{ customer: CustomerListItem }>({
    path: '/api/customers',
    method: 'POST',
    body: payload,
    accessToken,
  });
};

export const listCustomers = async (accessToken: string) => {
  return apiRequest<{ customers: CustomerListItem[] }>({
    path: '/api/customers',
    method: 'GET',
    accessToken,
  });
};
