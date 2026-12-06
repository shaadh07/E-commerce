"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";
import {
  Check,
  ChevronDown,
  Heart,
  Home,
  LayoutGrid,
  MapPin,
  Package,
  Plus,
  Minus,
  ChevronRight,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
  LogOut,
} from "lucide-react";
import DeliveryLocation, { openDeliveryLocation, useDeliverySelection } from "@/app/components/layout/DeliveryLocation";
import PhoneAuthModal from "@/components/PhoneAuthModal";
import { supabase } from "@/lib/supabase";

const popularSearches = [
  "Linen Shirts",
  "Oversized Shirts",
  "Trousers",
  "Dresses",
];

type CartItem = {
  id: number;
  quantity: number;
};

type MegaMenu = "men" | "women" | null;

const menCategories = [
  { label: "T-Shirts", href: "/men/t-shirts" },
  { label: "Shirts", href: "/men/shirts" },
  { label: "Pants", href: "/men/pants" },
  { label: "Jeans", href: "/men/jeans" },
];

const womenCategories = [
  { label: "Tops", href: "/women/tops" },
  { label: "Skirts", href: "/women/skirts" },
  { label: "Churidar", href: "/women/churidar" },
  { label: "Gown", href: "/women/gown" },
  
];

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [drawerSections, setDrawerSections] = useState<string[]>([]);
  const transparent = pathname === "/" && !scrolled && !mobileSearchOpen;
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 32);
    window.addEventListener("scroll", update, { passive: true });
    const frame = requestAnimationFrame(update);
    return () => { window.removeEventListener("scroll", update); cancelAnimationFrame(frame); };
  }, []);
  const delivery = useDeliverySelection();
  const deliveryName = "name" in delivery && typeof delivery.name === "string" ? delivery.name : "";
  const mobileSearchRef = useRef<HTMLDivElement>(null);

  const [searchFocused, setSearchFocused] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [accountOpen, setAccountOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeMegaMenu, setActiveMegaMenu] = useState<MegaMenu>(null);

  const [wishlistCount, setWishlistCount] = useState(0);
  const [cartCount, setCartCount] = useState(0);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [loginToast, setLoginToast] = useState(false);

  const [currentUserName, setCurrentUserName] = useState<string | null>(null);
  const [currentScreenName, setCurrentScreenName] = useState<string | null>(
    null
  );
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null);

  const [authLoading, setAuthLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  const megaMenuCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const loginToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (loginToastTimer.current) {
        clearTimeout(loginToastTimer.current);
      }
    };
  }, []);

  function showLoginToast() {
    if (loginToastTimer.current) {
      clearTimeout(loginToastTimer.current);
    }

    setLoginToast(true);

    loginToastTimer.current = setTimeout(() => {
      setLoginToast(false);
      loginToastTimer.current = null;
    }, 2000);
  }

  const filteredSearches = popularSearches.filter((item) =>
    item.toLowerCase().includes(searchQuery.toLowerCase())
  );

  function openAuthModal() {
    setAccountOpen(false);
    setMenuOpen(false);
    setAuthModalOpen(true);
  }

  function goToSearch(query: string) {
    const value = query.trim();
    if (!value) return;

    setSearchFocused(false);
    setMobileSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(value)}`);
  }

  // Keep account details synchronized with Supabase.
  useEffect(() => {
    let active = true;

    async function loadScreenName(userId: string) {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("screen_name")
          .eq("id", userId)
          .maybeSingle();

        if (!active) return;

        if (error) {
          console.error("Unable to load screen name:", error.message);
          setCurrentScreenName(null);
          return;
        }

        setCurrentScreenName(
          typeof data?.screen_name === "string" && data.screen_name.trim()
            ? data.screen_name.trim()
            : null
        );
      } catch (error) {
        if (active) {
          console.error("Unable to load screen name:", error);
          setCurrentScreenName(null);
        }
      }
    }

    function updateUser(user: {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
    } | null) {
      if (!user) {
        setCurrentUserName(null);
        setCurrentScreenName(null);
        setCurrentUserEmail(null);
        return;
      }

      const metadata = user.user_metadata ?? {};

      const metadataName =
        typeof metadata.full_name === "string"
          ? metadata.full_name
          : typeof metadata.name === "string"
            ? metadata.name
            : null;

      setCurrentUserName(
        metadataName || user.email?.split("@")[0] || "My Account"
      );

      setCurrentUserEmail(user.email ?? null);
      void loadScreenName(user.id);
    }

    async function loadCurrentUser() {
      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (!active) return;

        if (error || !session?.user) {
          setCurrentUserName(null);
          setCurrentScreenName(null);
          setCurrentUserEmail(null);
          return;
        }

        updateUser(session.user);
      } catch (error) {
        if (active) {
          console.error("Unable to load signed-in user:", error);
          setCurrentUserName(null);
          setCurrentScreenName(null);
          setCurrentUserEmail(null);
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    void loadCurrentUser();

    const refreshScreenName = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (active && session?.user) {
        await loadScreenName(session.user.id);
      }
    };

    window.addEventListener(
      "wogue-screen-name-updated",
      refreshScreenName
    );

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (event === "SIGNED_OUT" || !session?.user) {
        updateUser(null);
      } else {
        updateUser(session.user);
      }

      setAuthLoading(false);
    });

    return () => {
      active = false;
      window.removeEventListener(
        "wogue-screen-name-updated",
        refreshScreenName
      );
      subscription.unsubscribe();
    };
  }, []);

  async function handleHeaderSignOut() {
    if (signingOut) return;

    setSigningOut(true);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error("Sign out failed:", error.message);
        window.alert("Unable to sign out. Please try again.");
        return;
      }

      setCurrentUserName(null);
      setCurrentScreenName(null);
      setCurrentUserEmail(null);
      setAccountOpen(false);
      setMenuOpen(false);
      setAuthModalOpen(false);

      router.push("/");
    } catch (error) {
      console.error("Sign out failed:", error);
      window.alert("Unable to sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  // Keep cart and wishlist counts updated.
  useEffect(() => {
    const updateCounts = () => {
      try {
        const wishlist = JSON.parse(
          localStorage.getItem("wogue-wishlist") || "[]"
        );

        setWishlistCount(Array.isArray(wishlist) ? wishlist.length : 0);
      } catch {
        setWishlistCount(0);
      }

      try {
        const cart: CartItem[] = JSON.parse(
          localStorage.getItem("wogue-cart") || "[]"
        );

        setCartCount(
          Array.isArray(cart)
            ? cart.reduce(
                (total, item) => total + (Number(item.quantity) || 0),
                0
              )
            : 0
        );
      } catch {
        setCartCount(0);
      }
    };

    updateCounts();

    window.addEventListener("storage", updateCounts);
    window.addEventListener("wogue-wishlist-updated", updateCounts);
    window.addEventListener("wogue-cart-updated", updateCounts);

    return () => {
      window.removeEventListener("storage", updateCounts);
      window.removeEventListener("wogue-wishlist-updated", updateCounts);
      window.removeEventListener("wogue-cart-updated", updateCounts);
    };
  }, []);

  // Close search and account menus when clicking outside.
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;

      if (searchRef.current && !searchRef.current.contains(target) && !mobileSearchRef.current?.contains(target)) {
        setSearchFocused(false);
      }

      if (accountRef.current && !accountRef.current.contains(target)) {
        setAccountOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (megaMenuCloseTimer.current) {
        clearTimeout(megaMenuCloseTimer.current);
      }
    };
  }, []);

  function openMegaMenu(menu: Exclude<MegaMenu, null>) {
    if (megaMenuCloseTimer.current) {
      clearTimeout(megaMenuCloseTimer.current);
    }

    setActiveMegaMenu(menu);
    setAccountOpen(false);
  }

  function scheduleMegaMenuClose() {
    if (megaMenuCloseTimer.current) {
      clearTimeout(megaMenuCloseTimer.current);
    }

    megaMenuCloseTimer.current = setTimeout(() => {
      setActiveMegaMenu(null);
    }, 220);
  }

  function keepMegaMenuOpen() {
    if (megaMenuCloseTimer.current) {
      clearTimeout(megaMenuCloseTimer.current);
    }
  }

  function closeMegaMenu() {
    if (megaMenuCloseTimer.current) {
      clearTimeout(megaMenuCloseTimer.current);
    }

    setActiveMegaMenu(null);
  }

  function renderMegaMenu(menu: Exclude<MegaMenu, null>) {
    const isActive = activeMegaMenu === menu;
    const categories = menu === "men" ? menCategories : womenCategories;

    return (
      <div
            className={`absolute left-0 top-[calc(100%+10px)] z-[75] hidden w-[min(720px,90vw)] origin-top-left rounded-lg border border-wogue-border bg-wogue-white text-wogue-charcoal transition-[opacity,transform,visibility] duration-200 ease-out lg:block ${           isActive
            ? "visible translate-y-0 scale-100 opacity-100 shadow-[0_8px_24px_rgba(0,0,0,0.16)]"
            : "invisible pointer-events-none -translate-y-1 scale-[0.98] opacity-0"
        }`}
        onMouseEnter={keepMegaMenuOpen}
        onMouseLeave={scheduleMegaMenuClose}
      >
        <div className="grid grid-cols-2 gap-8 px-7 py-6">
          <div>
            <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-wogue-gold">
              {menu === "men" ? "Shop Men" : "Shop Women"}
            </p>

            <div className="space-y-1">
              {categories.map((category) => (
                <Link
                  key={category.href}
                  href={category.href}
                  onClick={closeMegaMenu}
                  className="block rounded-sm px-2 py-2 text-[13px] transition-colors duration-150 hover:bg-wogue-ivory hover:text-wogue-gold"
                >
                  {category.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-center border-l border-wogue-border pl-7">
            <p className="text-[10px] uppercase tracking-[0.2em] text-wogue-gold">
              The Wogue Edit
            </p>

            <h3 className="mt-3 font-serif text-2xl leading-tight">
              {menu === "men"
                ? "Everyday, elevated."
                : "Find your own style."}
            </h3>

            <p className="mt-3 text-xs leading-6 text-wogue-gray">
              Discover considered essentials, modern fits, and timeless
              wardrobe pieces.
            </p>

            <Link
              href={menu === "men" ? "/men" : "/women"}
              onClick={closeMegaMenu}
              className="mt-5 inline-flex w-fit border-b border-wogue-gold pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors duration-200 hover:text-wogue-gold"
            >
              Explore collection →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navigationLinkClass = (menu: "men" | "women") =>
    `relative inline-flex h-full items-center gap-1 text-[13px] font-semibold tracking-[0.06em] transition-colors duration-200 after:absolute after:bottom-0 after:left-0 after:h-[3px] after:w-full after:origin-left after:bg-wogue-gold after:transition-transform after:duration-200 ${
      activeMegaMenu === menu
        ? "text-wogue-gold after:scale-x-100"
        : "text-wogue-charcoal after:scale-x-0 hover:text-wogue-gold hover:after:scale-x-100"
    }`;

  return (
    <>
      <header className={`top-0 z-50 w-full border-b transition-colors duration-300 motion-reduce:transition-none lg:sticky lg:border-wogue-border lg:bg-wogue-white lg:text-wogue-charcoal ${pathname === "/" ? "fixed" : "sticky"} ${transparent ? "border-transparent bg-transparent text-white" : "border-wogue-border bg-wogue-white text-wogue-charcoal"}`}>
        <div className="mx-auto grid max-w-[1440px] grid-cols-[36px_36px_1fr_44px] items-center px-3 lg:flex lg:h-[75px] lg:px-10">
          {/* Mobile menu button */}
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setMenuOpen(true)}
            className="flex h-14 items-center justify-start transition-colors hover:text-wogue-gold lg:hidden"
          >
            <Menu size={23} strokeWidth={2} />
          </button>

          <button type="button" aria-label="Search" aria-expanded={mobileSearchOpen}
            onClick={() => { setMobileSearchOpen(value => !value); setSearchFocused(true); }}
            className="flex h-14 items-center justify-start lg:hidden"><Search size={20} strokeWidth={1.7} /></button>
          {/* Logo */}
          <Link href="/" aria-label="Wogue home" className="justify-self-center shrink-0">
            <Image
            src="/images/Logo.png"
            alt="WOGUE"
            width={120}
            height={48}
            priority
            style={{ width: "auto", height: "auto" }}
            className={`h-auto w-[105px] md:w-[120px] object-contain ${transparent ? "brightness-0 invert lg:filter-none" : ""}`}
/>
          </Link>

          <Link href="/cart" aria-label="Shopping bag" className="relative flex h-12 items-center justify-end lg:hidden">
            <ShoppingBag size={21} />
            {cartCount > 0 && <span className="absolute right-[-4px] top-1 rounded-full bg-wogue-black px-1.5 text-[9px] text-white">{cartCount > 99 ? "99+" : cartCount}</span>}
          </Link>

          {/* Desktop navigation */}
          <nav className="ml-10 hidden h-full items-center gap-5 lg:flex">
            <div
              className="relative flex h-full items-center"
              onMouseEnter={() => openMegaMenu("men")}
              onMouseLeave={scheduleMegaMenuClose}
            >
              <Link
                href="/"
                aria-haspopup="true"
                aria-expanded={activeMegaMenu === "men"}
                className={navigationLinkClass("men")}
              >
                MEN
                <ChevronDown
                  size={13}
                  className={`transition-transform duration-200 ${
                    activeMegaMenu === "men" ? "rotate-180" : ""
                  }`}
                />
              </Link>

              {renderMegaMenu("men")}
            </div>

            <div
              className="relative flex h-full items-center"
              onMouseEnter={() => openMegaMenu("women")}
              onMouseLeave={scheduleMegaMenuClose}
            >
              <Link
                href="/"
                aria-haspopup="true"
                aria-expanded={activeMegaMenu === "women"}
                className={navigationLinkClass("women")}
              >
                WOMEN
                <ChevronDown
                  size={13}
                  className={`transition-transform duration-200 ${
                    activeMegaMenu === "women" ? "rotate-180" : ""
                  }`}
                />
              </Link>

              {renderMegaMenu("women")}
            </div>
          </nav>

          {/* Right-side actions */}
          <div className="contents lg:ml-auto lg:flex lg:items-center lg:gap-1">
            <div className="contents lg:block">
              <div className="contents lg:block [&>button]:hidden lg:[&>button]:flex"><DeliveryLocation /></div>
            </div>
            {/* Desktop search */}
            <div ref={searchRef} className="relative hidden lg:block">
              <div
                className={`flex h-10 w-[180px] items-center rounded-[4px] border bg-wogue-white transition-colors duration-200 xl:w-[300px] ${
                  searchFocused
                    ? "border-wogue-gold"
                    : "border-wogue-border"
                }`}
              >
                <Search
                  size={19}
                  strokeWidth={2}
                  className="ml-3 shrink-0 text-wogue-gray"
                />

                <input
                  type="text"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") goToSearch(searchQuery);
                  }}
                  placeholder="Search for products"
                  className="h-full w-full bg-transparent px-3 text-sm text-wogue-charcoal outline-none placeholder:text-wogue-gray"
                />

                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery("")}
                    className="mr-3 text-wogue-gray transition-colors hover:text-wogue-charcoal"
                  >
                    <X size={17} strokeWidth={2} />
                  </button>
                )}
              </div>

              {searchFocused && (
                <div className="absolute left-0 right-0 top-[46px] overflow-hidden rounded-[4px] border border-wogue-border bg-wogue-white shadow-[0_8px_20px_rgba(0,0,0,0.08)]">
                  <div className="px-3 py-2.5">
                    <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-wogue-gray">
                      Popular Searches
                    </p>
                  </div>

                  {filteredSearches.length > 0 ? (
                    <div className="border-t border-wogue-border">
                      {filteredSearches.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => {
                            setSearchQuery(item);
                            goToSearch(item);
                          }}
                          className="flex w-full items-center px-3 py-2.5 text-left text-sm text-wogue-charcoal transition-colors hover:bg-wogue-ivory"
                        >
                          <Search
                            size={14}
                            strokeWidth={2}
                            className="mr-2.5 text-wogue-gray"
                          />
                          {item}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="border-t border-wogue-border px-3 py-4 text-sm text-wogue-gray">
                      No suggestions found.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Wishlist */}
            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative hidden min-w-[58px] flex-col items-center justify-center text-wogue-charcoal transition-colors duration-200 hover:text-wogue-gold lg:flex"
            >
              <div className="relative">
                <Heart size={21} strokeWidth={2} />

                {wishlistCount > 0 && (
                  <span className="absolute -right-3 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-wogue-black px-1 text-[10px] font-semibold leading-none text-wogue-white">
                    {wishlistCount > 99 ? "99+" : wishlistCount}
                  </span>
                )}
              </div>
            </Link>

            {/* Shopping bag */}
            <button
              type="button"
              aria-label="Open shopping bag"
              onClick={() => {
                closeMegaMenu();
                router.push("/cart");
              }}
              className="relative hidden min-w-[58px] flex-col items-center justify-center text-wogue-charcoal transition-colors duration-200 hover:text-wogue-gold lg:flex"
            >
              <div className="relative">
                <ShoppingBag size={21} strokeWidth={2} />

                {cartCount > 0 && (
                  <span className="absolute -right-3 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-wogue-black px-1 text-[10px] font-semibold leading-none text-wogue-white">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </div>

              
            </button>

            {/* Compact profile hover dropdown */}
            <div
              ref={accountRef}
              className="relative hidden lg:block"
              onMouseEnter={() => {
                closeMegaMenu();
                setAccountOpen(true);
              }}
            >
              <button
                type="button"
                aria-label="Account"
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen((current) => !current)}
                className="flex min-w-[58px] flex-col items-center justify-center text-wogue-charcoal transition-colors duration-200 hover:text-wogue-gold"
              >
                <User size={21} strokeWidth={2} />
                
              </button>

              {accountOpen && (
                <div
                  className="absolute right-0 top-[58px] z-[80] w-[220px] overflow-hidden rounded-[4px] border border-wogue-border bg-wogue-white shadow-[0_8px_20px_rgba(0,0,0,0.08)]"
                  onMouseEnter={() => setAccountOpen(true)}
                  onMouseLeave={() => setAccountOpen(false)}
                >
                  <div className="border-b border-wogue-border px-3 py-3">
                    <p className="truncate text-xs font-medium text-wogue-charcoal">
                      {authLoading
                        ? "Loading account..."
                        : currentUserName
                          ? `Welcome, ${currentScreenName || currentUserName}`
                          : "Welcome to Wogue"}
                    </p>

                    <p className="mt-1 break-all text-[10px] leading-4 text-wogue-gray">
                      {currentUserEmail ||
                        (authLoading
                          ? "Checking sign-in..."
                          : "Sign in to access your account.")}
                    </p>
                  </div>

                  <div className="p-1.5">
                    <Link
                      href="/account"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-[3px] px-2.5 py-2 text-xs text-wogue-charcoal transition-colors hover:bg-wogue-ivory"
                    >
                      My Account
                    </Link>

                    <Link
                      href="/order"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-[3px] px-2.5 py-2 text-xs text-wogue-charcoal transition-colors hover:bg-wogue-ivory"
                    >
                      My Orders
                    </Link>

                    <Link
                      href="/wishlist"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-[3px] px-2.5 py-2 text-xs text-wogue-charcoal transition-colors hover:bg-wogue-ivory"
                    >
                      My Wishlist
                    </Link>
                  </div>

                  <div className="border-t border-wogue-border p-2">
                    {currentUserName ? (
                      <button
                        type="button"
                        disabled={signingOut}
                        onClick={handleHeaderSignOut}
                        className="flex w-full items-center justify-center gap-2 rounded-[3px] bg-wogue-black px-3 py-2.5 text-xs font-medium tracking-[0.08em] text-white transition-colors duration-200 hover:bg-wogue-gold hover:text-wogue-black disabled:opacity-50"
                      >
                        <LogOut size={13} />
                        {signingOut ? "SIGNING OUT..." : "SIGN OUT"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={openAuthModal}
                        className="block w-full rounded-[3px] bg-wogue-black px-3 py-2.5 text-center text-xs font-medium tracking-[0.08em] text-white transition-colors duration-200 hover:bg-wogue-gold hover:text-wogue-black"
                      >
                        SIGN IN / JOIN
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Mobile search panel */}
          <div ref={mobileSearchRef} className={`relative col-span-4 row-start-2 pb-2 lg:hidden ${mobileSearchOpen ? "block" : "hidden"}`}>
              <div className="flex h-10 items-center rounded-[4px] border border-wogue-border bg-wogue-white">
                <button type="button" aria-label="Submit search" onClick={() => goToSearch(searchQuery)} className="ml-3 shrink-0 text-wogue-gray"><Search size={19} strokeWidth={2} /></button>

                <input
                  type="text"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") goToSearch(searchQuery);
                  }}
                  onFocus={() => setSearchFocused(true)}
                  placeholder="Search for products"
                  className="h-full w-full bg-transparent px-3 text-sm text-wogue-charcoal outline-none placeholder:text-wogue-gray"
                />

                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchFocused(false);
                    setSearchQuery("");
                    setMobileSearchOpen(false);
                  }}
                  className="mr-3 text-wogue-gray"
                >
                  <X size={18} strokeWidth={2} />
                </button>
              </div>

              {searchFocused && searchQuery && filteredSearches.length > 0 && (
                <div className="absolute inset-x-0 top-full z-[60] overflow-hidden rounded-[4px] border border-wogue-border bg-wogue-white shadow-sm">
                  {filteredSearches.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        setSearchQuery(item);
                        goToSearch(item);
                      }}
                      className="flex w-full items-center px-4 py-3 text-left text-sm text-wogue-charcoal transition-colors hover:bg-wogue-ivory"
                    >
                      <Search
                        size={15}
                        strokeWidth={2}
                        className="mr-3 text-wogue-gray"
                      />
                      {item}
                    </button>
                  ))}
                </div>
              )}
            </div>
        </div>
      </header>

      {/* Mobile bottom navigation */}
      <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-wogue-border bg-wogue-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {[
          { label: "Home", href: "/", icon: Home, count: 0, active: pathname === "/" },
          { label: "Categories", href: null, icon: LayoutGrid, count: 0, active: menuOpen || /^\/(men|women)(\/|$)/.test(pathname) },
          { label: "Wishlist", href: "/wishlist", icon: Heart, count: wishlistCount, active: pathname === "/wishlist" },
          { label: "Bag", href: "/cart", icon: ShoppingBag, count: cartCount, active: pathname === "/cart" || pathname === "/checkout" },
          { label: "Account", href: "/account", icon: User, count: 0, active: pathname === "/account" || pathname.startsWith("/order") },
        ].map(item => {
          const classes = `relative flex min-h-[58px] flex-col items-center justify-center gap-1 text-[10px] ${item.active ? "font-semibold text-[#9B7544]" : "text-wogue-charcoal"}`;
          const content = <><span className="relative"><item.icon size={21} strokeWidth={1.6} />{item.count > 0 && <span className="absolute -right-3 -top-1 rounded-full bg-wogue-black px-1 text-[9px] text-white">{item.count > 99 ? "99+" : item.count}</span>}</span>{item.label}</>;
          return item.href && (item.label !== "Account" || currentUserEmail || authLoading)
            ? <Link key={item.label} href={item.href} aria-current={item.active ? "page" : undefined} className={classes}>{content}</Link>
            : <button key={item.label} type="button" className={classes} onClick={item.label === "Account" ? openAuthModal : () => setMenuOpen(true)}>{content}</button>;
        })}
      </nav>

      {/* Mobile menu drawer */}
      <div inert={!menuOpen} aria-hidden={!menuOpen}
        className={`fixed inset-0 z-[90] transition-[visibility] duration-300 lg:hidden ${menuOpen ? "visible" : "invisible pointer-events-none"}`}>
        <button type="button" aria-label="Close menu overlay" onClick={() => setMenuOpen(false)}
          className={`absolute inset-0 bg-black/45 transition-opacity duration-300 motion-reduce:transition-none ${menuOpen ? "opacity-100" : "opacity-0"}`} />
        <aside aria-label="Mobile menu" className={`absolute inset-y-0 left-0 flex w-[340px] max-w-[85vw] flex-col bg-wogue-white text-wogue-charcoal shadow-xl transition-transform duration-300 ease-out motion-reduce:transition-none ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-wogue-border px-5">
            <Link href="/" onClick={() => setMenuOpen(false)} className="font-serif text-2xl tracking-wider">WOGUE</Link>
            <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="p-2"><X size={22} /></button>
          </div>
          <nav className="flex-1 overflow-y-auto px-5 pb-6 pt-4">
            <button type="button" disabled={authLoading} onClick={() => { if (currentUserEmail) { setMenuOpen(false); router.push("/account"); } else openAuthModal(); }} className="flex w-full items-center gap-3 border-b border-wogue-border pb-4 text-left">
              <User size={25} className="shrink-0 text-[#B89152]" />
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{currentUserName ? `Welcome, ${currentScreenName || currentUserName}` : "Welcome to Wogue"}</span><span className="mt-1 block truncate text-xs text-[#81796F]">{authLoading ? "Checking account..." : currentUserEmail || "Sign In / Join"}</span></span>
              <ChevronRight size={15} />
            </button>
            <p className="mb-1 mt-5 text-[10px] font-semibold tracking-[0.16em] text-[#9B7544]">EXPLORE COLLECTIONS</p>
            {[{ label: "Men", categories: menCategories }, { label: "Women", categories: womenCategories }].map(group => {
              const expanded = drawerSections.includes(group.label);
              return <div key={group.label} className="border-b border-wogue-border">
                <button type="button" aria-expanded={expanded} onClick={() => setDrawerSections(old => expanded ? old.filter(v => v !== group.label) : [...old, group.label])} className="flex w-full items-center justify-between py-3 text-left font-serif text-xl">
                  {group.label}{expanded ? <Minus size={16} className="text-[#9B7544]" /> : <Plus size={16} className="text-[#9B7544]" />}
                </button>
                {expanded && <div className="pb-3 pl-3">{group.categories.map(category => <Link key={category.href} href={category.href} onClick={() => setMenuOpen(false)} className="flex items-center justify-between py-2.5 text-sm text-[#6B665F]">{category.label}<ChevronRight size={13} /></Link>)}</div>}
              </div>;
            })}
            <Link href="/#featured" onClick={() => setMenuOpen(false)} className="flex items-center justify-between border-b border-wogue-border py-4 font-serif text-lg text-[#9B7544]">New Arrivals<ChevronRight size={15} /></Link>
            <p className="mb-2 mt-5 text-[10px] font-semibold tracking-[0.16em] text-[#9B7544]">YOUR ACCOUNT</p>
            {[{label:"My Account",href:"/account",icon:User}, {label:"My Orders",href:"/order",icon:Package}, {label:"My Wishlist",href:"/wishlist",icon:Heart}, {label:"Your Bag",href:"/cart",icon:ShoppingBag}].map(item => <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)} className="flex items-center gap-3 py-3 text-sm"><item.icon size={17} strokeWidth={1.6} className="text-[#81796F]" /><span className="flex-1">{item.label}</span><ChevronRight size={14} className="text-[#81796F]" /></Link>)}
            <button type="button" onClick={() => { setMenuOpen(false); openDeliveryLocation(); }} className="flex w-full items-center gap-3 border-t border-wogue-border py-4 text-left">
              <MapPin size={20} className="shrink-0 text-[#B89152]" /><span className="min-w-0 flex-1"><span className="block text-[10px] text-[#81796F]">Deliver to{deliveryName ? ` ${deliveryName}` : ""}</span><span className="block truncate text-xs font-medium">{delivery.pincode ? [delivery.city, delivery.pincode].filter(Boolean).join(" ") : "Select delivery location"}</span></span><ChevronRight size={14} />
            </button>
            {currentUserEmail && <button type="button" disabled={signingOut} onClick={handleHeaderSignOut} className="mt-2 flex w-full items-center justify-center gap-2 rounded-sm bg-[#111111] py-3 text-xs font-semibold text-white hover:bg-[#C8A46A] hover:text-black disabled:opacity-50"><LogOut size={15} />{signingOut ? "SIGNING OUT..." : "SIGN OUT"}</button>}
          </nav>
          <div className="border-t border-wogue-border px-5 pb-[calc(12px_+_env(safe-area-inset-bottom))] pt-3 text-center text-[10px] text-[#81796F]">Refined fashion for modern living.</div>
        </aside>
      </div>

      {/* Cart drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-[100]">
          <button
            type="button"
            aria-label="Close shopping bag overlay"
            className="absolute inset-0 h-full w-full bg-wogue-black/30"
            onClick={() => setCartOpen(false)}
          />

          <aside className="absolute right-0 top-0 flex h-full w-full max-w-[400px] flex-col bg-wogue-white shadow-[-8px_0_30px_rgba(0,0,0,0.12)]">
            <div className="flex h-[72px] items-center justify-between border-b border-wogue-border px-5">
              <h2 className="font-serif text-2xl text-wogue-charcoal">
                Your Bag
              </h2>

              <button
                type="button"
                aria-label="Close bag"
                onClick={() => setCartOpen(false)}
                className="text-wogue-charcoal transition-colors hover:text-wogue-gold"
              >
                <X size={22} strokeWidth={2} />
              </button>
            </div>

            <div className="flex flex-1 flex-col p-5">
              <div className="flex flex-1 items-center justify-center text-center">
                <div>
                  <div className="text-4xl text-wogue-gold">♡</div>

                  <h3 className="mt-4 font-serif text-2xl text-wogue-charcoal">
                    Your bag
                  </h3>

                  <p className="mt-2 text-sm text-wogue-gray">
                    Your selected pieces will appear here.
                  </p>

                  {cartCount > 0 && (
                    <p className="mt-3 text-xs text-wogue-gray">
                      You have {cartCount} item
                      {cartCount !== 1 ? "s" : ""} in your bag.
                    </p>
                  )}
                </div>
              </div>

              <Link
                href="/cart"
                onClick={() => setCartOpen(false)}
                className="block w-full rounded-[4px] bg-wogue-black py-3.5 text-center text-sm font-medium text-wogue-white transition-colors duration-200 hover:bg-wogue-gold hover:text-wogue-black"
              >
                VIEW BAG
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* Login success toast */}
      {loginToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-3 top-28 z-[200] w-[calc(100%-1.5rem)] max-w-xs animate-[wogue-toast-in_250ms_ease-out_both] rounded-md border border-[#E5DED4] bg-white px-3 py-2.5 shadow-md sm:right-5"
        >
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FDE6B3]">
              <Check
                size={16}
                strokeWidth={2.5}
                className="text-[#111111]"
              />
            </div>

            <div>
              <p className="text-xs font-semibold text-[#111111]">
                Welcome back!
              </p>

              <p className="mt-0.5 text-[11px] text-[#6B665F]">
                You&apos;ve signed in successfully.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Authentication modal */}
      <PhoneAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => {
          setAuthModalOpen(false);
          showLoginToast();
        }}
      />
    </>
  );
}