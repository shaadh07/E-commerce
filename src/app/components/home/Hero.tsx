import Image from "next/image";
import Link from "next/link";

export default function Hero() {
  return (
    <section className="relative h-[calc(100svh_-_59px_-_env(safe-area-inset-bottom))] min-h-[480px] w-full overflow-hidden bg-wogue-charcoal lg:h-[650px]">
      <Image src="/images/hero.png" alt="Wogue men's and women's fashion collection" fill priority sizes="100vw" className="object-cover object-center" />
      <Image src="/images/hero-mobile.png" alt="Wogue mobile fashion collection" fill loading="eager" sizes="(max-width: 1023px) 100vw, 1px" className="object-cover object-center lg:hidden" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/65 lg:bg-none lg:bg-black/25" />
      <div className="relative z-10 flex h-full items-end justify-center px-6 pb-10 text-center lg:items-center lg:pb-0">
        <div className="max-w-2xl text-wogue-white">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.25em] lg:mb-4">Wogue</p>
          <h1 className="font-serif text-4xl leading-tight sm:text-5xl lg:text-7xl">Timeless Style</h1>
          <p className="mx-auto mt-3 max-w-lg text-xs leading-6 text-white/90 lg:mt-5 lg:text-base">Modern essentials for a more effortless you.</p>
          <Link href="/#featured" className="mt-6 inline-flex border-b border-white/70 px-1 pb-3 text-xs font-medium uppercase tracking-[0.2em] text-white transition-colors hover:text-wogue-gold lg:mt-8 lg:rounded-[4px] lg:border-0 lg:bg-wogue-white lg:px-7 lg:py-3 lg:text-sm lg:tracking-normal lg:text-wogue-black lg:hover:bg-wogue-gold lg:hover:text-wogue-black">
            SHOP NEW ARRIVALS <span className="ml-2">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
