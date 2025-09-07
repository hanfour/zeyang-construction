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
  return (
    <>
      <Helmet>
        <title>澤暘建設 - 用心品質·創新價值</title>
        <meta name="description" content="建築的起點，從一磚一瓦開始，用心描繪出對未來的想像，從晨光灑落的餐桌，到深夜仍亮著的燈火，從家人間的歡聲笑語，到細水長流的溫馨，家的模樣，就是幸福的真實模樣" />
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