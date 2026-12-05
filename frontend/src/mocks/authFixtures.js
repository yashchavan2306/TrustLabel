const STORAGE_KEY = 'fip_mock_auth_session'

export const MOCK_DEMO_ACCOUNT = {
  email: 'alex@example.com',
  password: 'Password123!',
  displayName: 'Alex Smith',
  authUserId: 'supabase-auth-user-id-string',
}

const registeredMockAccounts = new Map([
  [
    MOCK_DEMO_ACCOUNT.email,
    {
      email: MOCK_DEMO_ACCOUNT.email,
      password: MOCK_DEMO_ACCOUNT.password,
      displayName: MOCK_DEMO_ACCOUNT.displayName,
      authUserId: MOCK_DEMO_ACCOUNT.authUserId,
    },
  ],
])

function buildMockSession(account) {
  return {
    access_token: `mock-session-${account.authUserId}`,
    token_type: 'bearer',
    user: {
      id: account.authUserId,
      email: account.email,
      user_metadata: {
        display_name: account.displayName || '',
      },
    },
  }
}

function readStoredSession() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeStoredSession(session) {
  try {
    if (session) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    } else {
      window.localStorage.removeItem(STORAGE_KEY)
    }
  } catch {
    // Ignore storage unavailability in restricted contexts.
  }
}

export async function mockGetSession() {
  return readStoredSession()
}

export async function mockSignIn({ email, password }) {
  const normalizedEmail = String(email || '').trim().toLowerCase()
  const account = registeredMockAccounts.get(normalizedEmail)
  if (!account || account.password !== password) {
    throw new Error('Invalid email or password.')
  }
  const session = buildMockSession(account)
  writeStoredSession(session)
  return session
}

export async function mockSignUp({ email, password, displayName = '' }) {
  const normalizedEmail = String(email || '').trim().toLowerCase()
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new Error('Please enter a valid email address.')
  }
  if (!password || password.length < 8) {
    throw new Error('Password must be at least 8 characters long.')
  }
  if (registeredMockAccounts.has(normalizedEmail)) {
    throw new Error('An account with this email already exists.')
  }

  const account = {
    email: normalizedEmail,
    password,
    displayName: displayName.trim() || normalizedEmail.split('@')[0],
    authUserId: `mock-user-${Date.now()}`,
  }
  registeredMockAccounts.set(normalizedEmail, account)
  const session = buildMockSession(account)
  writeStoredSession(session)
  return { session, requiresEmailConfirmation: false }
}

export async function mockSignOut() {
  writeStoredSession(null)
}

export async function mockResetPassword({ email }) {
  const normalizedEmail = String(email || '').trim().toLowerCase()
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new Error('Please enter a valid email address.')
  }
  return { ok: true }
}

export function resetMockAuthForTests() {
  writeStoredSession(null)
}
