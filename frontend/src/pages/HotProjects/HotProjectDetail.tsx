import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Project, ProjectImage } from '@/types';
import projectService from '@/services/project.service';
import { getImageUrl } from '@/utils/image';
import LoadingSpinner from '@/components/Common/LoadingSpinner';
import ImageLightbox from '@/components/ImageLightbox';
import PageBanner from '@/components/Layout/PageBanner';
import MenuButton from '@/components/Layout/MenuButton';
import NavigationMenu from '@/components/Layout/NavigationMenu';
import { toast } from 'react-hot-toast';

const HotProjectDetail: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const BANNER_HEIGHT = 100;

  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const fetchProject = async () => {
      if (!slug) return;

      try {
        setLoading(true);
        // 先嘗試用 slug 查詢，如果失敗則用 UUID
        let response = await projectService.getProjectBySlug(slug);
        
        if (!response.success || !response.data) {
          // 如果 slug 查詢失敗，嘗試用 UUID (使用 getProject 方法)
          response = await projectService.getProject(slug);
        }

        if (response.success && response.data) {
          const projectData = response.data.project;
          // Ensure custom_fields is an array
          if (projectData.custom_fields && typeof projectData.custom_fields === 'string') {
            try {
              projectData.custom_fields = JSON.parse(projectData.custom_fields);
            } catch (e) {
              projectData.custom_fields = [];
            }
          } else if (!Array.isArray(projectData.custom_fields)) {
            projectData.custom_fields = [];
          }
          setProject(projectData);
        } else {
          toast.error('專案不存在');
          navigate('/hot-projects');
        }
      } catch (error) {
        console.error('Error fetching project:', error);
        toast.error('載入專案時發生錯誤');
        navigate('/hot-projects');
      } finally {
        setLoading(false);
      }
    };

    fetchProject();
  }, [slug, navigate]);

  const handleImageClick = (index: number) => {
    setSelectedImageIndex(index);
    setLightboxOpen(true);
  };

  const getAllImages = (): string[] => {
    if (!project) return [];
    
    const images: string[] = [];
    
    // Add main image first
    if (project.main_image?.file_path) {
      images.push(project.main_image.file_path);
    }
    
    // Add other images
    if (project.images && Array.isArray(project.images)) {
      project.images.forEach((img: ProjectImage) => {
        if (img.file_path && !images.includes(img.file_path)) {
          images.push(img.file_path);
        }
      });
    }
    
    return images;
  };


  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 text-content-mobile lg:text-content-desktop mb-4">專案不存在</p>
          {/* Return to List Button */}
          <div className="py-12">
            <div className="container mx-auto px-4 text-center">
              <button
                onClick={() => navigate('/hot-projects')}
                className="inline-flex items-center justify-center px-8 py-3 bg-primary-600 text-white font-semibold hover:bg-primary-700 transition-colors"
              >
                返回熱銷個案列表
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const allImages = getAllImages();

  const bannerConfig = {
    logoSection: {
      iconSrc: "/images/logo-icon-brand.svg",
      iconAlt: "澤暘建設",
      subtitle: "HOT PROJECT DETAIL",
      title: project.title || '專案詳情'
    },
    centralContent: {
      text: project.subtitle || "澤暘建築雕琢的不只是生活\n更是一座城市的文化居所，是美學與工藝的時代之作"
    },
    // backgroundImage: project.main_image?.file_path ? getImageUrl(project.main_image.file_path) : "/images/project/top-bn-project.jpg",
    backgroundImage: "/images/project/top-bn-project.jpg",
  };

  return (
    <div className="min-h-screen bg-white" style={{ touchAction: 'pan-y' }}>
      {/* Top Banner Section */}
      <PageBanner config={bannerConfig}>
        {/* Menu Button */}
        <MenuButton 
          isOpen={isMenuOpen} 
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          color={scrollY > BANNER_HEIGHT ? 'dark' : 'light'}
        />
        
        {/* Navigation Menu */}
        <NavigationMenu 
          isOpen={isMenuOpen} 
          onClose={() => setIsMenuOpen(false)} 
        />
      </PageBanner>

      {/* Section 1: Main Image and Project Info */}
      <div className="container mx-auto px-4 py-16 lg:py-24">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Left: Main Image */}
          <div className="relative max-w-[408px] mx-auto">
            <div className="aspect-[408/527] bg-gray-100 overflow-hidden">
              {project.main_image?.file_path ? (
                <img
                  src={getImageUrl(project.main_image.file_path)}
                  alt={project.title}
                  className="w-full h-full object-cover"
                  // onClick={() => handleImageClick(0)}
                  onError={(e) => {
                    e.currentTarget.src = '/images/placeholder.jpg';
                  }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-300">
                  <svg className="w-32 h-32" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
              )}
            </div>
            {project.status === 'on_sale' && (
              <div className="absolute top-4 right-4 bg-red-500 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg">
                熱銷中
              </div>
            )}
          </div>

          {/* Right: Project Info */}
          <div className="flex flex-col justify-center">
            <div className="space-y-6">
              <div>
                <div className="flex flex-wrap items-baseline gap-4 mb-2">
                  <h1 className="text-main-title-mobile lg:text-main-title-desktop font-bold text-gray-900">
                    {project.title}
                  </h1>
                  {/* Year */}
                  {project.year && (
                    <p className="text-content-mobile lg:text-content-desktop text-gray-600">/ {project.year}</p>
                  )}
                </div>
                {project.subtitle && (
                  <p className="text-content-mobile lg:text-content-desktop text-gray-600">{project.subtitle}</p>
                )}
              </div>

              <div className="space-y-4 text-content-mobile lg:text-content-desktop">
                {/* Base Address */}
                {project.base_address && (
                  <div className="flex items-start gap-6">
                    <div className="flex-shrink-0 w-16 lg:w-24 text-gray-500 font-medium border-r border-gray-500">基地地址</div>
                    <div className="flex-1 text-gray-900">{project.base_address}</div>
                  </div>
                )}

                {/* Area */}
                {project.area && (
                  <div className="flex items-start gap-6">
                    <div className="flex-shrink-0 w-16 lg:w-24 text-gray-500 font-medium border-r border-gray-500">基地面積</div>
                    <div className="flex-1 text-gray-900">{project.area}</div>
                  </div>
                )}

                {/* Floor Plan */}
                {project.floor_plan_info && (
                  <div className="flex items-start gap-6">
                    <div className="flex-shrink-0 w-16 lg:w-24 text-gray-500 font-medium border-r border-gray-500">樓層規劃</div>
                    <div className="flex-1 text-gray-900">{project.floor_plan_info}</div>
                  </div>
                )}

                {/* Year */}
                {project.year && (
                  <div className="hidden items-start gap-6">
                    <div className="flex-shrink-0 w-16 lg:w-24 text-gray-500 font-medium border-r border-gray-500">年份</div>
                    <div className="flex-1 text-gray-900">{project.year}</div>
                  </div>
                )}

                {/* Custom Fields */}
                {project.custom_fields && project.custom_fields.length > 0 && (
                  <>
                    {project.custom_fields.map((field, index) => (
                      <div key={index} className="flex items-start gap-6">
                        <div className="flex-shrink-0 w-16 lg:w-24 text-gray-500 font-medium border-r border-gray-500">{field.label}</div>
                        <div className="flex-1 text-gray-900">{field.value}</div>
                      </div>
                    ))}
                  </>
                )}
              </div>

              {/* Contact Buttons */}
              <div className="space-y-3 pt-4 flex justify-center md:justify-start flex-wrap gap-3">
                {project.info_website && (
                  <a
                    href={project.info_website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-primary-more text-content-mobile lg:text-content-desktop text-white text-center py-2 px-4 font-semibold hover:bg-primary-600 transition-colors rounded-full hover:underline duration-500"
                  >
                    VIEW CASE
                  </a>
                )}
                {project.booking_phone && (
                  <a
                    href={`tel:${project.booking_phone}`}
                    className="bg-primary-more text-content-mobile lg:text-content-desktop text-white text-center py-2 px-4 font-semibold hover:bg-primary-600 transition-colors rounded-full hover:underline duration-500"
                  >
                    預約專線：{project.booking_phone}
                  </a>
                )}
                {project.facebook_page && (
                  <a
                    href={project.facebook_page}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-blue-500 text-content-mobile lg:text-content-desktop text-white text-center py-2 px-4 font-semibold hover:bg-blue-600 transition-colors rounded-full hover:underline duration-500"
                  >
                    Facebook
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Gallery - 5 Images Layout (Full Width) */}
      <div className="w-full py-12">
        <div className="w-full px-4 lg:px-2">
          
          {/* 5 Images Custom Layout - Full Width */}
          <div className="w-full">
            <div className="flex flex-col lg:flex-row gap-1 lg:gap-2">
              {/* Left section - 7/12 width on desktop, full width on mobile */}
              <div className="w-full lg:w-7/12 flex flex-col gap-1 lg:gap-2">
                {/* Large main image */}
                <div
                  className={`relative bg-gray-100 overflow-hidden ${allImages[1] ? 'cursor-pointer group' : ''}`}
                  style={{ aspectRatio: '16 / 9' }}
                  onClick={allImages[1] ? () => handleImageClick(1) : undefined}
                  data-aos="fade-up"
                  data-aos-duration="800"
                  data-aos-delay="0"
                >
                  {allImages[1] ? (
                    <img
                      src={getImageUrl(allImages[1])}
                      alt={`${project.title} - 圖片 1`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        e.currentTarget.src = '/images/placeholder.jpg';
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <div className="text-gray-300">
                        <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Bottom two images side by side */}
                <div className="grid grid-cols-2 gap-1 lg:gap-2">
                  <div
                    className={`relative bg-gray-100 overflow-hidden ${allImages[3] ? 'cursor-pointer group' : ''}`}
                    style={{ aspectRatio: '16 / 9' }}
                    onClick={allImages[3] ? () => handleImageClick(3) : undefined}
                    data-aos="fade-up"
                    data-aos-duration="800"
                    data-aos-delay="100"
                  >
                    {allImages[3] ? (
                      <img
                        src={getImageUrl(allImages[3])}
                        alt={`${project.title} - 圖片 3`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          e.currentTarget.src = '/images/placeholder.jpg';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <div className="text-gray-300">
                          <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <div
                    className={`relative bg-gray-100 overflow-hidden ${allImages[4] ? 'cursor-pointer group' : ''}`}
                    style={{ aspectRatio: '16 / 9' }}
                    onClick={allImages[4] ? () => handleImageClick(4) : undefined}
                    data-aos="fade-up"
                    data-aos-duration="800"
                    data-aos-delay="200"
                  >
                    {allImages[4] ? (
                      <img
                        src={getImageUrl(allImages[4])}
                        alt={`${project.title} - 圖片 4`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          e.currentTarget.src = '/images/placeholder.jpg';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <div className="text-gray-300">
                          <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Right section - 5/12 width on desktop, full width on mobile */}
              {/* On mobile: horizontal layout, on desktop: vertical layout */}
              <div className="w-full lg:w-5/12 flex flex-row lg:flex-col gap-1 lg:gap-2">
                <div
                  className={`relative bg-gray-100 overflow-hidden ${allImages[2] ? 'cursor-pointer group' : ''} flex-1`}
                  style={{ aspectRatio: '16 / 9' }}
                  onClick={allImages[2] ? () => handleImageClick(2) : undefined}
                  data-aos="fade-up"
                  data-aos-duration="800"
                  data-aos-delay="300"
                >
                  {allImages[2] ? (
                    <img
                      src={getImageUrl(allImages[2])}
                      alt={`${project.title} - 圖片 2`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        e.currentTarget.src = '/images/placeholder.jpg';
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <div className="text-gray-300">
                        <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    </div>
                  )}
                </div>
                
                {/* 5th image with "More Photos" overlay */}
                <div
                  className={`relative bg-gray-100 overflow-hidden ${allImages[5] ? 'cursor-pointer group' : ''} flex-1`}
                  style={{ aspectRatio: '16 / 9' }}
                  onClick={allImages[5] ? () => handleImageClick(5) : undefined}
                  data-aos="fade-up"
                  data-aos-duration="800"
                  data-aos-delay="400"
                >
                  {allImages[5] ? (
                    <>
                      <img
                        src={getImageUrl(allImages[5])}
                        alt={`${project.title} - 圖片 5`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          e.currentTarget.src = '/images/placeholder.jpg';
                        }}
                      />
                      {/* More Photos Overlay - show if there are more than 6 images total (including main) */}
                      {allImages.length > 6 && (
                        <div className="absolute inset-0 bg-black bg-opacity-60 flex items-center justify-center hover:bg-opacity-70 transition-opacity">
                          <div className="text-white text-center">
                            <div className="text-content-mobile lg:text-content-desktop font-semibold">更多照片</div>
                            <div className="text-2xl font-bold">+{allImages.length - 6}</div>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <div className="text-gray-300">
                        <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Return to List Button */}
      <div className="py-16 lg:py-24">
        <div className="container mx-auto px-4 text-center">
          <button
            onClick={() => navigate('/hot-projects')}
            className="inline-flex items-center justify-center px-8 py-3 bg-primary-more text-white font-semibold hover:bg-primary-600 transition-colors"
          >
            返回熱銷個案列表
          </button>
        </div>
      </div>

      {/* Image Lightbox */}
      {lightboxOpen && (
        <ImageLightbox
          images={allImages}
          currentIndex={selectedImageIndex}
          onClose={() => setLightboxOpen(false)}
          onNavigate={setSelectedImageIndex}
        />
      )}
    </div>
  );
};

export default HotProjectDetail;