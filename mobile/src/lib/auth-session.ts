import * as SecureStore from 'expo-secure-store';
import { ApiError, apiRequest } from './api';

const ACCESS_KEY = 'ccpd_access_token';
const REFRESH_KEY = 'ccpd_refresh_token';

export type CCPDUser = {
  id: string;
  fullName: string;
  email?: string;
  role: string;
  provinceId: string | null;
};

type TokenResponse = {
  accessToken: string;
  refreshToken: string;
};

export async function saveSession(
  tokens: TokenResponse,
): Promise<void> {
  await SecureStore.setItemAsync(
    REFRESH_KEY,
    tokens.refreshToken,
  );

  await SecureStore.setItemAsync(
    ACCESS_KEY,
    tokens.accessToken,
  );
}

export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync(ACCESS_KEY);
  await SecureStore.deleteItemAsync(REFRESH_KEY);
}

export async function loginCCPD(
  email: string,
  password: string,
): Promise<CCPDUser> {
  const result = await apiRequest<
    TokenResponse & { user: CCPDUser }
  >('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      password,
    }),
  });

  await saveSession(result);

  return result.user;
}

export async function getAccessToken(): Promise<string | null> {
  const token = await SecureStore.getItemAsync(ACCESS_KEY);

  if (token) {
    return token;
  }

  const refreshToken = await SecureStore.getItemAsync(
    REFRESH_KEY,
  );

  if (!refreshToken) {
    return null;
  }

  return refreshAccessToken();
}

let refreshing: Promise<string | null> | null = null;

export function refreshAccessToken(): Promise<string | null> {
  if (!refreshing) {
    refreshing = performRefresh().finally(() => { refreshing = null; });
  }
  return refreshing;
}

async function performRefresh(): Promise<string | null> {
  const refreshToken = await SecureStore.getItemAsync(
    REFRESH_KEY,
  );

  if (!refreshToken) {
    return null;
  }

  try {
    const result = await apiRequest<TokenResponse>(
      '/auth/refresh',
      {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      },
    );

    if (await SecureStore.getItemAsync(REFRESH_KEY) !== refreshToken) return null;
    await saveSession(result);
    return result.accessToken;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      if (await SecureStore.getItemAsync(REFRESH_KEY) === refreshToken) await clearSession();
      return null;
    }
    throw err;
  }
}

export async function getCurrentUser(): Promise<CCPDUser | null> {
  let token = await getAccessToken();

  if (!token) {
    return null;
  }

  try {
    return await apiRequest<CCPDUser>('/auth/me', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } catch (err) {
    if (!(err instanceof ApiError) || err.status !== 401) throw err;
    token = await refreshAccessToken();

    if (!token) {
      return null;
    }

    return apiRequest<CCPDUser>('/auth/me', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }
}

export async function logoutCCPD(): Promise<void> {
  const accessToken = await SecureStore.getItemAsync(
    ACCESS_KEY,
  );

  const refreshToken = await SecureStore.getItemAsync(
    REFRESH_KEY,
  );

  try {
    if (accessToken && refreshToken) {
      await apiRequest('/auth/logout', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ refreshToken }),
      });
    }
  } finally {
    await clearSession();
  }
}
