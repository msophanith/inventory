const LOGIN_EVENT_ENDPOINT = '/api/auth/login-event';

export async function notifyServerLoginEvent(
  accessToken: string,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const token = accessToken.trim();
  if (!token) return false;

  try {
    const response = await fetchImpl(LOGIN_EVENT_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: '{}',
      credentials: 'same-origin',
      keepalive: true,
    });
    return response.ok;
  } catch {
    return false;
  }
}
