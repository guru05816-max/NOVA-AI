const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  'http://localhost:8000/api';

function getAuthHeader() {
  const creds = sessionStorage.getItem('nova_auth');
  if (!creds) return {};
  return { Authorization: `Basic ${btoa(creds)}` };
}

export function isLoggedIn() {
  return Boolean(sessionStorage.getItem('nova_auth'));
}

export function login(username, password) {
  sessionStorage.setItem('nova_auth', `${username}:${password}`);
}

export function logout() {
  sessionStorage.removeItem('nova_auth');
}

async function request(path, options = {}) {
  const isForm = options.body instanceof FormData;
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(isForm ? {} : { 'Content-Type': 'application/json' }),
      ...getAuthHeader(),
      ...(options.headers || {}),
    },
  });
  if (res.status === 401 || res.status === 403) {
    logout();
    window.location.href = '/login';
    throw new Error('Not authenticated');
  }
  if (res.status === 204) return null;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || body.detail || `Request failed (${res.status})`);
  }
  return body;
}

export const api = {
  health: () => request('/health/', { headers: {} }),
  provider: () => request('/ai/provider/', { headers: {} }),

  // Auth & account
  register: (data) =>
    request('/accounts/register/', { method: 'POST', body: JSON.stringify(data) }),
  verifyLogin: () => request('/accounts/profiles/me/'),
  profile: () => request('/accounts/profiles/me/'),
  updateProfile: (data) =>
    request('/accounts/profiles/me/', { method: 'PATCH', body: JSON.stringify(data) }),

  // Conversations
  conversations: (search) =>
    request(`/conversations/${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  conversation: (id) => request(`/conversations/${id}/`),
  createConversation: (title) =>
    request('/conversations/', { method: 'POST', body: JSON.stringify({ title }) }),
  updateConversation: (id, data) =>
    request(`/conversations/${id}/`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteConversation: (id) =>
    request(`/conversations/${id}/`, { method: 'DELETE' }),
  // Clearing = delete the thread and recreate it with the same title
  clearConversation: async (id) => {
    const conv = await request(`/conversations/${id}/`);
    await request(`/conversations/${id}/`, { method: 'DELETE' });
    return request('/conversations/', {
      method: 'POST',
      body: JSON.stringify({ title: conv.title }),
    });
  },
  addMessage: (id, role, content) =>
    request(`/conversations/${id}/messages/`, {
      method: 'POST',
      body: JSON.stringify({ role, content }),
    }),

  // AI
  chat: (prompt, conversationId) =>
    request('/ai/chat/', {
      method: 'POST',
      body: JSON.stringify({ prompt, conversation_id: conversationId }),
    }),

  // Streams tokens via onToken(chunk). Requires an existing conversation_id.
  // Throws an Error with the server's message on non-OK responses.
  streamChat: async (conversationId, prompt, onToken) => {
    const res = await fetch(`${API_BASE}/ai/chat/stream/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(),
      },
      body: JSON.stringify({ prompt, conversation_id: conversationId }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || `Stream failed (${res.status})`);
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let full = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      full += chunk;
      onToken(chunk);
    }
    return full;
  },

  regenerate: (conversationId) =>
    request('/ai/regenerate/', {
      method: 'POST',
      body: JSON.stringify({ conversation_id: conversationId }),
    }),

  write: (mode, fields) =>
    request('/ai/write/', {
      method: 'POST',
      body: JSON.stringify({ mode, fields }),
    }),

  // Documents
  documents: () => request('/documents/'),
  uploadDocument: (file, title) => {
    const form = new FormData();
    form.append('file', file);
    form.append('title', title || file.name);
    return request('/documents/', { method: 'POST', body: form });
  },
  deleteDocument: (id) => request(`/documents/${id}/`, { method: 'DELETE' }),
  summarizeDocument: (id) =>
    request(`/documents/${id}/summarize/`, { method: 'POST' }),
  analyzeDocument: (id) =>
    request(`/documents/${id}/analyze/`, { method: 'POST' }),

  // Favorites
  favorites: () => request('/accounts/favorites/'),
  addFavorite: (data) =>
    request('/accounts/favorites/', { method: 'POST', body: JSON.stringify(data) }),
  deleteFavorite: (id) =>
    request(`/accounts/favorites/${id}/`, { method: 'DELETE' }),

  // Dashboard
  stats: () => request('/dashboard/stats/'),
};
