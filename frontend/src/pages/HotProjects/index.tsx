import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Project } from '@/types';
import projectService from '@/services/project.service';
import { getImageUrl } from '@/utils/image';
import LoadingSpinner from '@/components/Common/LoadingSpinner';
import PageBanner from '@/components/Layout/PageBanner';
import MenuButton from '@/components/Layout/MenuButton';
import NavigationMenu from '@/components/Layout/NavigationMenu';
import { toast } from 'react-hot-toast';

const HotProjects: React.FC = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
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

  const bannerConfig = {
    logoSection: {
      iconSrc: "/images/logo-icon-brand.svg",
      iconAlt: "澤暘建設",
      subtitle: "HOT PROJECTS",
      title: "熱銷個案"
    },
    centralContent: {
      text: "澤暘建築雕琢的不只是生活\n更是一座城市的文化居所，是美學與工藝的時代之作"
    },
    backgroundImage: "/images/project/top-bn-project.jpg",
  };

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setLoading(true);
        const response = await projectService.getProjects({
          display_page: '熱銷個案',
          limit: 50,
          page: 1
        });

        if (response.success && response.data) {
          // API 返回 projects 而不是 items
          setProjects(response.data.projects || response.data.items || []);
        }
      } catch (error) {
        console.error('Error fetching hot projects:', error);
        toast.error('載入專案時發生錯誤');
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  const handleProjectClick = (project: Project) => {
    navigate(`/hot-projects/${project.slug || project.uuid}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>熱銷個案 - 澤暘建設</title>
        <meta name="description" content="澤暘建設精選熱銷專案展示，涵蓋住宅、商辦、公共工程等多樣化建案。探索澤暘用心品質、創新價值的建築作品。" />
        <meta property="og:title" content="熱銷個案 - 澤暘建設" />
        <meta property="og:description" content="澤暘建設精選熱銷專案展示，涵蓋住宅、商辦、公共工程等多樣化建案。探索澤暘用心品質、創新價值的建築作品。" />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://zeyanggroup.com.tw/hot-projects" />
        <link rel="canonical" href="https://zeyanggroup.com.tw/hot-projects" />
      </Helmet>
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

      {/* Projects List Section */}
      <section className="py-16 lg:py-24">
        <div className="container mx-auto px-4 lg:px-12 relative">
          {/* Section Title */}
          <div className="!hidden text-left relative lg:absolute top-0 left-0 pl-4 lg:pl-12 z-20 mb-16 lg:mb-0">
            <h2 className="text-gray-400 text-main-large-title-mobile lg:text-main-large-title-desktop font-thin">#HOT PROJECTS</h2>
          </div>

          {/* Projects Grid */}
          {projects.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-gray-500 text-lg">目前沒有熱銷個案</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-8">
              {projects.map((project) => (
                <div
                  key={project.id}
                  className="bg-white shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300 cursor-pointer group"
                  onClick={() => handleProjectClick(project)}
                >
                  {/* Project Image */}
                  <div className="relative h-64 bg-gray-200 overflow-hidden">
                    {project.main_image?.file_path ? (
                      <img
                        src={getImageUrl(project.main_image.file_path)}
                        alt={project.title || project.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          e.currentTarget.src = '/images/placeholder.jpg';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        <svg className="w-20 h-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    )}
                    {project.status === 'on_sale' && (
                      <div className="absolute top-4 right-4 bg-red-500 text-white px-3 py-1 rounded-full text-content-mobile lg:text-content-desktop font-semibold">
                        熱銷中
                      </div>
                    )}
                  </div>

                  {/* Project Info */}
                  <div className="p-6">
                    <div className="">
                      <h3 className="text-sub-title-mobile lg:text-sub-title-desktop font-bold text-gray-900 mb-2">{project.title || project.name}</h3>
                      {project.year && (
                        <div className='flex justify-start items-center gap-2'>/<span className='text-gray-500 text-content-mobile lg:text-content-desktop'>{project.year}</span></div>
                      )}
                    </div>
                    
                    {project.location && (
                      <div className="flex items-center text-gray-600 mb-2">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span className="text-content-mobile lg:text-content-desktop">{project.location}</span>
                      </div>
                    )}

                    {project.base_address && (
                      <p className="text-gray-500 text-content-mobile lg:text-content-desktop mb-4">{project.base_address}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      </div>
    </>
  );
};

export default HotProjects;