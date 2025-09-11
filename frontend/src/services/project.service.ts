import api from './api';
import uploadService from './upload.service';
import { Project, ProjectFormData, ProjectFilters, PaginatedResponse, ApiResponse } from '@/types';

class ProjectService {
  async getProjects(filters?: ProjectFilters): Promise<ApiResponse<PaginatedResponse<Project>>> {
    const params = new URLSearchParams();
    
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, String(value));
        }
      });
    }
    
    return api.get<PaginatedResponse<Project>>(`/projects?${params.toString()}`);
  }

  async getProject(identifier: string): Promise<ApiResponse<{ project: Project }>> {
    return api.get<{ project: Project }>(`/projects/${identifier}`);
  }

  async getProjectBySlug(slug: string): Promise<ApiResponse<{ project: Project }>> {
    return api.get<{ project: Project }>(`/projects/slug/${slug}`);
  }

  async getFeaturedProjects(limit: number = 6): Promise<ApiResponse<{ items: Project[] }>> {
    return api.get<{ items: Project[] }>(`/projects/featured?limit=${limit}`);
  }

  async searchProjects(query: string, page: number = 1, limit: number = 20): Promise<ApiResponse<PaginatedResponse<Project>>> {
    return api.get<PaginatedResponse<Project>>(`/projects/search?q=${encodeURIComponent(query)}&page=${page}&limit=${limit}`);
  }

  async getRelatedProjects(slug: string, limit: number = 4): Promise<ApiResponse<{ items: Project[] }>> {
    return api.get<{ items: Project[] }>(`/projects/${slug}/related?limit=${limit}`);
  }

  async createProject(data: ProjectFormData): Promise<ApiResponse<{ project: Project }>> {
    return api.post<{ project: Project }>('/projects', data);
  }

  async updateProject(identifier: string, data: Partial<ProjectFormData>): Promise<ApiResponse<{ project: Project }>> {
    return api.put<{ project: Project }>(`/projects/${identifier}`, data);
  }

  async updateProjectStatus(identifier: string, status: Project['status']): Promise<ApiResponse> {
    return api.patch(`/projects/${identifier}/status`, { status });
  }

  async toggleProjectFeatured(identifier: string): Promise<ApiResponse<{ is_featured: boolean }>> {
    return api.post<{ is_featured: boolean }>(`/projects/${identifier}/feature`);
  }

  async deleteProject(identifier: string, hardDelete: boolean = false): Promise<ApiResponse> {
    return api.delete(`/projects/${identifier}${hardDelete ? '?hard=true' : ''}`);
  }

  async reorderProjects(orders: Array<{ uuid: string; display_order: number }>): Promise<ApiResponse> {
    return api.put('/projects/reorder', { orders });
  }

  // Image management
  async uploadImages(
    projectIdentifier: string,
    files: File[],
    imageType: string = 'gallery',
    altText?: string,
    onProgress?: (progress: number) => void
  ): Promise<ApiResponse> {
    const file = files[0];
    if (!file) {
      return { success: false, message: 'No file provided' };
    }
    
    try {
      // 驗證檔案
      if (!uploadService.validateImageFile(file)) {
        return {
          success: false,
          message: 'Invalid file type. Only images are allowed.',
        };
      }

      if (!uploadService.validateFileSize(file)) {
        return {
          success: false,
          message: 'File too large. Maximum size is 50MB.',
        };
      }

      // 直接上傳圖片到 PHP 端點
      const uploadResponse = await uploadService.uploadImage(
        file,
        projectIdentifier,
        imageType === 'main' ? 'main' : 'gallery'
      );
      
      if (!uploadResponse.success || !uploadResponse.data) {
        throw new Error(uploadResponse.message || 'Upload failed');
      }
      
      // PHP 端點已經處理了資料庫儲存，直接返回結果
      console.log('Image uploaded successfully:', uploadResponse.data);
      
      return {
        success: true,
        data: {
          id: uploadResponse.data.id || `img-${Date.now()}`,
          file_path: uploadResponse.data.file_path,
          file_name: uploadResponse.data.file_name,
          type: imageType === 'main' ? 'main' : 'gallery',
          message: 'Image uploaded successfully'
        }
      };
      
    } catch (error) {
      console.error('Upload error:', error);
      
      // 如果真實上傳失敗，返回錯誤
      return {
        success: false,
        message: 'Failed to upload image. Please try again.',
        data: null
      };
    }
  }
  
  // 添加單一圖片（模擬方法，因為後端不支援）
  async addImage(
    projectIdentifier: string,
    imagePath: string,
    imageType: 'main' | 'image' = 'image',
    displayOrder: number = 0
  ): Promise<ApiResponse> {
    // 返回模擬成功響應
    console.log('addImage called (simulated):', { projectIdentifier, imagePath, imageType });
    return {
      success: true,
      data: {
        id: `img-${Date.now()}`,
        file_path: imagePath,
        file_name: imagePath.split('/').pop() || 'image.jpg',
        type: imageType,
        display_order: displayOrder
      }
    };
  }

  // 以下方法為模擬實現，因為原始後端不支援這些端點
  async updateImage(projectIdentifier: string, imageId: number, data: any): Promise<ApiResponse> {
    console.log('updateImage called (simulated):', { projectIdentifier, imageId, data });
    return { success: true, data: { ...data, id: imageId } };
  }

  async deleteImage(projectIdentifier: string, imageId: number): Promise<ApiResponse> {
    console.log('deleteImage called (simulated):', { projectIdentifier, imageId });
    return { success: true, message: 'Image deleted (simulated)' };
  }

  async setMainImage(projectIdentifier: string, imageId: number): Promise<ApiResponse> {
    console.log('setMainImage called (simulated):', { projectIdentifier, imageId });
    return { success: true, message: 'Main image set (simulated)' };
  }

  async reorderImages(projectIdentifier: string, orders: Array<{ id: number; display_order: number }>): Promise<ApiResponse> {
    console.log('reorderImages called (simulated):', { projectIdentifier, orders });
    return { success: true, data: { updated: orders.length } };
  }
}

export default new ProjectService();