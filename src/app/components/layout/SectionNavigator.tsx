"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

const sections = [
  "hero",
  "featured",
  "story",
  "trust",
];

export default function SectionNavigator() {
  const [currentSection, setCurrentSection] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition =
        window.scrollY + window.innerHeight * 0.4;

      let activeIndex = 0;

      sections.forEach((sectionId, index) => {
        const section =
          document.getElementById(sectionId);

        if (
          section &&
          section.offsetTop <= scrollPosition
        ) {
          activeIndex = index;
        }
      });

      setCurrentSection(activeIndex);
    };

    handleScroll();

    window.addEventListener(
      "scroll",
      handleScroll,
      { passive: true }
    );

    return () => {
      window.removeEventListener(
        "scroll",
        handleScroll
      );
    };
  }, []);

  const goToSection = (index: number) => {
    const section =
      document.getElementById(sections[index]);

    if (!section) return;

    section.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const goUp = () => {
    if (currentSection > 0) {
      goToSection(currentSection - 1);
    }
  };

  const goDown = () => {
    if (currentSection < sections.length - 1) {
      goToSection(currentSection + 1);
    }
  };

  return (
    <div className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-2 md:flex">

      {/* Up */}
      <button
        type="button"
        aria-label="Previous section"
        onClick={goUp}
        disabled={currentSection === 0}
        className={`flex h-10 w-10 items-center justify-center rounded-full border border-wogue-border bg-wogue-white text-wogue-charcoal shadow-sm transition-all duration-200 ${
          currentSection === 0
            ? "cursor-not-allowed opacity-30"
            : "hover:border-wogue-gold hover:bg-wogue-gold hover:text-wogue-black"
        }`}
      >
        <ChevronUp
          size={20}
          strokeWidth={2}
        />
      </button>

      {/* Section Indicator */}
      <div className="flex flex-col items-center gap-1.5 py-1">
        {sections.map((section, index) => (
          <button
            key={section}
            type="button"
            aria-label={`Go to ${section} section`}
            onClick={() => goToSection(index)}
            className={`rounded-full transition-all duration-300 ${
              index === currentSection
                ? "h-5 w-1.5 bg-wogue-black"
                : "h-1.5 w-1.5 bg-wogue-border hover:bg-wogue-gold"
            }`}
          />
        ))}
      </div>

      {/* Down */}
      <button
        type="button"
        aria-label="Next section"
        onClick={goDown}
        disabled={
          currentSection ===
          sections.length - 1
        }
        className={`flex h-10 w-10 items-center justify-center rounded-full border border-wogue-border bg-wogue-white text-wogue-charcoal shadow-sm transition-all duration-200 ${
          currentSection ===
          sections.length - 1
            ? "cursor-not-allowed opacity-30"
            : "hover:border-wogue-gold hover:bg-wogue-gold hover:text-wogue-black"
        }`}
      >
        <ChevronDown
          size={20}
          strokeWidth={2}
        />
      </button>
    </div>
  );
}