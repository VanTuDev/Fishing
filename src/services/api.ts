const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

// Lấy token từ localStorage
function getToken(): string | null {
  return localStorage.getItem('pos_token');
}

// Lưu / xóa token
export function saveAuthData(token: string, user: AuthUser): void {
  localStorage.setItem('pos_token', token);
  localStorage.setItem('pos_user', JSON.stringify(user));
}

export function clearAuthData(): void {
  localStorage.removeItem('pos_token');
  localStorage.removeItem('pos_user');
}

export function getSavedUser(): AuthUser | null {
  const raw = localStorage.getItem('pos_user');
  return raw ? (JSON.parse(raw) as AuthUser) : null;
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'staff';
}

// ─── Core fetch wrapper ───────────────────────────────────────────────────────

async function request<T>(
  method: string,
  path: string,
  body?: unknown
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Lỗi không xác định' }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }

  // 204 No Content
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

const get = <T>(path: string) => request<T>('GET', path);
const post = <T>(path: string, body: unknown) => request<T>('POST', path, body);
const put = <T>(path: string, body: unknown) => request<T>('PUT', path, body);
const del = <T>(path: string) => request<T>('DELETE', path);

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const authApi = {
  login: (email: string, password: string) =>
    post<{ token: string; user: AuthUser }>('/auth/login', { email, password }),

  me: () => get<{ user: AuthUser }>('/auth/me'),

  updateProfile: (name: string) =>
    put<{ user: AuthUser }>('/auth/profile', { name }),

  changePassword: (currentPassword: string, newPassword: string) =>
    put<{ message: string }>('/auth/password', { currentPassword, newPassword }),
};

// ─── Packages ─────────────────────────────────────────────────────────────────

export interface ApiPackage {
  _id: string;
  code: string;
  name: string;
  duration: number;
  price: number;
  status: 'active' | 'inactive';
  description?: string;
}

export const packagesApi = {
  getAll: () => get<ApiPackage[]>('/packages'),
  getById: (id: string) => get<ApiPackage>(`/packages/${id}`),
  create: (data: Omit<ApiPackage, '_id'>) => post<ApiPackage>('/packages', data),
  update: (id: string, data: Partial<ApiPackage>) => put<ApiPackage>(`/packages/${id}`, data),
  delete: (id: string) => del<{ message: string }>(`/packages/${id}`),
};

// ─── Addons ───────────────────────────────────────────────────────────────────

export interface ApiAddon {
  _id: string;
  name: string;
  price: number;
  status: 'active' | 'inactive';
  category: 'bait' | 'drink' | 'other';
  description?: string;
}

export const addonsApi = {
  getAll: (filters?: { category?: string; status?: string }) => {
    const params = new URLSearchParams(filters as Record<string, string>).toString();
    return get<ApiAddon[]>(`/addons${params ? `?${params}` : ''}`);
  },
  getById: (id: string) => get<ApiAddon>(`/addons/${id}`),
  create: (data: Omit<ApiAddon, '_id'>) => post<ApiAddon>('/addons', data),
  update: (id: string, data: Partial<ApiAddon>) => put<ApiAddon>(`/addons/${id}`, data),
  delete: (id: string) => del<{ message: string }>(`/addons/${id}`),
};

// ─── Invoices ─────────────────────────────────────────────────────────────────

export interface ApiAdditionalItem {
  addonId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface ApiInvoice {
  _id: string;
  billId: string;
  customerName: string;
  customerPhone: string;
  packageName?: string;
  packageCode?: string;
  duration?: number;
  quantity?: number;
  additionalItems: ApiAdditionalItem[];
  totalAmount: number;
  status: 'paid' | 'unpaid';
  isFishingActive: boolean;
  startsAt: string;
  endsAt: string;
  createdBy: { _id: string; name: string; username: string; role: string };
  checkedOutAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceListResponse {
  invoices: ApiInvoice[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

export const invoicesApi = {
  getAll: (filters?: { status?: string; date?: string; search?: string; page?: number }) => {
    const params = new URLSearchParams(
      Object.fromEntries(
        Object.entries(filters ?? {}).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)])
      )
    ).toString();
    return get<InvoiceListResponse>(`/invoices${params ? `?${params}` : ''}`);
  },
  getById: (id: string) => get<ApiInvoice>(`/invoices/${id}`),
  create: (data: Partial<ApiInvoice>) => post<ApiInvoice>('/invoices', data),
  checkout: (id: string, endsAt: string) =>
    put<ApiInvoice>(`/invoices/${id}/checkout`, { endsAt }),
  updateAddons: (id: string, additionalItems: ApiAdditionalItem[], totalAmount: number) =>
    put<ApiInvoice>(`/invoices/${id}/addons`, { additionalItems, totalAmount }),
  delete: (id: string) => del<{ message: string }>(`/invoices/${id}`),
};

// ─── Users ────────────────────────────────────────────────────────────────────

export interface ApiUser {
  _id: string;
  username: string;
  name: string;
  role: 'admin' | 'staff';
  isActive: boolean;
  createdAt: string;
}

export const usersApi = {
  getAll: () => get<ApiUser[]>('/users'),
  create: (data: { username: string; password: string; name: string; role: 'admin' | 'staff' }) =>
    post<ApiUser>('/users', data),
  update: (id: string, data: Partial<ApiUser>) => put<ApiUser>(`/users/${id}`, data),
  changePassword: (id: string, newPassword: string) =>
    put<{ message: string }>(`/users/${id}/password`, { newPassword }),
  delete: (id: string) => del<{ message: string }>(`/users/${id}`),
};

// ─── Dashboard ────────────────────────────────────────────────────────────────

export interface DashboardStats {
  today: { revenue: number; invoiceCount: number };
  activeSessionCount: number;
  allTimeRevenue: number;
  unpaidTotal: number;
  weeklyRevenue: { day: string; date: string; value: number }[];
}

export const dashboardApi = {
  getStats: () => get<DashboardStats>('/dashboard/stats'),
  getRecent: () => get<ApiInvoice[]>('/dashboard/recent'),
};

// ─── Revenue Notes ────────────────────────────────────────────────────────────

export interface ApiRevenueNote {
  _id: string;
  date: string;
  label: string;
  amount: number;
  note: string;
  createdBy: { _id: string; name: string; email: string; role: string };
  createdAt: string;
  updatedAt: string;
}

export interface ApiPosByDay {
  date: string;
  total: number;
  count: number;
}

export interface RevenueListResponse {
  dateFrom: string;
  dateTo: string;
  manualNotes: ApiRevenueNote[];
  posByDay: ApiPosByDay[];
}

export const revenueApi = {
  getAll: (filters?: { month?: string; from?: string; to?: string }) => {
    const params = new URLSearchParams(
      Object.fromEntries(Object.entries(filters ?? {}).filter(([, v]) => v !== undefined) as [string, string][])
    ).toString();
    return get<RevenueListResponse>(`/revenue-notes${params ? `?${params}` : ''}`);
  },
  create: (data: { date: string; label: string; amount: number; note?: string }) =>
    post<ApiRevenueNote>('/revenue-notes', data),
  update: (id: string, data: { date?: string; label?: string; amount?: number; note?: string }) =>
    put<ApiRevenueNote>(`/revenue-notes/${id}`, data),
  delete: (id: string) => del<{ message: string }>(`/revenue-notes/${id}`),
};
