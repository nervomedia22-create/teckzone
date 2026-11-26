import type {
  AdminAnalytics,
  AdminCustomerSummary,
  Language,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  PublicAppConfig,
  SupportTicket,
  UserProfile,
} from '../types.ts';

// Strictly held in memory (never localStorage or sessionStorage)
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers || {});
  if (!(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  const res = await fetch(path, { ...init, headers });
  const text = await res.text();
  let data: any = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getPublicConfig: () => apiFetch<PublicAppConfig>('/api/config/public'),

  getProducts: (includeInactive = false) =>
    apiFetch<{ products: Product[] }>(
      `/api/products${includeInactive ? '?includeInactive=true' : ''}`,
    ),

  getAdminAuthStatus: () =>
    apiFetch<{ adminEmail: string; requiresBootstrap: boolean }>('/api/auth/admin-status'),

  bootstrapAdmin: (password: string, fullName?: string) =>
    apiFetch<{ token: string; user: UserProfile }>('/api/auth/admin-bootstrap', {
      method: 'POST',
      body: JSON.stringify({ password, fullName }),
    }),

  register: (payload: {
    email: string;
    password: string;
    fullName: string;
    phone: string;
    governorate: string;
    city?: string;
    address?: string;
    preferredLanguage: Language;
  }) =>
    apiFetch<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (email: string, password: string) =>
    apiFetch<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  getMe: () => apiFetch<{ user: UserProfile }>('/api/auth/me'),

  getSseTicket: () => apiFetch<{ ticket: string }>('/api/auth/sse-ticket', { method: 'POST' }),

  updateProfile: (payload: {
    fullName?: string;
    phone?: string;
    governorate?: string;
    city?: string;
    address?: string;
    preferredLanguage?: Language;
  }) =>
    apiFetch<{ user: UserProfile }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getWishlist: () => apiFetch<{ productIds: string[] }>('/api/wishlist'),

  addToWishlist: (productId: string) =>
    apiFetch<{ productIds: string[] }>(`/api/wishlist/${encodeURIComponent(productId)}`, {
      method: 'POST',
    }),

  removeFromWishlist: (productId: string) =>
    apiFetch<{ productIds: string[] }>(`/api/wishlist/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
    }),

  getMyOrders: () => apiFetch<{ orders: Order[] }>('/api/orders'),

  createOrder: (payload: {
    paymentMethod: PaymentMethod;
    shippingName: string;
    shippingPhone: string;
    shippingGovernorate: string;
    shippingCity: string;
    shippingAddress: string;
    items: { productId: string; quantity: number; selectedVariants: Record<string, string> }[];
  }) =>
    apiFetch<{ order: Order }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMySupportTickets: () => apiFetch<{ tickets: SupportTicket[] }>('/api/support'),

  createSupportTicket: (payload: { subject: string; message: string; orderNumber?: string }) =>
    apiFetch<{ ticket: SupportTicket }>('/api/support', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  replyToMySupportTicket: (ticketId: string, message: string) =>
    apiFetch<{ ticket: SupportTicket }>(`/api/support/${encodeURIComponent(ticketId)}/reply`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),

  // Admin endpoints
  getAdminAnalytics: () => apiFetch<{ analytics: AdminAnalytics }>('/api/admin/analytics'),

  getAdminCustomers: () => apiFetch<{ customers: AdminCustomerSummary[] }>('/api/admin/customers'),

  getAdminOrders: () => apiFetch<{ orders: Order[] }>('/api/admin/orders'),

  updateOrderStatus: (orderId: string, status: OrderStatus, note?: string, location?: string) =>
    apiFetch<{ order: Order }>(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note, location }),
    }),

  uploadProductImage: (file: File) => {
    const form = new FormData();
    form.append('image', file);
    return apiFetch<{ url: string; storageProvider: 'supabase' | 'local' }>(
      '/api/admin/products/upload',
      {
        method: 'POST',
        body: form,
      },
    );
  },

  createProduct: (payload: Partial<Product>) =>
    apiFetch<{ product: Product }>('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateProduct: (productId: string, payload: Partial<Product>) =>
    apiFetch<{ product: Product }>(`/api/admin/products/${encodeURIComponent(productId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteProduct: (productId: string) =>
    apiFetch<{ deleted: boolean }>(`/api/admin/products/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
    }),

  getAdminSupportTickets: () => apiFetch<{ tickets: SupportTicket[] }>('/api/admin/support'),

  replyAsAdmin: (ticketId: string, message: string) =>
    apiFetch<{ ticket: SupportTicket }>(
      `/api/admin/support/${encodeURIComponent(ticketId)}/reply`,
      {
        method: 'POST',
        body: JSON.stringify({ message }),
      },
    ),

  updateTicketStatus: (ticketId: string, status: 'open' | 'replied' | 'resolved') =>
    apiFetch<{ ticket: SupportTicket }>(
      `/api/admin/support/${encodeURIComponent(ticketId)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
    ),
};
