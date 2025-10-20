import React from "react";

import SecaoNoticias from "../components/SecaoNoticias";
import PartnersSection from "../components/PartnersSection";
import SobreSection from "../components/SobreSection";

const Home: React.FC = () => {
  return (
    <div>
      {/* Seção Sobre */}
      <SobreSection videoUrl="https://www.youtube.com/embed/VIDEO_ID" />

      {/* Notícias */}
      <div>
        <SecaoNoticias />
      </div>

      {/* Parceiros */}
      <div>
        <PartnersSection />
      </div>
    </div>
  );
};

export default Home;
