import Link from "next/link";
import {
  FaInstagram,
  FaFacebookF,
  FaYoutube,
  FaXTwitter,
} from "react-icons/fa6";

import {
  ShieldCheck,
  Truck,
  Headphones,
  Banknote,
} from "lucide-react";

const shopLinks = [
  { label: "Men's Collection", href: "/men/t-shirts" },
  { label: "Women's Collection", href: "/women/tops" },
  { label: "New Arrivals", href: "/#featured" },
  { label: "My Wishlist", href: "/wishlist" },
];

const helpLinks = [
  { label: "Contact Us", href: "#" },
  { label: "Track Your Order", href: "/order" },
  { label: "Shipping & Delivery", href: "#" },
  { label: "Cancellation & Returns", href: "#" },
  { label: "Payment Methods", href: "#" },
  { label: "Size Guide", href: "#" },
  { label: "FAQs", href: "#" },
];

const aboutLinks = [
  { label: "About Wogue", href: "/#story" },
  { label: "Our Story", href: "/#story" },
  { label: "Careers", href: "#" },
  { label: "Corporate Information", href: "#" },
];

const policyLinks = [
  { label: "Privacy Policy", href: "#" },
  { label: "Terms & Conditions", href: "#" },
  { label: "Return & Refund Policy", href: "#" },
  { label: "Account Security", href: "/account" },
  { label: "Grievance Redressal", href: "#" },
  { label: "Sitemap", href: "#" },
];

const services = [
  {
    icon: ShieldCheck,
    title: "Secure Checkout",
    description: "Shop with confidence",
  },
  {
    icon: Truck,
    title: "Delivery Support",
    description: "Track your Wogue orders",
  },
  {
    icon: Headphones,
    title: "Customer Care",
    description: "Here to assist you",
  },
];

const socialLinks = [
  { label: "Instagram", icon: FaInstagram, href: "#" },
  { label: "Facebook", icon: FaFacebookF, href: "#" },
  { label: "YouTube", icon: FaYoutube, href: "#" },
  { label: "X", icon: FaXTwitter, href: "#" },
];

type FooterLink = {
  label: string;
  href: string;
};

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: FooterLink[];
}) {
  return (
    <div>
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-wogue-gold">
        {title}
      </h3>

      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={link.label}>
            {link.href === "#" ? (
              <span className="text-xs text-white/60">
                {link.label}
              </span>
            ) : (
              <Link
                href={link.href}
                className="text-xs text-white/75 transition-colors duration-200 hover:text-wogue-gold"
              >
                {link.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Footer() {
  return (
    <footer className="bg-wogue-black text-wogue-white">
      <div className="mx-auto max-w-[1600px] px-5 md:px-8 lg:px-10">

    

        {/* Main Footer */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 py-9 md:grid-cols-3 lg:grid-cols-[1fr_1.2fr_1.2fr_1fr_1.5fr] lg:gap-8">

          {/* Shop */}
          <FooterColumn
            title="Explore Wogue"
            links={shopLinks}
          />

          {/* Customer Care */}
          <FooterColumn
            title="Customer Care"
            links={helpLinks}
          />

          {/* Consumer Policies */}
          <FooterColumn
            title="Information"
            links={policyLinks}
          />

          {/* About */}
          <FooterColumn
            title="About Us"
            links={aboutLinks}
          />

          {/* Contact Information */}
          <div className="col-span-2 border-t border-white/10 pt-6 md:col-span-1 md:border-t-0 md:pt-0 lg:border-l lg:pl-7">

            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-wogue-gold">
              Get in Touch
            </h3>

            {/* Customer Support */}
            <div className="mt-4">

              <p className="text-xs font-medium text-white/90">
                Customer Support
              </p>

              <div className="mt-2 space-y-1.5 text-xs leading-5 text-white/60">
                <p>Email: To be updated</p>
                <p>Phone: To be updated</p>
              </div>

            </div>

            {/* Registered Office */}
            <div className="mt-5">

              <p className="text-xs font-medium text-white/90">
                Registered Office
              </p>

              <address className="mt-2 text-xs not-italic leading-5 text-white/60">
                Wogue
                <br />
                Business address to be updated.
                <br />
                India
              </address>

            </div>

            {/* Social Media */}
            <div className="mt-5">

              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-wogue-gold">
                Follow Us
              </p>

              <div className="mt-3 flex items-center gap-3">
                {socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    aria-label={social.label}
                    className="flex size-8 items-center justify-center rounded-[4px] border border-[#C8A46A]/30 text-[#C8A46A] transition-all duration-200 hover:border-[#C8A46A] hover:bg-[#C8A46A] hover:text-[#111111]"
                  >
                    <social.icon size={16} />
                  </a>
                ))}
              </div>

            </div>

          </div>
        </div>

        {/* Brand Section */}
        <div className="flex flex-col items-center border-b border-white/10 py-4 text-center">

          <Link
            href="/"
            className="font-serif text-4xl tracking-[0.20em] text-wogue-gold md:text-5xl"
          >
            WOGUE
          </Link>

          <p className="mt-3 text-[10px] font-medium uppercase tracking-[0.25em] text-white/60">
            Timeless Style. Everyday Elegance.
          </p>


        </div>


        {/* Service Highlights */}
        <div className="grid grid-cols-1 gap-6 border-y border-white/10 py-6 sm:grid-cols-3">

          {services.map((service) => (
            <div
              key={service.title}
              className="flex items-center justify-center gap-3"
            >
              <service.icon
                size={23}
                strokeWidth={1.4}
                className="shrink-0 text-wogue-gold"
              />

              <div>
                <p className="text-xs font-medium text-white/90">
                  {service.title}
                </p>

                <p className="mt-1 text-[10px] text-white/50">
                  {service.description}
                </p>
              </div>
            </div>
          ))}

        </div>

        {/* Bottom Footer */}
        <div className="flex flex-col items-center justify-between gap-4 py-5 text-[11px] text-white/50 md:flex-row">

          {/* Copyright */}
          <p>© 2026 Wogue. All rights reserved.</p>

          {/* Quick Links */}
          <div className="flex flex-wrap items-center justify-center gap-5">

            <Link
              href="/account"
              className="transition-colors duration-200 hover:text-wogue-gold"
            >
              My Account
            </Link>

            <Link
              href="/order"
              className="transition-colors duration-200 hover:text-wogue-gold"
            >
              My Orders
            </Link>

            <Link
              href="/cart"
              className="transition-colors duration-200 hover:text-wogue-gold"
            >
              Shopping Bag
            </Link>

          </div>

          {/* Payment Methods */}
          <div className="flex items-center gap-2">

            <Banknote
              size={16}
              strokeWidth={1.5}
              className="text-wogue-gold"
            />

            <span className="rounded-[3px] border border-white/15 px-2.5 py-1 text-[9px] font-medium uppercase tracking-wider text-white/70">
              Cash on Delivery
            </span>

          </div>

        </div>

      </div>
    </footer>
  );
}