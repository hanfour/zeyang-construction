import React from 'react';
import { Helmet } from 'react-helmet-async';
import Hero from './components/Hero';
import AnimatedSections from './components/AnimatedSections';
import HeroSection from './components/HeroSection';
import HotProjects from './components/HotProjects';
// import HotCategories from './components/HotCategories';
// import FeaturedProjects from './components/FeaturedProjects';
// import Features from './components/Features';
// import CTA from './components/CTA';

const HomePage: React.FC = () => {
  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: '澤暘建設',
    url: 'https://zeyanggroup.com.tw',
    logo: 'https://zeyanggroup.com.tw/images/logo-icon-brand.svg',
    description: '澤暘建設致力於提供優質的建築品質與創新價值，從選地、規劃到完工，用心打造每一個家園。',
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Customer Service',
      availableLanguage: 'zh-TW'
    },
    sameAs: []
  };

  return (
    <>
      <Helmet>
        <title>澤暘建設 - 用心品質·創新價值</title>
        <meta name="description" content="建築的起點，從一磚一瓦開始，用心描繪出對未來的想像，從晨光灑落的餐桌，到深夜仍亮著的燈火，從家人間的歡聲笑語，到細水長流的溫馨，家的模樣，就是幸福的真實模樣" />
        <meta property="og:title" content="澤暘建設 - 用心品質·創新價值" />
        <meta property="og:description" content="建築的起點，從一磚一瓦開始，用心描繪出對未來的想像，從晨光灑落的餐桌，到深夜仍亮著的燈火，從家人間的歡聲笑語，到細水長流的溫馨，家的模樣，就是幸福的真實模樣" />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://zeyanggroup.com.tw/" />
        <meta property="og:image" content="https://zeyanggroup.com.tw/images/zeyang_ch.svg" />
        <link rel="canonical" href="https://zeyanggroup.com.tw/" />
        <script type="application/ld+json">
          {JSON.stringify(organizationSchema)}
        </script>
      </Helmet>
      <Hero />
      {/* 統一的動畫區塊：築夢、精工、永續、經典 */}
      <AnimatedSections />
      {/* Hero 區塊 - 獨立於動畫容器外 */}
      <HeroSection />
      {/* 熱銷個案輪播區塊 */}
      <HotProjects />
    </>
  );
};

export default HomePage;