import type { AxiosInstance } from 'axios';
import toast from 'react-hot-toast';
import { ApiError } from '@/api/types';
import { reportWebApiErrorToSentry } from '@/lib/sentry/report-api-error';
import { showErrorToast } from '@/lib/utils/toast-helpers';

/** Message for network/connection failures; used internally. No toast or console log. */
const NETWORK_ERROR_MESSAGE = 'Connection problem. Some data may not have loaded.';

/** Time window in ms: same error key only shows one toast within this window. */
const DEDUP_WINDOW_MS = 5000;

/** In-memory deduplication: last shown toast key and time. */
let lastToastKey: string | null = null;
let lastToastTime = 0;

/**
 * Returns true if the error indicates a network/connection issue (no response or timeout).
 */
function isNetworkError(err: unknown): boolean {
  if (err && typeof err === 'object' && 'response' in err) {
    const res = (err as { response?: unknown }).response;
    if (res != null) return false;
  }
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    const code = (err as { code?: string }).code;
    if (code === 'ERR_NETWORK') return true;
    if (msg === 'network error') return true;
    if (msg.includes('timeout') && msg.includes('exceeded')) return true;
  }
  return false;
}

/**
 * Normalizes Axios error response body to ApiError shape.
 * Network-style errors (no response, timeout, ERR_NETWORK) get a single user-facing message.
 */
function nestResponseMessage(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;
  const raw = (data as { message?: unknown }).message;
  if (typeof raw === 'string') return raw;
  if (Array.isArray(raw) && raw.every((x) => typeof x === 'string')) return raw.join(' ');
  return null;
}

function correlationIdFromBody(data: unknown): string | undefined {
  if (data && typeof data === 'object' && 'correlationId' in data) {
    const id = (data as { correlationId: unknown }).correlationId;
    return typeof id === 'string' && id.trim() ? id.trim() : undefined;
  }
  return undefined;
}

/**
 * Machine-readable code from the body: explicit `code`, else an UPPER_SNAKE `error` field
 * (e.g. OFFSITE_NOT_ALLOWED) so clients can show their own translated copy.
 */
function errorCodeFromBody(data: unknown): string | undefined {
  if (!data || typeof data !== 'object') return undefined;
  if ('code' in data) return String((data as { code: unknown }).code);
  const error = (data as { error?: unknown }).error;
  return typeof error === 'string' && /^[A-Z][A-Z0-9_]+$/.test(error) ? error : undefined;
}

function normalizeError(err: unknown): ApiError {
  if (err && typeof err === 'object' && 'response' in err) {
    const res = (err as { response?: { data?: unknown; status?: number } }).response;
    if (res) {
      const data = res.data;
      const fromBody = nestResponseMessage(data);
      const message =
        fromBody ??
          (res.status === 401
            ? 'Unauthorized'
            : res.status === 403
              ? 'Forbidden'
              : res.status && res.status >= 500
                ? 'Server error. Please try again.'
                : 'Request failed');
      return {
        message,
        status: res.status,
        code: errorCodeFromBody(data),
        correlationId: correlationIdFromBody(data),
      };
    }
  }
  if (err instanceof Error) {
    if (isNetworkError(err)) {
      return { message: NETWORK_ERROR_MESSAGE };
    }
    return { message: err.message };
  }
  return { message: 'Request failed' };
}

/**
 * Key used for deduplication: same key within DEDUP_WINDOW_MS only shows one toast.
 */
function getToastKey(apiError: ApiError): string {
  return apiError.message === NETWORK_ERROR_MESSAGE ? 'network' : apiError.message;
}

/**
 * Applies response/error interceptors to the Axios instance.
 * On 4xx/5xx, normalizes to ApiError and rethrows so TanStack Query sees failures.
 * Network/connection errors fail silently (no toast, no console log); cached data remains in use.
 * Other error toasts are deduplicated by key within DEDUP_WINDOW_MS.
 */
export function applyErrorInterceptors(axiosInstance: AxiosInstance): void {
  axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
      const apiError = normalizeError(error);
      const isNetwork = apiError.message === NETWORK_ERROR_MESSAGE;

      // Report network / 5xx / 409 / 422 after normalize. Never attach bodies/headers.
      reportWebApiErrorToSentry(apiError);

      if (!isNetwork) {
        const skipToast = (error.config as { meta?: { skipErrorToast?: boolean } })?.meta?.skipErrorToast;
        // Grant denials are expected when a page probes tracker-only APIs; do not surface them.
        const hideGrantDenial = apiError.message === 'You have not been granted performance tracking';
        if (!skipToast && !hideGrantDenial) {
          const key = getToastKey(apiError);
          const now = Date.now();
          if (key !== lastToastKey || now - lastToastTime >= DEDUP_WINDOW_MS) {
            showErrorToast(apiError.message, toast);
            lastToastKey = key;
            lastToastTime = now;
          }
        }
      }

      const enhanced = new Error(apiError.message) as Error & { apiError?: ApiError };
      enhanced.apiError = apiError;
      throw enhanced;
    }
  );
}
