import { apiRequest } from './apiClient';

export type RegisteredUser = {
  id: string;
  name: string;
  phone: string;
  role: string;
  /** Set for branch-scoped roles (e.g. BRANCH_ADMIN). */
  branchId?: string | null;
  createdAt: string;
};

export type AdminListUser = {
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
