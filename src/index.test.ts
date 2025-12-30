import { SureAuthClient, TokenManager, createClient } from './index';

// Mock fetch globally
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('SureAuthClient', () => {
  let client: SureAuthClient;

  beforeEach(() => {
    client = createClient('http://localhost:8080', 'test-api-key');
    mockFetch.mockClear();
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const mockResponse = {
        success: true,
        data: {
          user: {
            id: 'user123',
            email: 'test@example.com',
            is_active: true,
            is_verified: false,
            created_at: '2024-01-01T00:00:00Z',
          },
          access_token: 'access-token-123',
          refresh_token: 'refresh-token-123',
          token_type: 'Bearer',
          expires_in: 900,
        },
        meta: { request_id: 'req123', timestamp: 12345 },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await client.register({
        email: 'test@example.com',
        password: 'password123',
      });

      expect(result.user.email).toBe('test@example.com');
      expect(result.access_token).toBe('access-token-123');
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:8080/api/v1/auth/register',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'X-API-Key': 'test-api-key',
          }),
        })
      );
    });
  });

  describe('login', () => {
    it('should login successfully', async () => {
      const mockResponse = {
        success: true,
        data: {
          user: { id: 'user123', email: 'test@example.com' },
          access_token: 'access-token-123',
          refresh_token: 'refresh-token-123',
          token_type: 'Bearer',
          expires_in: 900,
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await client.login('test@example.com', 'password');
      expect(result.access_token).toBe('access-token-123');
    });

    it('should throw error on invalid credentials', async () => {
      const mockResponse = {
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' },
        meta: { request_id: 'req123' },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: () => Promise.resolve(mockResponse),
      });

      await expect(
        client.login('wrong@example.com', 'wrongpass')
      ).rejects.toMatchObject({
        code: 'UNAUTHORIZED',
        message: 'Invalid email or password',
      });
    });
  });

  describe('validateToken', () => {
    it('should validate token successfully', async () => {
      const mockResponse = {
        success: true,
        data: {
          valid: true,
          user_id: 'user123',
          email: 'test@example.com',
          expires_at: '2024-01-01T01:00:00Z',
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await client.validateToken('some-access-token');
      expect(result.valid).toBe(true);
      expect(result.user_id).toBe('user123');
    });
  });
});

describe('TokenManager', () => {
  let client: SureAuthClient;
  let tokenManager: TokenManager;

  beforeEach(() => {
    client = createClient('http://localhost:8080', 'test-api-key');
    tokenManager = new TokenManager(
      client,
      'initial-access-token',
      'refresh-token',
      900 // 15 minutes
    );
    mockFetch.mockClear();
  });

  it('should return current token if not expired', async () => {
    const token = await tokenManager.getAccessToken();
    expect(token).toBe('initial-access-token');
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('should report not expired for fresh token', () => {
    expect(tokenManager.isExpired()).toBe(false);
  });

  it('should call onRefresh callback when token is refreshed', async () => {
    // Force token to be expired
    tokenManager.setTokens('old-token', 'refresh-token', -1);

    const mockResponse = {
      success: true,
      data: { access_token: 'new-access-token' },
    };

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(mockResponse),
    });

    const refreshCallback = jest.fn();
    tokenManager.onTokenRefresh(refreshCallback);

    const token = await tokenManager.getAccessToken();
    
    expect(token).toBe('new-access-token');
    expect(refreshCallback).toHaveBeenCalledWith('new-access-token');
  });
});
