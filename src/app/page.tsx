import Hero from "@/app/components/home/Hero";
import FeaturedPicks from "@/app/components/home/FeaturedPicks";
import BrandStory from "@/app/components/home/BrandStory";
import TrustSection from "@/app/components/home/TrustSection";
import SectionNavigator from "@/app/components/layout/SectionNavigator";

export default function Home() {
  return (
    <>
      <main>
        <section id="hero">
          <Hero />
        </section>

        <section id="featured">
          <FeaturedPicks />
        </section>

        <section id="story">
          <BrandStory />
        </section>

        <section id="trust">
          <TrustSection />
        </section>
      </main>

      <SectionNavigator />
    </>
  );
}