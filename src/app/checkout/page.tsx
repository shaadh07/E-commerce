"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  LockKeyhole,
  MapPin,
  Pencil,
  Plus,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { openDeliveryLocation, useDeliverySelection } from "@/app/components/layout/DeliveryLocation";
import { supabase } from "@/lib/supabase";

type CartItem = {
  id: number;
  brand: string;
  name: string;
  price: string | number;
  image: string;
  quantity: number;
  size?: string;
};

type CustomerDetails = {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
};

type SavedAddress = {
  id: string;
  full_name: string;
  phone: string;
  house_address: string;
  area: string;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
  country: string;
  is_default: boolean;
};

function customerFromAddress(row: SavedAddress, email: string): CustomerDetails {
  return {
    fullName: row.full_name,
    email,
    phone: row.phone,
    address: [row.house_address, row.area, row.landmark].filter(Boolean).join(", "),
    city: row.city,
    state: row.state,
    pincode: row.pincode,
  };
}

type OrderResponse = {
  success?: boolean;
  order?: {
    order_number: string;
    total: number | string;
    created_at: string;
  };
  error?: string;
};

const emptyCustomer: CustomerDetails = {
  fullName: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
};

function getPrice(price: unknown): number {
  if (typeof price === "number") {
    return Number.isFinite(price) && price >= 0 ? price : 0;
  }

  if (typeof price !== "string") return 0;

  const parsed = Number(price.replace(/[₹,\s]/g, ""));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function formatPrice(price: number): string {
  return `₹${price.toLocaleString("en-IN")}`;
}

function hasAddress(customer: CustomerDetails): boolean {
  return Boolean(
    customer.fullName.trim() &&
      customer.phone.trim() &&
      customer.address.trim() &&
      customer.city.trim() &&
      customer.state.trim() &&
      /^[1-9]\d{5}$/.test(customer.pincode.trim()) &&
      /^[0-9]{10}$/.test(customer.phone.trim()) &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())
  );
}

export default function CheckoutPage() {
  const router = useRouter();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [addressLoading, setAddressLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");

  const [customer, setCustomer] =
    useState<CustomerDetails>(emptyCustomer);

  const [userId, setUserId] = useState<string | null>(null);
  const [hasSavedAddress, setHasSavedAddress] = useState(false);
  const [editingAddress, setEditingAddress] = useState(false);
  const [useDifferentAddress, setUseDifferentAddress] = useState(false);
  const [saveAddress, setSaveAddress] = useState(true);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [addressSaving, setAddressSaving] = useState(false);
  const previousCustomer = useRef<CustomerDetails>(emptyCustomer);
  const previousAddressId = useRef<string | null>(null);
  const lastSelection = useRef("");
  const delivery = useDeliverySelection();

  useEffect(() => {
    let active = true;

    async function loadCheckout() {
      try {
        const savedCart = localStorage.getItem("wogue-cart");
        const parsed: unknown = savedCart
          ? JSON.parse(savedCart)
          : [];

        if (active) {
          setCart(Array.isArray(parsed) ? (parsed as CartItem[]) : []);
        }
      } catch {
        if (active) setCart([]);
      } finally {
        if (active) setLoading(false);
      }

      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!active) return;

        if (!session?.user) {
          setAddressLoading(false);
          return;
        }

        const authUser = session.user;
        setUserId(authUser.id);

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select(
            "full_name, phone, address, city, state, pincode"
          )
          .eq("id", authUser.id)
          .maybeSingle();

        if (!active) return;

        if (profileError) {
          console.error(
            "Unable to load saved address:",
            profileError.message
          );
        }

        const savedCustomer: CustomerDetails = {
          fullName:
            profile?.full_name ||
            (typeof authUser.user_metadata?.full_name === "string"
              ? authUser.user_metadata.full_name
              : ""),
          email: authUser.email ?? "",
          phone: profile?.phone ?? "",
          address: profile?.address ?? "",
          city: profile?.city ?? "",
          state: profile?.state ?? "",
          pincode: profile?.pincode ?? "",
        };

        const { data: addressRows, error: rowsError } = await supabase
          .from("user_addresses")
          .select("id, full_name, phone, house_address, area, landmark, city, state, pincode, country, is_default")
          .eq("user_id", authUser.id)
          .order("is_default", { ascending: false })
          .order("created_at", { ascending: false });

        if (!active) return;
        if (rowsError) throw rowsError;
        const rows = (addressRows ?? []) as SavedAddress[];
        setSavedAddresses(rows);
        const preference = localStorage.getItem(`wogue-delivery-choice:${authUser.id}`);
        const manualPin = localStorage.getItem("wogue-delivery-pin") ?? "";
        const preferred = rows.find(row => row.id === preference);
        const chosen = preferred ?? (preference === "manual" ? null : rows.find(row => row.is_default) ?? rows[0]);
        const initial = chosen ? customerFromAddress(chosen, savedCustomer.email)
          : preference === "manual" && manualPin
            ? { ...savedCustomer, address: "", city: "", state: "", pincode: manualPin }
            : savedCustomer;
        if (chosen) lastSelection.current = `${chosen.id}:${chosen.pincode}`;
        else if (preference === "manual" && manualPin) lastSelection.current = `manual:${manualPin}`;
        setSelectedAddressId(chosen?.id ?? null);
        setCustomer(initial);
        previousCustomer.current = initial;
        previousAddressId.current = chosen?.id ?? null;
        const addressExists = hasAddress(initial);
        setHasSavedAddress(addressExists);
        setEditingAddress(!addressExists);
      } catch (err) {
        console.error("Unable to load checkout details:", err);
        if (active) setEditingAddress(true);
      } finally {
        if (active) setAddressLoading(false);
      }
    }

    void loadCheckout();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (addressLoading || !userId || !delivery.pincode) return;
    const key = `${delivery.addressId ?? "manual"}:${delivery.pincode}`;
    if (lastSelection.current === key) return;
    let active = true;

    async function applyDelivery() {
      if (delivery.addressId) {
        const { data, error } = await supabase.from("user_addresses")
          .select("id, full_name, phone, house_address, area, landmark, city, state, pincode, country, is_default")
          .eq("id", delivery.addressId).eq("user_id", userId).maybeSingle();
        if (!active || error || !data) return;
        const row = data as SavedAddress;
        const next = customerFromAddress(row, customer.email);
        lastSelection.current = key;
        previousCustomer.current = next;
        setCustomer(next);
        previousAddressId.current = row.id;
        setSelectedAddressId(row.id);
        setSavedAddresses(rows => rows.some(item => item.id === row.id) ? rows.map(item => item.id === row.id ? row : item) : [...rows, row]);
        setHasSavedAddress(true);
        setEditingAddress(false);
        setUseDifferentAddress(false);
      } else {
        if (!active) return;
        lastSelection.current = key;
        setCustomer(current => ({ ...current, address: "", city: "", state: "", pincode: delivery.pincode }));
        setSelectedAddressId(null);
        setHasSavedAddress(false);
        setEditingAddress(true);
        setUseDifferentAddress(true);
      }
    }
    void Promise.resolve().then(applyDelivery);
    return () => { active = false; };
  }, [addressLoading, userId, delivery.addressId, delivery.pincode, customer.email]);

  function selectSavedAddress(row: SavedAddress) {
    if (!userId) return;
    const next = customerFromAddress(row, customer.email);
    previousCustomer.current = next;
    previousAddressId.current = row.id;
    lastSelection.current = `${row.id}:${row.pincode}`;
    setCustomer(next);
    setSelectedAddressId(row.id);
    setHasSavedAddress(true);
    setEditingAddress(false);
    setUseDifferentAddress(false);
    setError("");
    localStorage.setItem(`wogue-delivery-choice:${userId}`, row.id);
    window.dispatchEvent(new Event("wogue-addresses-updated"));
  }

  function startNewAddress() {
    previousCustomer.current = customer;
    previousAddressId.current = selectedAddressId;
    setSelectedAddressId(null);
    setCustomer(current => ({ ...current, address: "", city: "", state: "", pincode: delivery.pincode }));
    setEditingAddress(true);
    setUseDifferentAddress(true);
    setError("");
  }

  async function confirmAddress() {
    if (!hasAddress(customer)) {
      setError("Enter all required fields, a valid email, 10-digit phone and 6-digit PIN code.");
      return;
    }
    setAddressSaving(true);
    setError("");
    try {
      if (saveAddress && userId) {
        const payload = {
          user_id: userId, full_name: customer.fullName.trim(),
          phone: customer.phone.trim(), country: "India",
          house_address: customer.address.trim(), area: "",
          city: customer.city.trim(), state: customer.state.trim(),
          pincode: customer.pincode.trim(), is_default: savedAddresses.length === 0,
          updated_at: new Date().toISOString(),
        };
        const { data, error } = await supabase.from("user_addresses")
          .insert(payload)
          .select("id, full_name, phone, house_address, area, landmark, city, state, pincode, country, is_default")
          .single();
        if (error || !data) throw new Error(error?.message || "Unable to save address.");
        const row = data as SavedAddress;
        setSavedAddresses(rows => [...rows, row]);
        selectSavedAddress(row);
      } else {
        setSelectedAddressId(null);
        previousAddressId.current = null;
        previousCustomer.current = customer;
        lastSelection.current = `manual:${customer.pincode}`;
        localStorage.setItem("wogue-delivery-pin", customer.pincode);
        if (userId) localStorage.setItem(`wogue-delivery-choice:${userId}`, "manual");
        window.dispatchEvent(new Event("wogue-addresses-updated"));
        setHasSavedAddress(true);
        setEditingAddress(false);
        setUseDifferentAddress(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save the delivery address.");
    } finally {
      setAddressSaving(false);
    }
  }

  useEffect(() => {
    if (!showSuccess) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") router.push("/");
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [showSuccess, router]);

  const deliveryMismatch = Boolean(delivery.pincode && (
    delivery.pincode !== customer.pincode ||
    (delivery.addressId && delivery.addressId !== selectedAddressId)
  ));

  const subtotal = cart.reduce(
    (sum, item) =>
      sum + getPrice(item.price) * Math.max(0, item.quantity),
    0
  );

  const shipping = subtotal >= 999 || subtotal === 0 ? 0 : 99;
  const total = subtotal + shipping;

  const updateCustomer = (
    field: keyof CustomerDetails,
    value: string
  ) => {
    setCustomer((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");

    if (submitting || addressSaving || addressLoading) return;
    if (deliveryMismatch) {
      setError("Please wait for your selected delivery address to update.");
      return;
    }

    if (cart.length === 0) {
      setError("Your bag is empty. Add an item before checking out.");
      return;
    }

    if (editingAddress || !hasAddress(customer)) {
      setError("Please complete and confirm your delivery address.");
      setEditingAddress(true);
      setUseDifferentAddress(true);
      return;
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      setError("Checkout configuration is missing. Please try again later.");
      return;
    }

    setSubmitting(true);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token || !session.user || session.user.id !== userId) {
        throw new Error("Please sign in before placing your order.");
      }

      const response = await fetch(
        `${supabaseUrl.replace(/\/+$/, "")}/functions/v1/create-order`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: supabaseKey,
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            customer: {
              fullName: customer.fullName.trim(),
              email: customer.email.trim(),
              phone: customer.phone.trim(),
              address: customer.address.trim(),
              city: customer.city.trim(),
              state: customer.state.trim(),
              pincode: customer.pincode.trim(),
            },
            items: cart.map((item) => ({
              id: item.id,
              quantity: item.quantity,
              ...(item.size ? { size: item.size } : {}),
            })),
          }),
        }
      );

      const responseText = await response.text();

      console.log("Order API Status:", response.status);
      console.log("Order API Response:", responseText);

      let result: OrderResponse;

      try {
        result = JSON.parse(responseText) as OrderResponse;
      } catch {
        throw new Error(
          `Invalid response from order server (HTTP ${response.status}).`
        );
      }

      if (!response.ok || !result.success || !result.order) {
        throw new Error(
          result.error ||
            `Order could not be placed. HTTP status: ${response.status}`
        );
      }
      
      const savedOrder = {
        orderNumber: result.order.order_number,
        createdAt: result.order.created_at,
        customer,
        paymentMethod: "Cash on Delivery",
        items: cart,
        subtotal,
        shipping,
        total: Number(result.order.total),
        status: "Order placed",
      };

      localStorage.setItem("wogue-last-order", JSON.stringify(savedOrder));
      localStorage.setItem("wogue-cart", JSON.stringify([]));
      window.dispatchEvent(new Event("wogue-cart-updated"));

      setOrderNumber(result.order.order_number);
      setCart([]);
      setShowSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "We couldn't place your order. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "mt-2 w-full rounded border border-[#E5DED4] bg-white px-4 py-3 text-sm text-[#1A1A1A] outline-none transition focus:border-[#B89152] focus:ring-1 focus:ring-[#B89152]/20";

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white">
        <p className="text-sm text-[#6B665F]">Loading checkout...</p>
      </main>
    );
  }

  if (cart.length === 0 && !showSuccess) {
    return (
      <main className="min-h-screen bg-white">
        <section className="border-b border-[#E5DED4] bg-white px-5 py-16 md:px-8">
          <div className="mx-auto max-w-5xl">
            <p className="text-xs uppercase tracking-[0.2em] text-[#8B8175]">
              WOGUE / CHECKOUT
            </p>
            <h1 className="mt-4 font-serif text-4xl text-[#111111]">
              Your bag is empty
            </h1>
            <p className="mt-3 text-sm text-[#6B665F]">
              Add something you love before proceeding to checkout.
            </p>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="mt-7 bg-[#111111] px-7 py-3.5 text-xs font-medium tracking-[0.12em] text-white transition hover:bg-[#B89152] hover:text-[#111111]"
            >
              CONTINUE SHOPPING
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white text-[#1A1A1A]">
      {/* Checkout heading */}
      <section className="mx-auto max-w-[1440px] bg-white px-5 pt-7 pb-3 md:px-8 md:pt-9 md:pb-4 lg:px-10">
        <div className="mb-2 flex items-center justify-between gap-4 border-b border-[#E5DED4] pb-6 md:mb-3">
          <div>
            <h1 className="font-serif text-3xl font-normal text-[#111111] md:text-4xl">
              Check Out
            </h1>

            <p className="mt-2 text-xs text-[#6B665F]">
              {cart.reduce((sum, item) => sum + item.quantity, 0)}{" "}
              {cart.reduce((sum, item) => sum + item.quantity, 0) === 1
                ? "item"
                : "items"}
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push("/")}
            className="inline-flex shrink-0 items-center gap-2 text-xs font-medium text-[#111111] transition hover:text-[#B89152] sm:text-sm"
          >
            Continue Shopping
            <span aria-hidden="true" className="text-lg">
              →
            </span>
          </button>
        </div>
      </section>

      <section className="px-5 py-9 md:px-8 md:py-12">
        <div className="mx-auto grid max-w-6xl items-start gap-10 lg:grid-cols-[minmax(0,1fr)_370px] lg:gap-14">
          {/* Delivery and payment */}
          <form
            id="checkout-form"
            onSubmit={handleSubmit}
            className="min-w-0 space-y-10"
          >
            <section>
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#B89152]">
                  <MapPin size={18} />
                </span>
                <div>
                  <h2 className="font-serif text-2xl">
                    Delivery address
                  </h2>
                  <p className="mt-1 text-xs text-[#6B665F]">
                    Where should we send your order?
                  </p>
                </div>
              </div>

              {addressLoading ? (
                <div className="mt-6 animate-pulse rounded border border-[#E5DED4] p-5">
                  <div className="h-4 w-40 rounded bg-[#E5DED4]" />
                  <div className="mt-3 h-3 w-3/4 rounded bg-[#E5DED4]" />
                  <div className="mt-2 h-3 w-1/2 rounded bg-[#E5DED4]" />
                </div>
              ) : (
                <>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <p className="text-xs text-[#6B665F]">Choose a delivery address</p>
                    <button
                      type="button"
                      onClick={openDeliveryLocation}
                      disabled={submitting || addressSaving}
                      className="rounded-sm border border-[#B89152] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9B7544] transition-colors hover:bg-[#c8a46a] hover:text-[#111111] disabled:opacity-50"
                    >
                      Change
                    </button>
                  </div>
                  
                  <button type="button" onClick={startNewAddress} disabled={submitting || addressSaving} className="mt-3 flex w-full items-center gap-2 rounded-sm border border-[#E5DED4] px-4 py-3 text-xs font-medium uppercase tracking-wider text-[#9B7544] hover:border-[#B89152]">
                    <Plus size={15}/> Add a new address
                  </button>
                  {!editingAddress && hasSavedAddress ? (
                    <div className="mt-4 rounded-sm border border-[#B89152] p-4">
                      <div className="flex justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#9B7544]">Deliver to this address</p>
                        <button type="button" onClick={() => {
                          previousCustomer.current = customer;
                          previousAddressId.current = selectedAddressId;
                          setSelectedAddressId(null);
                          setEditingAddress(true);
                          setUseDifferentAddress(false);
                        }} className="flex items-center gap-1 text-xs text-[#9B7544]"><Pencil size={12}/> Edit delivery details</button>
                      </div>
                      <p className="mt-3 text-sm font-semibold">{customer.fullName}</p>
                      <p className="mt-1 text-sm leading-6 text-[#6B665F]">{customer.address}, {customer.city}, {customer.state} – {customer.pincode}</p>
                      <p className="mt-1 text-xs text-[#6B665F]">{customer.phone} · {customer.email}</p>
                    </div>
                  ) : (
                    <div className="mt-5">
                      <p className="mb-4 text-sm font-medium">{useDifferentAddress ? "Enter a new delivery address" : "Enter delivery details"}</p>
                      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                        <label className="text-xs font-medium sm:col-span-2">
                          Full name *
                          <input
                            className={inputClass}
                            autoComplete="name"
                            value={customer.fullName}
                            onChange={(e) =>
                              updateCustomer("fullName", e.target.value)
                            }
                            required
                            maxLength={100}
                            placeholder="Enter your full name"
                          />
                        </label>

                        <label className="text-xs font-medium">
                          Email address *
                          <input
                            className={inputClass}
                            type="email"
                            autoComplete="email"
                            value={customer.email}
                            onChange={(e) =>
                              updateCustomer("email", e.target.value)
                            }
                            required
                            maxLength={254}
                            placeholder="you@example.com"
                          />
                        </label>

                        <label className="text-xs font-medium">
                          Phone number *
                          <input
                            className={inputClass}
                            type="tel"
                            autoComplete="tel"
                            value={customer.phone}
                            onChange={(e) =>
                              updateCustomer("phone", e.target.value)
                            }
                            required
                            pattern="[0-9]{10}"
                            title="Enter a valid phone number"
                            placeholder="Enter phone number"
                          />
                        </label>

                        <label className="text-xs font-medium sm:col-span-2">
                          Street address *
                          <textarea
                            className={`${inputClass} min-h-24 resize-y`}
                            autoComplete="street-address"
                            value={customer.address}
                            onChange={(e) =>
                              updateCustomer("address", e.target.value)
                            }
                            required
                            maxLength={300}
                            placeholder="House number, street, area"
                          />
                        </label>

                        <label className="text-xs font-medium">
                          City *
                          <input
                            className={inputClass}
                            autoComplete="address-level2"
                            value={customer.city}
                            onChange={(e) =>
                              updateCustomer("city", e.target.value)
                            }
                            required
                            placeholder="City"
                          />
                        </label>

                        <label className="text-xs font-medium">
                          State *
                          <input
                            className={inputClass}
                            autoComplete="address-level1"
                            value={customer.state}
                            onChange={(e) =>
                              updateCustomer("state", e.target.value)
                            }
                            required
                            placeholder="State"
                          />
                        </label>

                        <label className="text-xs font-medium sm:col-span-2">
                          PIN code *
                          <input
                            className={inputClass}
                            autoComplete="postal-code"
                            value={customer.pincode}
                            onChange={(e) =>
                              updateCustomer("pincode", e.target.value)
                            }
                            required
                            pattern="[0-9]{6}"
                            title="Enter a 6-digit PIN code"
                            maxLength={6}
                            inputMode="numeric"
                            placeholder="6-digit PIN code"
                          />
                        </label>
                      </div>

                      {userId && (
                        <label className="mt-5 flex cursor-pointer items-start gap-2.5 text-xs text-[#6B665F]">
                          <input
                            type="checkbox"
                            checked={saveAddress}
                            onChange={(e) => setSaveAddress(e.target.checked)}
                            className="mt-0.5 accent-[#B89152]"
                          />
                          <span>
                            Save as a new address in My Account for future orders.
                          </span>
                        </label>
                      )}

                      <div className="mt-5 flex flex-wrap gap-3">
                        {hasSavedAddress && <button type="button" disabled={addressSaving} onClick={() => {
                          setCustomer(previousCustomer.current);
                          setSelectedAddressId(previousAddressId.current);
                          setHasSavedAddress(true);
                          setEditingAddress(false);
                          setUseDifferentAddress(false);
                          setError("");
                        }} className="rounded-sm border border-[#E5DED4] px-5 py-3 text-xs font-medium hover:border-[#B89152]">CANCEL</button>}
                        <button type="button" disabled={addressSaving} onClick={() => void confirmAddress()} className="rounded-sm bg-[#111111] px-5 py-3 text-xs font-medium tracking-wider text-white transition hover:bg-[#B89152] hover:text-[#111111] disabled:opacity-50">
                          {addressSaving ? "SAVING..." : "USE THIS ADDRESS"}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>

            <section className="border-t border-[#E5DED4] pt-8">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#B89152]">
                  <Truck size={18} />
                </span>
                <div>
                  <h2 className="font-serif text-2xl">Payment method</h2>
                  <p className="mt-1 text-xs text-[#6B665F]">
                    Choose how you&apos;d like to pay.
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded border border-[#B89152] bg-white p-5">
                <label className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="payment"
                    checked
                    readOnly
                    className="mt-1 accent-[#B89152]"
                  />
                  <span>
                    <span className="block text-sm font-medium">
                      Cash on Delivery (COD)
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-[#6B665F]">
                      Pay when your order is delivered.
                    </span>
                  </span>
                </label>
              </div>

              <p className="mt-3 text-xs leading-5 text-[#6B665F]">
                Online payments are not enabled in this version.
              </p>
            </section>

            {error && (
              <p
                role="alert"
                className="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || addressLoading || addressSaving}
              className="w-full rounded-sm bg-[#111111] px-6 py-4 text-xs font-semibold tracking-[0.13em] text-white transition hover:bg-[#c8a46a] hover:text-[#111111] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? "PLACING ORDER..."
                : `PLACE ORDER · ${formatPrice(total)}`}
            </button>

            <div className="flex items-start gap-2 text-xs leading-5 text-[#6B665F]">
              <LockKeyhole size={15} className="mt-0.5 shrink-0" />
              <p>
                By placing your order, you confirm that your delivery details
                are correct.
              </p>
            </div>
          </form>

          {/* Order summary */}
          <aside className="h-fit rounded border border-[#E5DED4] bg-white p-5 sm:p-6 lg:sticky lg:top-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-serif text-2xl">Order summary</h2>
              <span className="text-xs text-[#6B665F]">
                {cart.reduce((sum, item) => sum + item.quantity, 0)} items
              </span>
            </div>

            <div className="mt-6 space-y-5">
              {cart.map((item, index) => (
                <div
                  key={`${item.id}-${item.size ?? ""}-${index}`}
                  className="flex gap-4"
                >
                  <div className="h-24 w-[72px] shrink-0 overflow-hidden rounded bg-white">
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[10px] tracking-[0.15em] text-[#8B8175]">
                        WOGUE
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[9px] font-medium uppercase tracking-[0.16em] text-[#8B8175]">
                      {item.brand || "WOGUE"}
                    </p>
                    <p className="mt-1 text-sm font-medium leading-5">
                      {item.name}
                    </p>
                    {item.size && (
                      <p className="mt-1 text-xs text-[#6B665F]">
                        Size: {item.size}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-[#6B665F]">
                      Qty: {item.quantity}
                    </p>
                  </div>

                  <p className="whitespace-nowrap text-sm font-medium">
                    {formatPrice(getPrice(item.price) * item.quantity)}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 space-y-4 border-t border-[#E5DED4] pt-5 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-[#6B665F]">Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-[#6B665F]">Shipping</span>
                <span className={shipping === 0 ? "font-medium text-[#52744B]" : ""}>
                  {shipping === 0 ? "FREE" : formatPrice(shipping)}
                </span>
              </div>

              <div className="border-t border-[#E5DED4] pt-4">
                {subtotal > 0 && subtotal < 999 && (
                  <p className="mb-3 text-xs leading-5 text-[#8A6839]">
                    Add {formatPrice(999 - subtotal)} more for free shipping.
                  </p>
                )}
                <div className="flex items-center justify-between gap-4">
                  <span className="font-medium">Total</span>
                  <span className="font-medium text-xl font-semibold">
                    {formatPrice(total)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-start gap-2 border-t border-[#E5DED4] pt-5 text-xs leading-5 text-[#6B665F]">
              <ShieldCheck size={17} className="mt-0.5 shrink-0 text-[#B89152]" />
              <p>Your details are used to process and deliver your order.</p>
            </div>

            <p className="mt-4 text-center text-[10px] tracking-wide text-[#8B8175]">
              FREE SHIPPING ON ORDERS ABOVE ₹999
            </p>
          </aside>
        </div>
      </section>

      {/* Order success */}
      {showSuccess && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 px-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-success-title"
        >
          <div className="wogue-popup-enter w-full max-w-[380px] rounded border border-[#D9D3CB] bg-white px-7 py-10 text-center shadow-2xl sm:px-10">
            <div className="wogue-success-circle mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[#B89152]">
              <Check size={38} strokeWidth={1.5} className="text-[#B89152]" />
            </div>

            <p className="mt-7 text-[10px] font-medium tracking-[0.25em] text-[#B89152]">
              W O G U E
            </p>

            <h2
              id="order-success-title"
              className="mt-3 font-serif text-3xl text-[#111111]"
            >
              Order placed!
            </h2>

            <p className="mt-3 text-sm text-[#55504A]">
              Order number: {orderNumber}
            </p>

            <p className="mt-2 text-xs leading-5 text-[#6B665F]">
              Thank you for shopping with Wogue.
            </p>

            <button
              type="button"
              onClick={() => router.push("/")}
              className="mt-8 w-full rounded bg-[#111111] px-6 py-3.5 text-xs font-medium tracking-[0.12em] text-white transition hover:bg-[#B89152] hover:text-[#111111]"
            >
              CONTINUE SHOPPING
            </button>
          </div>
        </div>
      )}
    </main>
  );
}