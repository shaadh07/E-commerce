const services = [
  {
    title: "FREE SHIPPING",
    description: "On orders above ₹999",
    icon: "↗",
  },
  {
    title: "EASY RETURNS",
    description: "Simple return process",
    icon: "↩",
  },
  {
    title: "SECURE PAYMENT",
    description: "Safe & protected checkout",
    icon: "◇",
  },
  {
    title: "CUSTOMER SUPPORT",
    description: "We're here to help",
    icon: "♡",
  },
];

export default function TrustSection() {
  return (
    <section className="bg-wogue-ivory px-5 py-14 md:px-8 md:py-16 lg:px-10">
      <div className="mx-auto grid max-w-[1440px] grid-cols-2 md:grid-cols-4">
        {services.map((service, index) => (
          <div
            key={service.title}
            className={`flex flex-col items-center px-4 py-6 text-center ${
              index !== 0 ? "border-l border-wogue-border" : ""
            }`}
          >
            <span className="mb-4 text-2xl text-wogue-gold">
              {service.icon}
            </span>

            <h3 className="text-xs font-semibold tracking-[0.12em] text-wogue-charcoal">
              {service.title}
            </h3>

            <p className="mt-2 text-xs text-wogue-gray md:text-sm">
              {service.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}