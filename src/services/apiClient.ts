import { Platform } from 'react-native';

const API_HOST = '192.168.31.137';
const API_PORT = '5000';

const getBaseHost = () => {
  if (API_HOST) {
    return `http://${API_HOST}:${API_PORT}`;
  }
  const fallbackHost = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
  return `http://${fallbackHost}:${API_PORT}`;
};

export class ApiRequestError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = 'ApiRequestError';
    this.code = code;
    this.status = status;
  }
}

type ApiErrorResponse = {
  ok: false;
  error: {
    code: string;
    message: string;
  };
};

type ApiRequestOptions = {
  path: string;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: object;
  accessToken?: string;
};

const parseApiError = (data: unknown, fallbackMessage: string) => {
  if (
    data &&
    typeof data === 'object' &&
    'ok' in data &&
    (data as ApiErrorResponse).ok === false
  ) {
    const apiError = (data as ApiErrorResponse).error;
    if (apiError?.message && apiError?.code) {
      return apiError;
    }
  }
  return {
    code: 'INTERNAL_SERVER_ERROR',
    message: fallbackMessage,
  };
};

export const apiRequest = async <TData>({
  path,
  method = 'GET',
  body,
  accessToken,
}: ApiRequestOptions): Promise<TData> => {
  const requestUrl = `${getBaseHost()}${path}`;
  try {
    const response = await fetch(requestUrl, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });

    const data = (await response.json()) as
      | { ok: true; data: TData }
      | ApiErrorResponse;

    if (!response.ok) {
      const parsed = parseApiError(data, 'Request failed. Please try again.');
      console.error('[apiRequest] API error', {
        url: requestUrl,
        path,
        method,
        status: response.status,
        code: parsed.code,
        message: parsed.message,
      });
      throw new ApiRequestError(parsed.message, parsed.code, response.status);
    }

    return data.data;
  } catch (error) {
    console.error('[apiRequest] Network/unknown error', {
      url: requestUrl,
      path,
      method,
      error,
    });
    throw error;
  }
};
