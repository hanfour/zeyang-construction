// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    code: string;
    details?: string;
  };
  errors?: Array<{
    field: string;
    message: string;
  }>;
}

export interface PaginationInfo {
  total: number;
  page: number;
  limit: number;
  pages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResponse<T> {
  items?: T[];
  contacts?: T[];  // 支援 contacts 欄位
  projects?: T[];  // 支援 projects 欄位
  pagination: PaginationInfo;
}

// User types
export interface User {
  id: number;
  username: string;
  email: string;
  role: 'admin' | 'editor' | 'viewer';
  created_at?: string;
  last_login_at?: string;
}

// Custom field type for dynamic fields
export interface CustomField {
  label: string;
  value: string;
  id?: string;
}

// Project types
export interface Project {
  id: number;
  uuid: string;
  slug: string;
  name: string;
  title?: string; // 有時候 API 返回 title 而不是 name
  subtitle?: string;
  category?: '住宅' | '商辦' | '公共工程' | '其他';
  status?: 'planning' | 'pre_sale' | 'on_sale' | 'sold_out' | 'completed';
  display_page?: '開發專區' | '澤暘作品' | '熱銷個案';
  location: string;
  base_address?: string;
  year?: number;
  area?: string;
  floor_plan_info?: string;
  unit_count?: number;
  display_order: number;
  view_count: number;
  is_active: boolean;
  is_featured: boolean;
  facebook_page?: string;
  booking_phone?: string;
  info_website?: string;
  meta_title?: string;
  meta_description?: string;
  created_at: string;
  updated_at: string;
  // Relations
  description?: string;
  detail_content?: string;
  features?: Record<string, any>;
  specifications?: Record<string, any>;
  floor_plans?: string[];
  nearby_facilities?: Record<string, any>;
  custom_fields?: CustomField[];
  images?: ProjectImage[];
  tags?: Tag[] | string[];
  image_count?: number;
  main_image?: {
    file_path: string;
    thumbnails: {
      THUMBNAIL?: ImageInfo;
      SMALL?: ImageInfo;
      MEDIUM?: ImageInfo;
      LARGE?: ImageInfo;
      ORIGINAL?: ImageInfo;
      optimized?: ImageInfo;
    };
  };
}

export interface ProjectImage {
  id: number;
  project_uuid: string;
  image_type: 'main' | 'gallery' | 'floor_plan' | 'location' | 'vr';
  file_name: string;
  file_path: string;
  file_size?: number;
  mime_type?: string;
  dimensions?: {
    width: number;
    height: number;
  };
  thumbnails?: {
    thumbnail?: ImageInfo;
    small?: ImageInfo;
    medium?: ImageInfo;
    large?: ImageInfo;
    optimized?: ImageInfo;
  };
  alt_text?: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface ImageInfo {
  path: string;
  filename: string;
  width: number;
  height: number;
}

// Tag types
export interface Tag {
  id: number;
  name: string;
  slug: string;
  description?: string;
  usage_count: number;
  project_count?: number;
  created_at: string;
}

// Contact types
export interface Contact {
  id: number;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  subject?: string;
  message: string;
  source?: string;
  is_read: boolean;
  is_replied: boolean;
  read_by?: number;
  read_at?: string;
  replied_by?: number;
  replied_at?: string;
  notes?: string;
  created_at: string;
  // Relations
  read_by_name?: string;
  replied_by_name?: string;
}

// Form types
export interface LoginFormData {
  username: string;
  password: string;
}

export interface ContactFormData {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  subject?: string;
  message: string;
  source?: string;
}

export interface ProjectFormData {
  name: string;
  subtitle?: string;
  category?: Project['category'];
  status?: Project['status'];
  display_page?: Project['display_page'];
  location: string;
  base_address?: string;
  year?: number;
  area?: string;
  floor_plan_info?: string;
  unit_count?: number;
  display_order?: number;
  is_featured?: boolean;
  facebook_page?: string;
  booking_phone?: string;
  info_website?: string;
  meta_title?: string;
  meta_description?: string;
  description?: string;
  detail_content?: string;
  features?: Record<string, any>;
  specifications?: Record<string, any>;
  floor_plans?: string[];
  nearby_facilities?: Record<string, any>;
  custom_fields?: CustomField[];
  tags?: string[];
}

// Filter types
export interface ProjectFilters {
  category?: Project['category'];
  status?: Project['status'];
  display_page?: Project['display_page'];
  is_featured?: boolean;
  is_active?: boolean;
  search?: string;
  page?: number;
  limit?: number;
  orderBy?: string;
  orderDir?: 'ASC' | 'DESC';
}

export interface ContactFilters {
  is_read?: boolean;
  is_replied?: boolean;
  source?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
  orderBy?: string;
  orderDir?: 'ASC' | 'DESC';
}