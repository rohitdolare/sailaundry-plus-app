import { apiRequest } from './apiClient';

export type RegisteredUser = {
  id: string;
  name: string;
  phone: string;
  role: string;
  createdAt: string;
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
