const DEV_BASE_URL = 'http://192.168.31.137:5000';
const PROD_BASE_URL = 'https://sailaundry-plus-backend.vercel.app';
const BASE_URL = __DEV__ ? DEV_BASE_URL : PROD_BASE_URL;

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
  headers?: Record<string, string>;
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
  headers,
}: ApiRequestOptions): Promise<TData> => {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const requestUrl = `${BASE_URL}${normalizedPath}`;
  try {
    const response = await fetch(requestUrl, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...(headers || {}),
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
