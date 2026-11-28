/**
 * API Client for UMKM Creative Studio Full-Stack Platform
 */

const API_BASE = '/api';

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'USER' | 'ADMIN';
  business_name?: string;
}

export interface BusinessProfile {
  id: string;
  user_id: string;
  business_name: string;
  business_category: string;
  description: string;
  product_category: string;
  target_audience: string;
  logo_url: string | null;
  location: string;
  instagram: string;
  whatsapp: string;
  tone: string;
}

export interface BrandSettings {
  id: string;
  business_id: string;
  brand_name: string;
  slogan: string;
  primary_color: string;
  secondary_colors: string;
  font_family: string;
  logo_url: string | null;
  tone_voice: string;
}

export interface Product {
  id: string;
  user_id: string;
  name: string;
  description: string;
  price: number;
  formatted_price: string;
  category: string;
  status: 'ACTIVE' | 'DRAFT' | 'OUT_OF_STOCK';
  image_url: string;
  is_featured: number;
  created_at: string;
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  type: string;
  thumbnail_url: string;
  data?: any;
  status: string;
  created_at: string;
}

export interface CreditWallet {
  id: string;
  user_id: string;
  balance: number;
  monthly_quota: number;
  quota_reset_date: string;
}

export interface CreditTransaction {
  id: string;
  amount: number;
  type: string;
  description: string;
  balance_after: number;
  created_at: string;
}

export interface PublicCatalogData {
  catalog: {
    id: string;
    slug: string;
    title: string;
    description: string;
    cover_image: string;
    theme_color: string;
    whatsapp_number: string;
    is_published: number;
    view_count: number;
  };
  business: {
    business_name: string;
    business_category: string;
    description: string;
    location: string;
    logo_url: string | null;
    instagram: string;
    whatsapp: string;
  };
  brand: {
    primary_color: string;
    secondary_colors: string;
    slogan: string;
  };
  products: Product[];
}

function getToken(): string | null {
  return localStorage.getItem('umkm_auth_token');
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem('umkm_auth_token', token);
  } else {
    localStorage.removeItem('umkm_auth_token');
  }
}

async function request<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  const token = getToken();

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `HTTP ${res.status}: Gagal memproses permintaan.`);
  }

  return data as T;
}

export const api = {
  // Authentication
  auth: {
    async register(payload: {
      email: string;
      password: string;
      full_name: string;
      business_name?: string;
      business_category?: string;
      phone?: string;
    }) {
      const data = await request('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (data.token) setToken(data.token);
      return data;
    },

    async login(payload: { email: string; password: string }) {
      const data = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (data.token) setToken(data.token);
      return data;
    },

    async getMe() {
      return request<{
        success: boolean;
        user: User;
        business: BusinessProfile;
        brand: BrandSettings;
        credits: number;
        monthly_quota: number;
        catalog: { slug: string; is_published: number };
      }>('/auth/me');
    },

    async logout() {
      try {
        await request('/auth/logout', { method: 'POST' });
      } catch { }
      setToken(null);
    },

    async forgotPassword(email: string) {
      return request<{ success: boolean; message: string; developmentResetToken?: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
    },

    async resetPassword(reset_token: string, new_password: string, new_password_confirmation?: string) {
      return request<{ success: boolean; message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ reset_token, new_password, new_password_confirmation }),
      });
    },

    async changePassword(old_password: string, new_password: string) {
      return request('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ old_password, new_password }),
      });
    },
  },

  // User Management
  users: {
    async getMe() {
      return request<{ success: boolean; user: User }>('/users/me');
    },

    async updateMe(payload: { full_name?: string; phone?: string }) {
      return request<{ success: boolean; message: string; user: User }>('/users/me', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    },

    async updatePassword(payload: { old_password: string; new_password: string; new_password_confirmation?: string }) {
      return request<{ success: boolean; message: string }>('/users/me/password', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    },
  },

  // Business Profile & Brand
  business: {
    async get() {
      return request<{ success: boolean; business: BusinessProfile; brand: BrandSettings }>('/business');
    },

    async create(payload: Partial<BusinessProfile>) {
      return request<{ success: boolean; message: string; business: BusinessProfile }>('/business', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    async update(payload: Partial<BusinessProfile>) {
      return request<{ success: boolean; message: string; business: BusinessProfile }>('/business', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    },

    async uploadLogo(file: File) {
      const formData = new FormData();
      formData.append('logo', file);
      return request<{ success: boolean; message: string; logo_url: string }>('/business/logo', {
        method: 'POST',
        body: formData,
      });
    },

    async getBrand() {
      return request<{ success: boolean; brand: BrandSettings }>('/business/brand');
    },

    async updateBrand(payload: Partial<BrandSettings> & { secondary_colors?: string[] }) {
      return request<{ success: boolean; message: string; brand: BrandSettings }>('/business/brand', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    },

    async uploadBrandLogo(file: File) {
      const formData = new FormData();
      formData.append('logo', file);
      return request<{ success: boolean; message: string; logo_url: string }>('/business/brand/logo', {
        method: 'POST',
        body: formData,
      });
    },
  },

  // Products
  products: {
    async list() {
      return request<{
        data: any; success: boolean; products: Product[]
      }>('/products');
    },

    async create(payload: Partial<Product>) {
      return request<{ success: boolean; product: Product }>('/products', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    async update(id: string, payload: Partial<Product>) {
      return request<{ success: boolean; product: Product }>(`/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    },

    async delete(id: string) {
      return request(`/products/${id}`, { method: 'DELETE' });
    },

    async uploadImage(file: File) {
      const formData = new FormData();
      formData.append('image', file);
      return request<{ success: boolean; imageUrl: string }>('/products/upload-image', {
        method: 'POST',
        body: formData,
      });
    },
  },

  // AI Services
  ai: {
    async generateCopywriting(payload: {
      productName: string;
      productCategory?: string;
      productDescription: string;
      productAdvantages?: string;
      targetAudience: string;
      marketingObjective: string;
      platform: string;
      tone: string;
    }) {
      return request<{
        success: boolean;
        message: string;
        data: {
          provider: string;
          isAiDemoMode: boolean;
          results: { title: string; text: string }[];
          creditsDeducted: number;
        };
      }>('/ai/copywriting/generate', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    async getCopywritingHistory() {
      return request<{ success: boolean; history: any[] }>('/ai/copywriting/history');
    },

    async getCopywritingById(id: string) {
      return request<{ success: boolean; item: any }>(`/ai/copywriting/${id}`);
    },

    async updateCopywriting(id: string, payload: { headline?: string; caption?: string; call_to_action?: string }) {
      return request<{ success: boolean; message: string; item: any }>(`/ai/copywriting/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    },

    async deleteCopywriting(id: string) {
      return request<{ success: boolean; message: string }>(`/ai/copywriting/${id}`, {
        method: 'DELETE',
      });
    },

    async analyzeVision(payload: { imageUrl: string; mimeType?: string }) {
      return request<{
        success: boolean;
        message: string;
        data: any;
        provider: string;
        model: string;
        creditsDeducted: number;
      }>('/ai/vision/analyze', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    async uploadImage(file: File) {
      const formData = new FormData();
      formData.append('image', file);
      return request<{ success: boolean; imageUrl: string }>('/ai/image/upload', {
        method: 'POST',
        body: formData,
      });
    },

    async removeBackground(payload: { imageUrl: string }) {
      return request<{ success: boolean; message: string; data: any }>('/ai/image/remove-background', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    async replaceBackground(payload: { imageUrl: string; preset?: string; customColor?: string }) {
      return request<{ success: boolean; message: string; data: any }>('/ai/image/replace-background', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    async enhanceImage(payload: {
      imageUrl: string;
      lighting?: number;
      sharpness?: number;
      saturation?: number;
      preset?: string;
    }) {
      return request<{ success: boolean; message: string; data: any }>('/ai/image/enhance', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    async processImage(payload: {
      imageUrl: string;
      action?: 'remove_background' | 'enhance' | 'replace_background' | 'all';
      preset?: string;
      customColor?: string;
      lighting?: number;
    }) {
      return request<{
        success: boolean;
        message: string;
        data: {
          provider: string;
          isAiDemoMode: boolean;
          originalUrl: string;
          processedUrl: string;
          removedBackground: boolean;
          appliedPreset: string;
          customColor?: string;
          lighting: number;
          creditsDeducted: number;
          metadata: {
            processedAt: string;
            filters: string;
          };
        };
      }>('/ai/image/process', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    async recommendDesign(payload: {
      businessCategory?: string;
      productCategory?: string;
      productImage?: string;
      marketingObjective?: string;
      promotionalMessage?: string;
      brandIdentity?: any;
      targetPlatform?: string;
    }) {
      return request<{
        success: boolean;
        message: string;
        data: any;
        provider: string;
        model: string;
        creditsDeducted: number;
      }>('/ai/design/recommend', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    async recommendMarketing(payload: {
      businessName?: string;
      businessCategory?: string;
      targetAudience?: string;
      currentProducts?: string[];
    }) {
      return request<{
        success: boolean;
        message: string;
        data: any;
        provider: string;
        model: string;
        creditsDeducted: number;
      }>('/ai/marketing/recommend', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    async getContentIdeas(payload: {
      businessName?: string;
      businessCategory?: string;
      targetAudience?: string;
      currentProducts?: string[];
    }) {
      return request<{
        success: boolean;
        message: string;
        contentIdeas: any[];
        campaigns: any[];
        creditsDeducted: number;
      }>('/ai/marketing/content-ideas', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    async getHistory() {
      return request<{ success: boolean; history: any[] }>('/ai/history');
    },

    async getHistoryById(id: string) {
      return request<{ success: boolean; item: any }>(`/ai/history/${id}`);
    },
  },

  // Design Studio
  design: {
    async getTemplates() {
      return request<{ success: boolean; templates: any[] }>('/design/templates');
    },

    async saveProject(payload: {
      template_id?: string;
      canvas_data: any;
      export_url?: string;
      project_name?: string;
    }) {
      return request<{ success: boolean; projectId: string }>('/design/projects', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
  },

  // Digital Catalog
  catalog: {
    async getMy() {
      return request<{
        data: any; success: boolean; catalog: any; products: Product[]
      }>('/catalog/my');
    },

    async updateMy(payload: any) {
      return request('/catalog/my', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    },

    async getPublic(slug: string) {
      return request<PublicCatalogData>(`/catalog/public/${slug}`);
    },
  },

  // Projects
  projects: {
    async list(type?: string) {
      const query = type ? `?type=${encodeURIComponent(type)}` : '';
      return request<{ success: boolean; projects: Project[] }>(`/projects${query}`);
    },

    async save(payload: { name: string; type: string; thumbnail_url?: string; data?: any }) {
      return request<{ success: boolean; project: Project }>('/projects', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    async delete(id: string) {
      return request(`/projects/${id}`, { method: 'DELETE' });
    },
  },

  // Credits & Subscriptions
  credits: {
    async getWallet() {
      return request<{ success: boolean; wallet: CreditWallet }>('/credits');
    },

    async getTransactions() {
      return request<{ success: boolean; transactions: CreditTransaction[] }>('/credits/transactions');
    },

    async getPlans() {
      return request<{ success: boolean; plans: any[] }>('/credits/plans');
    },
  },

  // Admin Area
  admin: {
    async getAnalytics() {
      return request<{
        success: boolean;
        analytics: {
          totalUsers: number;
          totalProducts: number;
          totalProjects: number;
          totalAiGenerations: number;
          totalCatalogViews: number;
          totalCreditsConsumed: number;
        };
      }>('/admin/analytics');
    },

    async getUsers() {
      return request<{ success: boolean; users: any[] }>('/admin/users');
    },

    async getAiUsage() {
      return request<{ success: boolean; usage: any[]; recentGenerations: any[] }>('/admin/ai-usage');
    },

    async adjustCredits(target_user_id: string, amount: number, reason?: string) {
      return request<{ success: boolean; message: string; balanceAfter: number }>('/admin/credits/adjust', {
        method: 'POST',
        body: JSON.stringify({ target_user_id, amount, reason }),
      });
    },

    async getPlans() {
      return request<{ success: boolean; plans: any[] }>('/admin/plans');
    },

    async updatePlan(id: string, payload: any) {
      return request(`/admin/plans/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    },
  },
};
