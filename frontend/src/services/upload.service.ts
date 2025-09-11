// Upload Service - 直接使用 PHP 上傳端點
import { ApiResponse } from '@/types';

// PHP 上傳端點 URL  
const PHP_UPLOAD_URL = 'https://zeyanggroup.com.tw/api/upload-image.php';

export interface UploadResponse {
  file_path: string;
  file_name: string;
  mime_type: string;
  size: number;
  type?: string;
  message?: string;
}

class UploadService {
  /**
   * 上傳單張圖片到 PHP 端點
   */
  async uploadImage(
    file: File,
    projectId?: string,
    type: 'main' | 'gallery' = 'gallery'
  ): Promise<ApiResponse<UploadResponse>> {
    console.log('Uploading image:', {
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      projectId,
      type,
      uploadUrl: PHP_UPLOAD_URL
    });

    const formData = new FormData();
    formData.append('image', file, file.name);
    
    if (projectId) {
      formData.append('project_id', projectId);
    }
    formData.append('type', type);

    // 列出 FormData 內容（除錯用）
    console.log('FormData entries:');
    for (const [key, value] of formData.entries()) {
      if (value instanceof File) {
        console.log(`  ${key}: File(${value.name}, ${value.size} bytes, ${value.type})`);
      } else {
        console.log(`  ${key}: ${value}`);
      }
    }

    try {
      const response = await fetch(PHP_UPLOAD_URL, {
        method: 'POST',
        body: formData,
        // 不要設定 Content-Type，讓瀏覽器自動設定 multipart/form-data 和 boundary
      });

      const responseText = await response.text();
      console.log('Response status:', response.status);
      console.log('Response text:', responseText);

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.status} ${response.statusText} - ${responseText}`);
      }

      try {
        const data = JSON.parse(responseText);
        console.log('Parsed response:', data);
        return data;
      } catch (parseError) {
        console.error('Failed to parse response:', parseError);
        throw new Error(`Invalid response format: ${responseText}`);
      }
    } catch (error) {
      console.error('Upload error:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Upload failed',
      };
    }
  }

  /**
   * 上傳多張圖片（逐一上傳到 PHP 端點）
   */
  async uploadImages(
    files: File[],
    projectId?: string,
    type: 'main' | 'gallery' = 'gallery'
  ): Promise<ApiResponse<{ files: UploadResponse[] }>> {
    const uploadedFiles: UploadResponse[] = [];
    const errors: string[] = [];

    for (const file of files) {
      try {
        const result = await this.uploadImage(file, projectId, type);
        if (result.success && result.data) {
          uploadedFiles.push(result.data);
        } else {
          errors.push(`Failed to upload ${file.name}: ${result.message}`);
        }
      } catch (error) {
        errors.push(`Failed to upload ${file.name}`);
        console.error('Upload error for file:', file.name, error);
      }
    }

    if (uploadedFiles.length === 0 && errors.length > 0) {
      return {
        success: false,
        message: errors.join('; '),
      };
    }

    return {
      success: true,
      data: {
        files: uploadedFiles,
      },
      message: errors.length > 0 
        ? `Uploaded ${uploadedFiles.length} files. Errors: ${errors.join('; ')}`
        : `Successfully uploaded ${uploadedFiles.length} files`,
    };
  }

  /**
   * 驗證檔案類型
   */
  validateImageFile(file: File): boolean {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    return allowedTypes.includes(file.type);
  }

  /**
   * 驗證檔案大小（預設最大 50MB）
   */
  validateFileSize(file: File, maxSizeMB: number = 50): boolean {
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    return file.size <= maxSizeBytes;
  }

  /**
   * 預處理圖片（可選：壓縮、調整大小等）
   */
  async preprocessImage(file: File, maxWidth?: number, maxHeight?: number): Promise<File> {
    // 如果不需要處理，直接返回原檔案
    if (!maxWidth && !maxHeight) {
      return file;
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // 計算新尺寸
          if (maxWidth && width > maxWidth) {
            height = (maxWidth / width) * height;
            width = maxWidth;
          }
          if (maxHeight && height > maxHeight) {
            width = (maxHeight / height) * width;
            height = maxHeight;
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Failed to get canvas context'));
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (blob) {
                const processedFile = new File([blob], file.name, {
                  type: file.type,
                  lastModified: Date.now(),
                });
                resolve(processedFile);
              } else {
                reject(new Error('Failed to process image'));
              }
            },
            file.type,
            0.9 // 品質設定
          );
        };
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }
}

export default new UploadService();