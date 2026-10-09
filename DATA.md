# DATA — sureauth-js

## Exported interface

| Function / Method | Signature | Purpose |
|---|---|---|
| `createClient` | `createClient(config?: Partial<SureAuthClientConfig>): SureAuthClient` | Initialize SDK client |
| `SureAuthClient.auth` | `auth(identifier: string, credential?: string): Promise<AuthResult>` | Authenticate end user |
| `SureAuthClient.register` | `register(req: AuthRequest): Promise<AuthResult>` | Register end user |
| `SureAuthClient.login` | `login(identifier: string, credential?: string): Promise<AuthResult>` | Authenticate end user |
| `SureAuthClient.sendOtp` | `sendOtp(req: SendOTPRequest): Promise<SendOTPResponse>` | Trigger OTP delivery |
| `SureAuthClient.verifyOtp` | `verifyOtp(identifier: string, code: string): Promise<AuthResult>` | Verify OTP code |
| `SureAuthClient.completePhone` | `completePhone(req: CompletePhoneRequest): Promise<AuthResult>` | Complete `phone_required` challenge |
| `SureAuthClient.settings` | `settings(): Promise<ProjectSettings>` | Get project login settings |
| `SureAuthClient.loginUrl` | `loginUrl(redirectUri: string): Promise<string>` | Get hosted OIDC login URL |
| `SureAuthClient.completeLogin` | `completeLogin(code: string, redirectUri: string): Promise<AuthResult>` | Exchange code for tokens |
| `SureAuthClient.loginWithPopup` | `loginWithPopup(options?: PopupOptions): Promise<AuthResult>` | Browser popup OIDC login |
| `SureAuthClient.me` | `me(): Promise<Claims>` | Retrieve current claims from `/api/v1/auth/me` |
| `SureAuthClient.validateToken` | `validateToken(token: string): Promise<Claims>` | Validate token against engine |
| `SureAuthClient.refreshToken` | `refreshToken(token?: string): Promise<string>` | Refresh access token |
| `SureAuthClient.logout` | `logout(): Promise<void>` | Invalidate session |
| `SureAuthClient.forgot` | `forgot(req: ForgotRequest): Promise<ForgotResponse>` | Request password reset |
| `SureAuthClient.reset` | `reset(req: ResetRequest): Promise<void>` | Complete password reset |
| `SureAuthClient.changePassword` | `changePassword(req: ChangePasswordRequest): Promise<void>` | Change current user password |
| `SureAuthClient.changeIdentifier`| `changeIdentifier(req: ChangeIdentifierRequest): Promise<void>` | Update email or phone |
| `SureAuthClient.unlinkGoogle` | `unlinkGoogle(req: UnlinkGoogleRequest): Promise<void>` | Unlink Google OAuth account |
| `SureAuthClient.linkGoogle` | `linkGoogle(redirectUri: string): Promise<string>` | Get Google linking URL |
| `SureAuthClient.completeMembership` | `completeMembership(req: CompleteMembershipRequest): Promise<AuthResult>` | Complete `fields_required` challenge |
| `SureAuthClient.confirmLink` | `confirmLink(req: ConfirmLinkRequest): Promise<AuthResult>` | Confirm account linking |
