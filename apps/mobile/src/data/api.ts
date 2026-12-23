import { Platform } from 'react-native';
import Constants from 'expo-constants';
import type { Session } from '@biyahe/shared';
import { useAuth } from '../store/auth';

function resolveBaseUrl() {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (Platform.OS !== 'web' && (!configured || configured.includes('localhost'))) {
    const host = Constants.expoConfig?.hostUri?.split(':')[0];
    if (host) return `http://${host}:3000/api/v1`;
  }
  return configured || 'http://localhost:3000/api/v1';
}

const baseUrl = resolveBaseUrl();
let refreshing: Promise<Session> | null = null;
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
async function request<T>(path: string, method: string, body: unknown, token?: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new ApiError(
      'Cannot reach Biyahe. Check your connection and API address, then retry.',
      0,
    );
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new ApiError(data.error || 'The request could not be completed.', response.status);
  return data;
}
export async function api<T>(
  path: string,
  method = 'GET',
  body?: unknown,
  authenticated = true,
): Promise<T> {
  const session = useAuth.getState().session;
  try {
    return await request<T>(path, method, body, authenticated ? session?.accessToken : undefined);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || !authenticated || !session)
      throw error;
    refreshing ??= request<Session>('/auth/refresh', 'POST', { refreshToken: session.refreshToken })
      .then(async (next) => {
        if (useAuth.getState().session?.refreshToken !== session.refreshToken)
          throw new ApiError('Session changed. Please retry.', 401);
        await useAuth.getState().setSession(next);
        return next;
      })
      .finally(() => {
        refreshing = null;
      });
    let next: Session;
    try {
      next = await refreshing;
    } catch (refreshError) {
      if (
        refreshError instanceof ApiError &&
        refreshError.status === 401 &&
        useAuth.getState().session?.refreshToken === session.refreshToken
      )
        await useAuth.getState().setSession(null);
      throw refreshError;
    }
    return request<T>(path, method, body, next.accessToken);
  }
}
