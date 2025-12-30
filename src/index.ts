/**
 * SureAuth - TypeScript/JavaScript client for SureAuth
 * 
 * A lightweight, type-safe client library for integrating with SureAuth
 * authentication service.
 */

export interface Config {
  /** Base URL of the SureAuth server */
  baseURL: string;
  /** API key for authentication */
  apiKey: string;
  /** API secret (optional) */
  apiSecret?: string;
  /** Request timeout in milliseconds (default: 30000) */
  timeout?: number;
}

export interface RegisterRequest {
  email: string;
  password: string;
  username?: string;
  phone?: string;
  custom?: Record<string, unknown>;
}

export interface User {
  id: string;
  email: string;
  username?: string;
  phone?: string;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
  custom?: Record<string, unknown>;
}

export interface AuthResult {
  user: User;
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface ValidationResult {
  valid: boolean;
  user_id: string;
  email: string;
  expires_at: string;
}

export interface APIError extends Error {
  code: string;
  message: string;
  requestId?: string;
  statusCode: number;
}

interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
  meta?: {
    request_id: string;
    timestamp: number;
  };
}

/**
 * Creates an API error from a response
 */
function createAPIError(
  code: string,
  message: string,
  statusCode: number,
  requestId?: string
): APIError {
  const error = new Error(message) as APIError;
  error.code = code;
  error.statusCode = statusCode;
  error.requestId = requestId;
  error.name = 'APIError';
  return error;
}

/**
 * SureAuth client for SureAuth authentication
 */
export class SureAuthClient {
  private baseURL: string;
  private apiKey: string;
  private apiSecret?: string;
  private timeout: number;

  constructor(config: Config) {
    this.baseURL = config.baseURL.replace(/\/$/, ''); // Remove trailing slash
    this.apiKey = config.apiKey;
    this.apiSecret = config.apiSecret;
    this.timeout = config.timeout ?? 30000;
  }

  /**
   * Makes an HTTP request to the API
   */
  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    token?: string
  ): Promise<T> {
    const url = `${this.baseURL}${path}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-API-Key': this.apiKey,
    };

    if (this.apiSecret) {
      headers['X-API-Secret'] = this.apiSecret;
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = (await response.json()) as APIResponse<T>;

      if (!response.ok || !data.success) {
        throw createAPIError(
          data.error?.code ?? 'UNKNOWN_ERROR',
          data.error?.message ?? 'An unknown error occurred',
          response.status,
          data.meta?.request_id
        );
      }

      return data.data as T;
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error instanceof Error && error.name === 'AbortError') {
        throw createAPIError('TIMEOUT', 'Request timed out', 0);
      }
      
      throw error;
    }
  }

  /**
   * Register a new user
   */
  async register(req: RegisterRequest): Promise<AuthResult> {
    return this.request<AuthResult>('POST', '/api/v1/auth/register', req);
  }

  /**
   * Login with email and password
   */
  async login(email: string, password: string): Promise<AuthResult> {
    return this.request<AuthResult>('POST', '/api/v1/auth/login', {
      email,
      password,
    });
  }

  /**
   * Logout (invalidate current session)
   */
  async logout(accessToken: string): Promise<void> {
    await this.request<{ message: string }>(
      'POST',
      '/api/v1/auth/logout',
      undefined,
      accessToken
    );
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshToken(refreshToken: string): Promise<string> {
    const result = await this.request<{ access_token: string }>(
      'POST',
      '/api/v1/auth/refresh',
      { refresh_token: refreshToken }
    );
    return result.access_token;
  }

  /**
   * Validate an access token
   */
  async validateToken(accessToken: string): Promise<ValidationResult> {
    return this.request<ValidationResult>('POST', '/api/v1/auth/validate', {
      token: accessToken,
    });
  }
}

/**
 * Token manager for automatic token refresh
 */
export class TokenManager {
  private client: SureAuthClient;
  private accessToken: string;
  private refreshToken: string;
  private expiresAt: Date;
  private onRefresh?: (newToken: string) => void;

  constructor(
    client: SureAuthClient,
    accessToken: string,
    refreshToken: string,
    expiresIn: number
  ) {
    this.client = client;
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    this.expiresAt = new Date(Date.now() + expiresIn * 1000);
  }

  /**
   * Set callback for when token is refreshed
   */
  onTokenRefresh(callback: (newToken: string) => void): void {
    this.onRefresh = callback;
  }

  /**
   * Set new tokens (e.g., after login)
   */
  setTokens(accessToken: string, refreshToken: string, expiresIn: number): void {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    this.expiresAt = new Date(Date.now() + expiresIn * 1000);
  }

  /**
   * Check if token is expired or about to expire
   */
  isExpired(bufferSeconds: number = 30): boolean {
    return new Date(Date.now() + bufferSeconds * 1000) >= this.expiresAt;
  }

  /**
   * Get a valid access token, refreshing if necessary
   */
  async getAccessToken(): Promise<string> {
    if (!this.isExpired()) {
      return this.accessToken;
    }

    // Refresh the token
    const newToken = await this.client.refreshToken(this.refreshToken);
    this.accessToken = newToken;
    // Assume same expiry duration (15 minutes default)
    this.expiresAt = new Date(Date.now() + 900 * 1000);

    if (this.onRefresh) {
      this.onRefresh(newToken);
    }

    return this.accessToken;
  }
}

/**
 * Create a new SureAuth client with default settings
 */
export function createClient(
  baseURL: string,
  apiKey: string,
  apiSecret?: string
): SureAuthClient {
  return new SureAuthClient({
    baseURL,
    apiKey,
    apiSecret,
  });
}

// Default export
export default SureAuthClient;
