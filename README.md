# SimpleAuth JS

TypeScript/JavaScript client library for MedaAuth authentication service.

## Installation

```bash
npm install @medatechnology/simpleauth
```

## Quick Start

```typescript
import { createClient, TokenManager } from '@medatechnology/simpleauth';

// Create client
const client = createClient(
  'https://auth.example.com',
  'your-api-key',
  'your-api-secret' // optional
);

// Register a new user
const auth = await client.register({
  email: 'user@example.com',
  password: 'securepassword123',
  username: 'johndoe',
});

console.log('User registered:', auth.user.id);
console.log('Access token:', auth.access_token);

// Login
const loginResult = await client.login('user@example.com', 'securepassword123');
console.log('Logged in:', loginResult.user.email);

// Validate token
const validation = await client.validateToken(loginResult.access_token);
console.log('Token valid:', validation.valid);

// Refresh token
const newToken = await client.refreshToken(loginResult.refresh_token);
console.log('New access token:', newToken);

// Logout
await client.logout(loginResult.access_token);
console.log('Logged out');
```

## Token Manager

For automatic token refresh:

```typescript
import { createClient, TokenManager } from '@medatechnology/simpleauth';

const client = createClient('https://auth.example.com', 'your-api-key');

// Login first
const auth = await client.login('user@example.com', 'password');

// Create token manager
const tokenManager = new TokenManager(
  client,
  auth.access_token,
  auth.refresh_token,
  auth.expires_in
);

// Get a valid token (auto-refreshes if expired)
const token = await tokenManager.getAccessToken();

// Listen for token refresh
tokenManager.onTokenRefresh((newToken) => {
  console.log('Token refreshed:', newToken);
});
```

## Error Handling

```typescript
import { createClient, APIError } from '@medatechnology/simpleauth';

try {
  await client.login('wrong@example.com', 'wrongpassword');
} catch (error) {
  if (error.code === 'UNAUTHORIZED') {
    console.log('Invalid credentials');
  } else {
    console.log('Error:', error.message);
  }
}
```

## API Reference

### `SimpleAuthClient`

| Method | Description |
|--------|-------------|
| `register(req)` | Register a new user |
| `login(email, password)` | Login with credentials |
| `logout(accessToken)` | Invalidate session |
| `refreshToken(refreshToken)` | Get new access token |
| `validateToken(accessToken)` | Validate a token |

### `TokenManager`

| Method | Description |
|--------|-------------|
| `getAccessToken()` | Get valid token (auto-refresh) |
| `isExpired(bufferSeconds?)` | Check if token is expired |
| `setTokens(access, refresh, expiresIn)` | Update tokens |
| `onTokenRefresh(callback)` | Set refresh callback |

## Renaming This Library

If you need to rename this library in the future:

1. **Rename the directory** to your new name
2. **Update `package.json`**: Change `"name": "@medatechnology/simpleauth"` to your new package name
3. **Update repository URL** in `package.json`
4. **Create new GitHub repo** with the new name and push

The npm package name is what users will `npm install`, so choose something memorable!

## License

MIT
