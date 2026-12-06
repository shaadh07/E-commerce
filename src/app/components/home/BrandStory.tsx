
import Image from "next/image";

export default function BrandStory() {
  return (
    <section className="bg-wogue-ivory px-5 py-16 md:px-8 md:py-20 lg:px-10">
      <div className="mx-auto grid max-w-[1440px] items-center gap-10 md:grid-cols-2 md:gap-16">
        {/* Image */}
        <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] bg-wogue-white">
          <Image
            src="/images/BS.jpg"
            alt="Wogue fashion and lifestyle"
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
          />
        </div>

        {/* Content */}
        <div className="max-w-xl">
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.25em] text-wogue-gray">
            The Wogue Story
          </p>

          <h2 className="font-serif text-3xl leading-tight text-wogue-charcoal md:text-4xl lg:text-5xl">
            Style that feels effortless.
          </h2>

          <p className="mt-6 text-sm leading-7 text-wogue-gray md:text-base">
            Wogue brings together timeless design, modern silhouettes, and
            considered details to create fashion that feels refined yet easy
            to wear.
          </p>

          <p className="mt-4 text-sm leading-7 text-wogue-gray md:text-base">
            From everyday essentials to elevated evening pieces, every
            collection is designed to become part of your personal style.
          </p>

          <a
            href="#"
            className="mt-8 inline-flex rounded-[4px] bg-wogue-black px-7 py-3 text-sm font-medium text-wogue-white transition-colors duration-200 hover:bg-wogue-gold hover:text-wogue-black"
          >
            DISCOVER WOGUE →
          </a>
        </div>
      </div>
    </section>
  );
}
