import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Project, ProjectImage } from '@/types';
import projectService from '@/services/project.service';
import { getImageUrl } from '@/utils/image';
import LoadingSpinner from '@/components/Common/LoadingSpinner';
import ImageLightbox from '@/components/ImageLightbox';
import PageBanner from '@/components/Layout/PageBanner';
import MenuButton from '@/components/Layout/MenuButton';
import NavigationMenu from '@/components/Layout/NavigationMenu';
import { toast } from 'react-hot-toast';

const ProjectDetail: React.FC = () => {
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
        let response = await projectService.getProjectBySlug(slug);

        if (!response.success || !response.data) {
          response = await projectService.getProject(slug);
        }

        if (response.success && response.data) {
          const projectData = response.data.project;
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

    if (project.main_image?.file_path) {
      images.push(project.main_image.file_path);
    }

    if (project.images && Array.isArray(project.images)) {
      project.images.forEach((img: ProjectImage) => {
        if (img.file_path && !images.includes(img.file_path)) {
          images.push(img.file_path);
        }
      });
    }

    return images;
  };

  // 為 SEO 生成結構化數據 (Schema.org)
  const generateSchemaData = () => {
    if (!project) return null;

    const mainImageUrl = project.main_image?.file_path
      ? getImageUrl(project.main_image.file_path)
      : 'https://zeyanggroup.com.tw/images/placeholder.jpg';

    return {
      '@context': 'https://schema.org',
      '@type': 'RealEstateProperty',
      name: project.title,
      description: project.description || project.subtitle,
      url: `https://zeyanggroup.com.tw/projects/${slug}`,
      image: mainImageUrl,
      address: {
        '@type': 'PostalAddress',
        streetAddress: project.base_address || project.location,
        addressCountry: 'TW'
      },
      ...(project.year && { datePublished: `${project.year}-01-01` }),
      ...(project.area && { floorSize: { '@type': 'QuantitativeValue', value: project.area } }),
      brand: {
        '@type': 'Organization',
        name: '澤暘建設',
        url: 'https://zeyanggroup.com.tw'
      }
    };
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
  const metaTitle = project.meta_title || `${project.title} - 澤暘建設`;
  const metaDescription = project.meta_description || project.description || project.subtitle || '澤暘建設專案詳情';
  const canonicalUrl = `https://zeyanggroup.com.tw/projects/${slug}`;

  const bannerConfig = {
    logoSection: {
      iconSrc: "/images/logo-icon-brand.svg",
      iconAlt: "澤暘建設",
      subtitle: "PROJECT DETAIL",
      title: project.title || '專案詳情'
    },
    centralContent: {
      text: project.subtitle || "澤暘建築雕琢的不只是生活\n更是一座城市的文化居所，是美學與工藝的時代之作"
    },
    backgroundImage: "/images/project/top-bn-project.jpg",
  };

  const schemaData = generateSchemaData();

  return (
    <div className="min-h-screen bg-white" style={{ touchAction: 'pan-y' }}>
      <Helmet>
        <title>{metaTitle}</title>
        <meta name="description" content={metaDescription} />
        <meta name="keywords" content={`澤暘建設, ${project.title}, ${project.location || '建案'}`} />
        <meta property="og:title" content={metaTitle} />
        <meta property="og:description" content={metaDescription} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={canonicalUrl} />
        {project.main_image?.file_path && (
          <meta property="og:image" content={getImageUrl(project.main_image.file_path)} />
        )}
        <link rel="canonical" href={canonicalUrl} />
        {schemaData && (
          <script type="application/ld+json">
            {JSON.stringify(schemaData)}
          </script>
        )}
      </Helmet>

      {/* Top Banner Section */}
      <PageBanner config={bannerConfig}>
        <MenuButton
          isOpen={isMenuOpen}
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          color={scrollY > BANNER_HEIGHT ? 'dark' : 'light'}
        />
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
                  className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
                  onClick={() => handleImageClick(0)}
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
                  {project.year && (
                    <p className="text-content-mobile lg:text-content-desktop text-gray-600">/ {project.year}</p>
                  )}
                </div>
                {project.subtitle && (
                  <p className="text-content-mobile lg:text-content-desktop text-gray-600">{project.subtitle}</p>
                )}
              </div>

              <div className="space-y-4 text-content-mobile lg:text-content-desktop">
                {project.base_address && (
                  <div className="flex items-start gap-6">
                    <div className="flex-shrink-0 w-16 lg:w-24 text-gray-500 font-medium border-r border-gray-500">基地地址</div>
                    <div className="flex-1 text-gray-900">{project.base_address}</div>
                  </div>
                )}

                {project.area && (
                  <div className="flex items-start gap-6">
                    <div className="flex-shrink-0 w-16 lg:w-24 text-gray-500 font-medium border-r border-gray-500">基地面積</div>
                    <div className="flex-1 text-gray-900">{project.area}</div>
                  </div>
                )}

                {project.floor_plan_info && (
                  <div className="flex items-start gap-6">
                    <div className="flex-shrink-0 w-16 lg:w-24 text-gray-500 font-medium border-r border-gray-500">樓層規劃</div>
                    <div className="flex-1 text-gray-900">{project.floor_plan_info}</div>
                  </div>
                )}

                {project.custom_fields && project.custom_fields.length > 0 && (
                  project.custom_fields.map((field: any, index: number) => (
                    <div key={index} className="flex items-start gap-6">
                      <div className="flex-shrink-0 w-16 lg:w-24 text-gray-500 font-medium border-r border-gray-500">{field.label}</div>
                      <div className="flex-1 text-gray-900">{field.value}</div>
                    </div>
                  ))
                )}
              </div>

              {project.booking_phone || project.info_website ? (
                <div className="pt-6 border-t border-gray-200 flex flex-wrap gap-4">
                  {project.booking_phone && (
                    <a
                      href={`tel:${project.booking_phone}`}
                      className="px-6 py-2 bg-primary-600 text-white font-semibold hover:bg-primary-700 transition-colors"
                    >
                      預約看屋
                    </a>
                  )}
                  {project.info_website && (
                    <a
                      href={project.info_website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-6 py-2 border-2 border-primary-600 text-primary-600 font-semibold hover:bg-primary-50 transition-colors"
                    >
                      官方網站
                    </a>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Gallery */}
      {allImages.length > 1 && (
        <div className="bg-gray-50 py-16 lg:py-24">
          <div className="container mx-auto px-4">
            <h2 className="text-section-title-mobile lg:text-section-title-desktop font-bold text-gray-900 mb-12 text-center">
              專案圖庫
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {allImages.map((imagePath, index) => (
                <div
                  key={index}
                  className="aspect-square bg-gray-100 overflow-hidden cursor-pointer group"
                  onClick={() => handleImageClick(index)}
                >
                  <img
                    src={imagePath}
                    alt={`${project.title} - 圖片 ${index + 1}`}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    onError={(e) => {
                      e.currentTarget.src = '/images/placeholder.jpg';
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Section 3: Description */}
      {project.description && (
        <div className="container mx-auto px-4 py-16 lg:py-24">
          <h2 className="text-section-title-mobile lg:text-section-title-desktop font-bold text-gray-900 mb-6">
            專案介紹
          </h2>
          <div className="text-content-mobile lg:text-content-desktop text-gray-700 leading-relaxed whitespace-pre-wrap">
            {project.description}
          </div>
        </div>
      )}

      {/* Section 4: Detailed Content */}
      {project.detail_content && (
        <div className="bg-gray-50 py-16 lg:py-24">
          <div className="container mx-auto px-4">
            <div
              className="text-content-mobile lg:text-content-desktop text-gray-700 leading-relaxed prose prose-sm max-w-none"
              dangerouslySetInnerHTML={{ __html: project.detail_content }}
            />
          </div>
        </div>
      )}

      {/* Lightbox */}
      {lightboxOpen && (
        <ImageLightbox
          images={allImages}
          initialIndex={selectedImageIndex}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </div>
  );
};

export default ProjectDetail;
