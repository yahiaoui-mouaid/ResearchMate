import { apiUrl } from '../config/api';

const TOKENS_KEY = 'researchmate_auth_tokens';

export function getStoredTokens() {
  try {
    const raw = window.localStorage.getItem(TOKENS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.access === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

export function setStoredTokens(tokens) {
  try {
    window.localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredTokens() {
  try {
    window.localStorage.removeItem(TOKENS_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function formatRoleLabel(role) {
  if (role === 'admin') return 'Admin';
  if (role === 'manager') return 'Manager';
  if (role === 'normal') return 'Normal User';
  return '';
}

export function computeInitials(firstName, lastName, email) {
  const full = [firstName, lastName].filter(Boolean).join(' ').trim();
  const parts = full.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (email || '').slice(0, 2).toUpperCase();
}

export function mapApiUserToProfile(apiUser, existingPrefs = {}) {
  const firstName = apiUser.first_name || '';
  const lastName = apiUser.last_name || '';
  const displayName =
    [firstName, lastName].filter(Boolean).join(' ').trim() ||
    (apiUser.email ? apiUser.email.split('@')[0] : '');

  return {
    id: apiUser.id,
    first_name: firstName,
    last_name: lastName,
    name: displayName,
    initials: computeInitials(firstName, lastName, apiUser.email),
    institution: formatRoleLabel(apiUser.role),
    email: apiUser.email || '',
    role: apiUser.role || null,
    is_active: Boolean(apiUser.is_active),
    date_joined: apiUser.date_joined || null,
    isAuthenticated: true,
    defaultCitationStyle: existingPrefs.defaultCitationStyle || 'APA 7',
    defaultExportFormat: existingPrefs.defaultExportFormat || 'PDF (Scholarly)',
    autoSaveDrafts:
      typeof existingPrefs.autoSaveDrafts === 'boolean' ? existingPrefs.autoSaveDrafts : true,
  };
}

export function extractApiError(data, fallback) {
  if (!data) return fallback;
  if (typeof data === 'string') return data;
  if (typeof data.detail === 'string') return data.detail;
  if (Array.isArray(data.non_field_errors) && data.non_field_errors.length > 0) {
    return String(data.non_field_errors[0]);
  }
  if (typeof data === 'object') {
    const firstKey = Object.keys(data)[0];
    if (firstKey) {
      const val = data[firstKey];
      if (Array.isArray(val) && val.length > 0) return `${firstKey}: ${val[0]}`;
      if (typeof val === 'string') return `${firstKey}: ${val}`;
    }
  }
  return fallback;
}

async function parseJsonSafe(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function refreshAccessToken() {
  const tokens = getStoredTokens();
  if (!tokens?.refresh) {
    clearStoredTokens();
    return null;
  }

  const res = await fetch(apiUrl('/api/auth/jwt/refresh/'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: tokens.refresh }),
  });

  if (!res.ok) {
    clearStoredTokens();
    return null;
  }

  const data = await parseJsonSafe(res);
  if (!data?.access) {
    clearStoredTokens();
    return null;
  }

  const nextTokens = {
    access: data.access,
    refresh: data.refresh || tokens.refresh,
  };
  setStoredTokens(nextTokens);
  return nextTokens.access;
}

export async function authFetch(url, options = {}) {
  const tokens = getStoredTokens();
  const headers = {
    ...(options.headers || {}),
  };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (tokens?.access) {
    headers.Authorization = `Bearer ${tokens.access}`;
  }

  const targetUrl = apiUrl(url);
  let res = await fetch(targetUrl, { ...options, headers });

  if (res.status === 401 && tokens?.refresh) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      res = await fetch(targetUrl, {
        ...options,
        headers: { ...headers, Authorization: `Bearer ${newAccess}` },
      });
    }
  }

  return res;
}

// --- Djoser authentication endpoints ---

export async function loginWithDjoser({ email, password }) {
  const res = await fetch(apiUrl('/api/auth/jwt/create/'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim(), password }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.access) {
    throw new Error(extractApiError(data, 'Invalid email or password.'));
  }
  setStoredTokens(data);
  return data;
}

export async function signupWithDjoser({ email, password, first_name = '', last_name = '' }) {
  const res = await fetch(apiUrl('/api/auth/users/'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: email.trim(),
      password,
      first_name: first_name.trim(),
      last_name: last_name.trim(),
    }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractApiError(data, 'Could not create account.'));
  }
  return data;
}

export async function getCurrentUser() {
  const res = await authFetch('/api/auth/users/me/', { method: 'GET' });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    if (res.status === 401) clearStoredTokens();
    throw new Error(extractApiError(data, 'Could not load user profile.'));
  }
  return data;
}

export async function updateCurrentUser({ first_name, last_name, email }) {
  const res = await authFetch('/api/auth/users/me/', {
    method: 'PATCH',
    body: JSON.stringify({
      first_name: (first_name ?? '').trim(),
      last_name: (last_name ?? '').trim(),
      email: (email ?? '').trim(),
    }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractApiError(data, 'Could not update profile.'));
  }
  return data;
}

export async function changePassword({ current_password, new_password }) {
  const res = await authFetch('/api/auth/users/set_password/', {
    method: 'POST',
    body: JSON.stringify({ current_password, new_password }),
  });
  if (!res.ok) {
    const data = await parseJsonSafe(res);
    throw new Error(extractApiError(data, 'Could not update password.'));
  }
  return true;
}

export async function deleteCurrentUser({ current_password }) {
  const res = await authFetch('/api/auth/users/me/', {
    method: 'DELETE',
    body: JSON.stringify({ current_password }),
  });
  if (!res.ok) {
    const data = await parseJsonSafe(res);
    throw new Error(extractApiError(data, 'Could not delete account.'));
  }
  clearStoredTokens();
  return true;
}

// --- Django users app role-management endpoints ---

export async function listManagedUsers(role = '') {
  const query = role ? `?role=${encodeURIComponent(role)}` : '';
  const res = await authFetch(`/api/users/${query}`, { method: 'GET' });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractApiError(data, 'Could not load users.'));
  }
  return Array.isArray(data) ? data : [];
}

export async function createManagerAccount({ email, first_name = '', last_name = '', password }) {
  const res = await authFetch('/api/users/managers/', {
    method: 'POST',
    body: JSON.stringify({
      email: email.trim(),
      first_name: first_name.trim(),
      last_name: last_name.trim(),
      password,
    }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractApiError(data, 'Could not create manager account.'));
  }
  return data;
}

export async function updateManagedUserRole(userId, role) {
  const res = await authFetch(`/api/users/${userId}/role/`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractApiError(data, 'Could not update user role.'));
  }
  return data;
}
