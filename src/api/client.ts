import axios, { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';

interface CsrfTokenResponse {
  token: string;
  headerName: string;
  parameterName: string;
}

const baseURL = import.meta.env.VITE_API_BASE_URL || '';
const csrfClient = axios.create({ baseURL, withCredentials: true, withXSRFToken: false });
let csrfTokenPromise: Promise<CsrfTokenResponse> | undefined;

const isCsrfTokenResponse = (value: unknown): value is CsrfTokenResponse => {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Partial<CsrfTokenResponse>;
  return (
    typeof candidate.token === 'string'
    && typeof candidate.headerName === 'string'
    && typeof candidate.parameterName === 'string'
  );
};

const loadCsrfToken = async (): Promise<CsrfTokenResponse> => {
  if (!csrfTokenPromise) {
    csrfTokenPromise = csrfClient.get<unknown>('/api/auth/csrf')
      .then(({ data }) => {
        if (!isCsrfTokenResponse(data)) {
          throw new Error('Invalid CSRF token response.');
        }
        return data;
      })
      .catch((error) => {
        csrfTokenPromise = undefined;
        throw error;
      });
  }
  return csrfTokenPromise;
};

const setRequestHeader = (
  config: InternalAxiosRequestConfig,
  headerName: string,
  value: string,
) => {
  if (!config.headers) {
    config.headers = new AxiosHeaders();
  }
  config.headers.set(headerName, value);
};

const apiClient = axios.create({
  baseURL,
  withCredentials: true,
  // Spring Security returns the request token from /csrf; do not replace it with the cookie value.
  withXSRFToken: false,
});

apiClient.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toLowerCase();
  if (!['get', 'head', 'options'].includes(method)) {
    const csrf = await loadCsrfToken();
    setRequestHeader(config, csrf.headerName, csrf.token);
  }
  return config;
});

export const resetCsrfToken = () => {
  csrfTokenPromise = undefined;
};

export default apiClient;
