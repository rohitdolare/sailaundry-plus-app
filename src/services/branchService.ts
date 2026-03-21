import { apiRequest } from './apiClient';

export type Branch = {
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
};

export type BranchAdminProfile = {
  id: string;
  name: string;
  phone: string;
  role: string;
} | null;

export type CreateBranchPayload = {
  branchCode: string;
  locality: string;
  city: string;
  state: string;
  pincode: string;
  addressLine1: string;
  addressLine2?: string;
  phone?: string;
  lat?: number;
  lng?: number;
  status?: string;
};

/** Base path — must include `/api` so requests hit your Express API (not bare `/admin/...`). */
const ADMIN_BRANCHES_PATH = '/api/admin/branches';

export const listBranches = async (accessToken: string) => {
  return apiRequest<{ branches: Branch[] }>({
    path: ADMIN_BRANCHES_PATH,
    method: 'GET',
    accessToken,
  });
};

export const createBranch = async (payload: CreateBranchPayload, accessToken: string) => {
  return apiRequest<{ branch: Branch }>({
    path: ADMIN_BRANCHES_PATH,
    method: 'POST',
    body: payload,
    accessToken,
  });
};

/** Fields allowed by PATCH /admin/branches/:id */
export type UpdateBranchPayload = Partial<{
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
}>;

export const updateBranch = async (
  id: string,
  body: UpdateBranchPayload,
  accessToken: string,
) => {
  return apiRequest<{ branch: Branch }>({
    path: `${ADMIN_BRANCHES_PATH}/${encodeURIComponent(id)}`,
    method: 'PATCH',
    body,
    accessToken,
  });
};

export const assignBranchAdmin = async (
  branchId: string,
  userId: string,
  accessToken: string,
) => {
  return apiRequest<{ branch: Branch }>({
    path: `${ADMIN_BRANCHES_PATH}/${encodeURIComponent(branchId)}/assign-admin`,
    method: 'POST',
    body: { userId },
    accessToken,
  });
};

export const getBranchAdmin = async (branchId: string, accessToken: string) => {
  return apiRequest<{ user: BranchAdminProfile }>({
    path: `${ADMIN_BRANCHES_PATH}/${encodeURIComponent(branchId)}/admin`,
    method: 'GET',
    accessToken,
  });
};

type ReplaceBranchAdminCreatePayload = {
  name: string;
  phone: string;
  password: string;
};

type ReplaceBranchAdminExistingPayload = {
  userId: string;
  allowTransfer?: boolean;
};

export const replaceBranchAdmin = async (
  branchId: string,
  payload: ReplaceBranchAdminCreatePayload | ReplaceBranchAdminExistingPayload,
  accessToken: string,
) => {
  return apiRequest<{
    branch: Pick<Branch, 'id' | 'branchCode' | 'adminUserId' | 'updatedAt'>;
    user: { id: string; name: string; phone: string; role: string; branchId: string | null };
    previousAdminUserId: string | null;
  }>({
    path: `${ADMIN_BRANCHES_PATH}/${encodeURIComponent(branchId)}/replace-admin`,
    method: 'POST',
    body: payload,
    accessToken,
  });
};
