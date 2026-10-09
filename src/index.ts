/**
 * @sureauth/js — official TypeScript client for the sureAuth hosted auth
 * service. One-line integration: createClient() reads the configuration
 * (SUREAUTH_SERVER_URL + SUREAUTH_API_KEY), then call auth()/register().
 * Supports server-driven OTP challenges and the hosted popup login flow.
 */

export type Challenge = {
  type: 'phone_required' | 'otp_required' | 'mfa_required' | 'email_verify_required' | 'fields_required' | 'link_consent_required' | 'identity_overlap_prompt' | string;
  field?: string;
  hint?: string;
  fields?: string[];
  existing_apps?: string[];
};

export type User = {
  id: string;
  username?: string;
  email?: string;
  phone?: string;
  is_active?: boolean;
  is_verified?: boolean;
  metadata?: string | Record<string, unknown>;
};

export type AuthResult = {
  user?: User;
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  token_type?: string;
  challenges?: Challenge[];
};

export type AuthRequest = {
  identifier?: string;
  credential?: string;
  email?: string;
  phone?: string;
  username?: string;
  password?: string;
  pin?: string;
  otp_code?: string;
  metadata?: string | Record<string, unknown>;
};

export type SendOTPRequest = { identifier: string; channel?: 'email' | 'phone'; purpose?: string };
export type SendOTPResponse = { message_id: string; channel: string; expires_in: number; cost: number; currency: string };
export type VerifyOTPRequest = { identifier: string; code: string };
export type CompletePhoneRequest = { email?: string; phone?: string; otp_code?: string };
export type ConfirmMergeRequest = { identifier: string; otp_code: string; app_user_id?: string };

export type ProjectSettings = {
  project_id: string;
  identifier_type: string;
  credential_type: string;
  pin_length: number;
  otp_channel: string;
  allow_registration: boolean;
  require_email_verify?: boolean;
  require_phone_verify?: boolean;
  allow_google_sso: boolean;
  require_join_consent?: boolean;
  session_ttl_minutes?: number;
  callback_urls?: string[];
};

export type Claims = {
  app_user_id?: string;
  project_id?: string;
  identity_id?: string;
  email?: string;
  username?: string;
  phone?: string;
  type?: string;
  exp?: number;
};

export class APIError extends Error {
  code: string;
  status: number;
  details?: unknown;
  constructor(code: string, message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'APIError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

type Envelope<T> = { success: boolean; data: T; error?: { code: string; message: string } };

export type ClientConfig = {
  serverURL: string;
  apiKey: string;
  fetch?: typeof fetch;
  /** session storage adapter: defaults to localStorage */
  storage?: Storage;
};

const DEFAULT_SERVER_URL = 'https://auth.sureauth.app';
const ENV_SERVER = 'SUREAUTH_SERVER_URL';
const ENV_KEY = 'SUREAUTH_API_KEY';
const SESSION_KEY = 'sureauth.session';

export class SureAuthClient {
  serverURL: string;
  apiKey: string;
  private fetchImpl: typeof fetch;
  private storage?: Storage;
  private settingsCache?: ProjectSettings;

  constructor(cfg: ClientConfig) {
    this.serverURL = cfg.serverURL.replace(/\/$/, '');
    this.apiKey = cfg.apiKey;
    this.fetchImpl = cfg.fetch ?? globalThis.fetch.bind(globalThis);
    this.storage = cfg.storage;
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const headers = new Headers(init?.headers);
    headers.set('X-API-Key', this.apiKey);
    if (init?.body) headers.set('Content-Type', 'application/json');
    const resp = await this.fetchImpl(this.serverURL + path, { ...init, headers });
    const raw = await resp.text();
    let env: Envelope<T>;
    try {
      env = JSON.parse(raw) as Envelope<T>;
    } catch {
      throw new APIError('PARSE_ERROR', 'invalid server response', resp.status, raw);
    }
    if (!resp.ok || env.error || !env.success) {
      throw new APIError(env.error?.code ?? 'ERROR', env.error?.message ?? raw, resp.status, raw);
    }
    return env.data;
  }

  private saveSession(auth: AuthResult) {
    if (this.storage && auth.access_token) {
      this.storage.setItem(SESSION_KEY, JSON.stringify(auth));
    }
  }

  /** Restores the last session from storage (auto-refresh handled by TokenManager). */
  restoreSession(): AuthResult | null {
    if (!this.storage) return null;
    const raw = this.storage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthResult;
    } catch {
      return null;
    }
  }

  clearSession() {
    this.storage?.removeItem(SESSION_KEY);
  }

  /** One-line sign-in with the project's configured login method. */
  async auth(identifier: string, credential: string): Promise<AuthResult> {
    return this.login(identifier, credential);
  }

  async register(req: AuthRequest): Promise<AuthResult> {
    const auth = await this.request<AuthResult>('/api/v1/auth/register', { method: 'POST', body: JSON.stringify(req) });
    this.saveSession(auth);
    return auth;
  }

  async login(identifier: string, credential: string): Promise<AuthResult> {
    const auth = await this.request<AuthResult>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, credential }),
    });
    this.saveSession(auth);
    return auth;
  }

  async sendOtp(req: SendOTPRequest): Promise<SendOTPResponse> {
    return this.request<SendOTPResponse>('/api/v1/auth/otp/send', { method: 'POST', body: JSON.stringify(req) });
  }

  async verifyOtp(identifier: string, code: string): Promise<AuthResult> {
    const auth = await this.request<AuthResult>('/api/v1/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({ identifier, code } satisfies VerifyOTPRequest),
    });
    this.saveSession(auth);
    return auth;
  }

  async completePhone(req: CompletePhoneRequest): Promise<AuthResult> {
    const auth = await this.request<AuthResult>('/api/v1/auth/complete-phone', { method: 'POST', body: JSON.stringify(req) });
    this.saveSession(auth);
    return auth;
  }
  async confirmMerge(req: ConfirmMergeRequest): Promise<AuthResult> {
    const auth = await this.request<AuthResult>('/api/v1/auth/confirm-merge', { method: 'POST', body: JSON.stringify(req) });
    this.saveSession(auth);
    return auth;
  }

  async updateMetadata(metadata: string | Record<string, unknown>, accessToken?: string): Promise<void> {
    const metaStr = typeof metadata === 'string' ? metadata : JSON.stringify(metadata);
    const token = accessToken ?? this.restoreSession()?.access_token;
    if (!token) throw new APIError('AUTH_REQUIRED', 'updateMetadata requires an access token', 401);
    await this.request<{ status: string }>('/api/v1/auth/metadata', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ metadata: metaStr }),
    });
  }

  async settings(): Promise<ProjectSettings> {
    if (this.settingsCache) return this.settingsCache;
    const s = await this.request<ProjectSettings>('/api/v1/projects/settings');
    this.settingsCache = s;
    return s;
  }

  /** URL of the hosted login page for redirect/popup flows. */
  async loginURL(redirectURI?: string): Promise<string> {
    const s = await this.settings();
    const params = new URLSearchParams({ client_id: s.project_id });
    if (redirectURI) params.set('redirect_uri', redirectURI);
    return `${this.serverURL}/oauth/authorize?${params.toString()}`;
  }

  /** Exchanges an authorization code (hosted flow callback) for tokens. */
  async completeLogin(code: string, redirectURI: string): Promise<AuthResult> {
    const s = await this.settings();
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectURI,
      client_id: s.project_id,
      client_secret: this.apiKey,
    });
    const resp = await this.fetchImpl(`${this.serverURL}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-API-Key': this.apiKey },
      body: body.toString(),
    });
    const raw = await resp.text();
    if (!resp.ok) {
      const e = JSON.parse(raw) as { error?: string; error_description?: string };
      throw new APIError(e.error ?? 'ERROR', e.error_description ?? raw, resp.status);
    }
    const auth = JSON.parse(raw) as AuthResult;
    this.saveSession(auth);
    return auth;
  }

  /**
   * Hosted popup login. Opens the sureAuth login page in a popup; resolves
   * with an AuthResult when the app's callback page posts the code back.
   * The callback page must call `postPopupCode()` (see below).
   */
  loginWithPopup(opts?: { redirectURI?: string; popupOptions?: string }): Promise<AuthResult> {
    const { promise, resolve, reject } = Promise.withResolvers<AuthResult>();
    void (async () => {
      const url = await this.loginURL(opts?.redirectURI);
      const win = window.open(url, 'sureauth', opts?.popupOptions ?? 'width=480,height=640');
      if (!win) {
        reject(new APIError('POPUP_BLOCKED', 'popup was blocked by the browser', 0));
        return;
      }
      const onMessage = (ev: MessageEvent) => {
        const data = ev.data;
        if (data && typeof data === 'object' && 'type' in data && 'code' in data) {
          const msg = data as { type?: unknown; code?: unknown; redirect_uri?: unknown };
          if (msg.type === 'sureauth.code' && typeof msg.code === 'string') {
            window.removeEventListener('message', onMessage);
            const redirectURI = typeof msg.redirect_uri === 'string' ? msg.redirect_uri : undefined;
            void this.completeLogin(msg.code, redirectURI ?? opts?.redirectURI ?? window.location.href)
              .then(resolve)
              .catch(reject);
          }
        }
      };
      window.addEventListener('message', onMessage);
    })().catch(reject);
    return promise;
  }

  /** Returns the current access token claims. */
  async me(accessToken?: string): Promise<Claims> {
    const token = accessToken ?? this.restoreSession()?.access_token;
    if (!token) throw new APIError('UNAUTHENTICATED', 'no session', 401);
    return this.request<Claims>('/api/v1/auth/me', { headers: { Authorization: `Bearer ${token}` } });
  }

  async validateToken(token: string): Promise<Claims> {
    const out = await this.request<{ valid: boolean; claims: Claims }>('/api/v1/auth/validate', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
    if (!out.valid) throw new APIError('INVALID_TOKEN', 'token invalid', 401);
    return out.claims;
  }

  async refreshToken(refreshToken: string): Promise<string> {
    const out = await this.request<{ access_token: string }>('/api/v1/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    return out.access_token;
  }

  async logout(accessToken?: string): Promise<void> {
    const token = accessToken ?? this.restoreSession()?.access_token;
    if (token) {
      await this.fetchImpl(`${this.serverURL}/api/v1/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'X-API-Key': this.apiKey },
      });
    }
    this.clearSession();
  }

  /** Start a password reset: metered OTP or a one-time email magic link. */
  async forgot(req: ForgotRequest): Promise<ForgotResponse> {
    return this.request<ForgotResponse>('/api/v1/auth/forgot', { method: 'POST', body: JSON.stringify(req) });
  }

  /** Complete a password reset with the OTP code or the magic-link token. */
  async reset(req: ResetRequest): Promise<void> {
    await this.request<unknown>('/api/v1/auth/reset', { method: 'POST', body: JSON.stringify(req) });
  }

  /** Set a new password (current_password required when one exists). */
  async changePassword(accessToken: string, req: ChangePasswordRequest): Promise<void> {
    await this.request<unknown>('/api/v1/auth/change-password', {
      method: 'POST', body: JSON.stringify(req),
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  }

  /** Verify and update the identity's email or phone (propagates to all apps). */
  async changeIdentifier(accessToken: string, req: ChangeIdentifierRequest): Promise<void> {
    await this.request<unknown>('/api/v1/auth/change-identifier', {
      method: 'POST', body: JSON.stringify(req),
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  }

  /** Remove the Google link (a new password is required when none exists). */
  async unlinkGoogle(accessToken: string, req: UnlinkGoogleRequest): Promise<void> {
    await this.request<unknown>('/api/v1/auth/unlink-google', {
      method: 'POST', body: JSON.stringify(req),
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  }

  /** URL for an explicit Google join (popup/redirect). */
  async linkGoogle(accessToken: string, redirectURI?: string): Promise<string> {
    const path = redirectURI ? `/api/v1/auth/link-google?redirect=${encodeURIComponent(redirectURI)}` : '/api/v1/auth/link-google';
    const out = await this.request<{ url: string }>(path, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return out.url;
  }

  /** Finish a fields_required challenge (missing phone/pin/password/username). */
  async completeMembership(req: CompleteMembershipRequest): Promise<AuthResult> {
    const auth = await this.request<AuthResult>('/api/v1/auth/complete-membership', { method: 'POST', body: JSON.stringify(req) });
    this.saveSession(auth);
    return auth;
  }

  /** Consent to linking Google to an existing identity (OTP to the existing email). */
  async confirmLink(req: ConfirmLinkRequest): Promise<AuthResult> {
    const auth = await this.request<AuthResult>('/api/v1/auth/confirm-link', { method: 'POST', body: JSON.stringify(req) });
    this.saveSession(auth);
    return auth;
  }
}

/**
 * Call from the OAuth callback page to hand the authorization code back to
 * the popup opener: `postPopupCode(new URLSearchParams(location.search).get('code'))`.
 */
export function postPopupCode(code: string | null, redirectURI?: string): void {
  if (!code || !window.opener) return;
  window.opener.postMessage({ type: 'sureauth.code', code, redirect_uri: redirectURI }, '*');
}

/** Reads `?code=` from the current URL and posts it to the opener. */
export function handlePopupCallback(): void {
  const params = new URLSearchParams(window.location.search);
  postPopupCode(params.get('code'), window.location.href);
}

/** Token auto-refresh helper. */
export class TokenManager {
  client: SureAuthClient;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  private refreshHandler?: (token: string) => void;

  constructor(client: SureAuthClient, accessToken: string, refreshToken: string, expiresIn = 900) {
    this.client = client;
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    this.expiresIn = expiresIn;
  }

  getAccessToken(): string {
    if (this.isExpired()) {
      void this.refresh().then(() => this.refreshHandler?.(this.accessToken)).catch(() => undefined);
    }
    return this.accessToken;
  }

  async getAccessTokenAsync(): Promise<string> {
    if (this.isExpired()) {
      await this.refresh();
    }
    return this.accessToken;
  }

  isExpired(bufferSeconds = 30): boolean {
    return Date.now() / 1000 >= Date.now() / 1000 + this.expiresIn - bufferSeconds;
  }

  setTokens(access: string, refresh: string, expiresIn: number): void {
    this.accessToken = access;
    this.refreshToken = refresh;
    this.expiresIn = expiresIn;
  }

  onTokenRefresh(cb: (token: string) => void): void {
    this.refreshHandler = cb;
  }

  private async refresh(): Promise<void> {
    const next = await this.client.refreshToken(this.refreshToken);
    this.accessToken = next;
  }
}

/** createClient builds a client from config or environment/global config. */
export function createClient(cfg?: Partial<ClientConfig>): SureAuthClient {
  const g = globalThis as { SUREAUTH_SERVER_URL?: string; SUREAUTH_API_KEY?: string };
  const envServer = typeof process !== 'undefined' && process.env ? process.env.SUREAUTH_SERVER_URL : undefined;
  const envKey = typeof process !== 'undefined' && process.env ? process.env.SUREAUTH_API_KEY : undefined;
  const serverURL = cfg?.serverURL ?? g.SUREAUTH_SERVER_URL ?? envServer ?? DEFAULT_SERVER_URL;
  const apiKey = cfg?.apiKey ?? g.SUREAUTH_API_KEY ?? envKey ?? '';
  if (!apiKey) throw new APIError('CONFIG_ERROR', 'SUREAUTH_API_KEY is required', 0);
  return new SureAuthClient({ serverURL, apiKey, fetch: cfg?.fetch, storage: cfg?.storage });
}

export default createClient;

// ---------------------------------------------------------------------------
// Account management (credentials with sureAuth)
// ---------------------------------------------------------------------------

export type ForgotRequest = { identifier: string; channel?: 'otp' | 'magic_link' };
export type ForgotResponse = { delivered_to: string; channel: string; expires_in: number };
export type ResetRequest = { identifier: string; code?: string; token?: string; new_password: string };
export type ChangePasswordRequest = { current_password?: string; new_password: string };
export type ChangeIdentifierRequest = { new_email?: string; new_phone?: string; otp_code: string };
export type UnlinkGoogleRequest = { new_password?: string };
export type CompleteMembershipRequest = {
  email?: string; phone?: string; username?: string;
  pin?: string; password?: string; otp_code?: string;
};
export type ConfirmLinkRequest = { email: string; otp_code: string };
