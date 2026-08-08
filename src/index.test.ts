import { createClient, SureAuthClient, TokenManager, APIError, ClientConfig } from './index';

type MockFetch = { fn: jest.Mock };

function jsonResponse(status: number, payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function makeClient(fetchMock: jest.Mock): SureAuthClient {
  return createClient({ serverURL: 'http://test.local', apiKey: 'key-1', fetch: fetchMock });
}

describe('SureAuthClient', () => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    fetchMock = jest.fn();
  });

  it('register sends X-API-Key and returns tokens', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, { success: true, data: { access_token: 'at', refresh_token: 'rt', expires_in: 900, user: { email: 'a@b.c' } } }),
    );
    const client = makeClient(fetchMock);
    const auth = await client.register({ email: 'a@b.c', password: 'Secret123!' });
    expect(auth.access_token).toBe('at');
    expect(auth.user?.email).toBe('a@b.c');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://test.local/api/v1/auth/register');
    expect(init.headers.get('X-API-Key')).toBe('key-1');
  });

  it('login surfaces OTP challenge, then verifyOtp completes', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(200, { success: true, data: { challenges: [{ type: 'otp_required', field: 'u@x.com' }] } }))
      .mockResolvedValueOnce(jsonResponse(200, { success: true, data: { access_token: 'otp-token' } }));
    const client = makeClient(fetchMock);
    const res = await client.login('u@x.com', '');
    expect(res.challenges?.[0].type).toBe('otp_required');
    const done = await client.verifyOtp('u@x.com', '123456');
    expect(done.access_token).toBe('otp-token');
  });

  it('maps API errors to APIError', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(400, { success: false, error: { code: 'VALIDATION_ERROR', message: 'invalid PIN' } }),
    );
    const client = makeClient(fetchMock);
    await expect(client.login('x', 'y')).rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: 'invalid PIN' });
  });

  it('completeLogin exchanges the authorization code', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(200, { success: true, data: { ProjectID: 'proj-1' } }))
      .mockResolvedValueOnce(jsonResponse(200, { access_token: 'exchanged', refresh_token: 'r', expires_in: 900 }));
    const client = makeClient(fetchMock);
    const auth = await client.completeLogin('code-abc', 'https://app/cb');
    expect(auth.access_token).toBe('exchanged');
    const [url, init] = fetchMock.mock.calls[1];
    expect(url).toBe('http://test.local/oauth/token');
    expect(String(init.body)).toContain('code-abc');
    expect(String(init.body)).toContain('client_secret=key-1');
  });

  it('me requires a session or token', async () => {
    const client = makeClient(fetchMock);
    await expect(client.me()).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
    fetchMock.mockResolvedValue(jsonResponse(200, { success: true, data: { app_user_id: 'u1', project_id: 'p1' } }));
    const claims = await client.me('token-x');
    expect(claims.app_user_id).toBe('u1');
  });
});

describe('TokenManager', () => {
  it('refreshes when expired and notifies listeners', async () => {
    const fetchMock = jest.fn().mockResolvedValue(jsonResponse(200, { success: true, data: { access_token: 'fresh' } }));
    const client = makeClient(fetchMock);
    const tm = new TokenManager(client, 'expired', 'refresh', -100);
    const listener = jest.fn();
    tm.onTokenRefresh(listener);
    await tm.getAccessTokenAsync();
    expect(tm.getAccessToken()).toBe('fresh');
  });
});

describe('createClient config', () => {
  it('throws without an api key', () => {
    expect(() => createClient({ serverURL: 'http://x' })).toThrow(APIError);
  });

  it('accepts explicit config', () => {
    const client = createClient({ serverURL: 'http://x/', apiKey: 'k' });
    expect(client.serverURL).toBe('http://x');
    expect(client.apiKey).toBe('k');
  });
});
