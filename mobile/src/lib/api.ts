const API_URL = process.env.EXPO_PUBLIC_API_URL;

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  if (!API_URL) {
    throw new ApiError(
      'Adresse du serveur non configurée.',
      0,
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(
      `${API_URL.replace(/\/$/, '')}${path}`,
      {
        ...options,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          ...options.headers,
        },
        signal: controller.signal,
      },
    );

    if (!response.ok) {
      throw new ApiError(
        response.status === 429
          ? 'Trop de demandes. Réessayez plus tard.'
          : response.status >= 500
            ? 'Le serveur rencontre un problème.'
            : 'La demande n’a pas pu être traitée.',
        response.status,
      );
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    throw new ApiError(
      'Connexion impossible. Vérifiez le réseau et réessayez.',
      0,
    );
  } finally {
    clearTimeout(timeout);
  }
}
