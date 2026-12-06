"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MapPin,
  ChevronDown,
  X,
  LocateFixed,
  LoaderCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";


const CHANGE_EVENT = "wogue-delivery-location-changed";
const OPEN_EVENT = "wogue-delivery-location-open";
const ADDRESS_EVENT = "wogue-addresses-updated";
const PIN_KEY = "wogue-delivery-pin";
const ASKED_KEY = "wogue-delivery-asked";

type SavedAddress = {
  full_name: string;
  id: string;
  city: string;
  state: string;
  pincode: string;
  house_address: string;
  area: string;
  is_default: boolean;
};

export type DeliverySelection = {
  name: string;
  pincode: string;
  city: string;
  state: string;
  addressId: string | null;
};

const emptySelection: DeliverySelection = {
  name: "",
  pincode: "",
  city: "",
  state: "",
  addressId: null,
};

export function openDeliveryLocation() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/* Shared hook for the cart and checkout. The current address is resolved
   by the Header selector, not copied to permanent browser storage. */
export function useDeliverySelection() {
  const [selection, setSelection] = useState<DeliverySelection>(emptySelection);
  useEffect(() => {
    function update(event: Event) {
      const detail = (event as CustomEvent<DeliverySelection>).detail;
      if (detail) setSelection(detail);
    }
    window.addEventListener(CHANGE_EVENT, update);
    window.dispatchEvent(new Event("wogue-delivery-request"));
    return () => window.removeEventListener(CHANGE_EVENT, update);
  }, []);
  return selection;
}

function fromAddress(address: SavedAddress): DeliverySelection {
  return { name: address.full_name, pincode: address.pincode, city: address.city, state: address.state, addressId: address.id };
}


export default function DeliveryLocation() {
  const [locating, setLocating] = useState(false);
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const current = useRef<DeliverySelection>(emptySelection);
  const [selection, setSelection] = useState<DeliverySelection>(emptySelection);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const userId = useRef<string | null>(null);

  const publish = useCallback((value: DeliverySelection) => {
    current.current = value;
    setSelection(value);
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: value }));
  }, []);

  useEffect(() => {
    let active = true;
    let run = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function load() {
      const version = ++run;
      const { data: { session } } = await supabase.auth.getSession();
      if (!active || version !== run) return;
      const id = session?.user.id ?? null;
      if (userId.current !== id) {
        setAddresses([]);
        publish(emptySelection);
      }
      userId.current = id;
      setSignedIn(Boolean(id));
      let rows: SavedAddress[] = [];

      if (id) {
        const { data, error } = await supabase.from("user_addresses")
          .select(
            "id, full_name, city, state, pincode, house_address, area, is_default"
          )
          .eq("user_id", id)
          .order("is_default", { ascending: false })
          .order("created_at", { ascending: false });
        if (!active || version !== run) return;
        if (error) {
          setError("Saved addresses could not be loaded. You may enter a PIN code.");
          setAddresses([]);
        } else {
          rows = (data ?? []) as SavedAddress[];
          setAddresses(rows);
        }
      } else {
        setAddresses([]);
      }

      const manualPin = localStorage.getItem(PIN_KEY) ?? "";
      const preference = id ? localStorage.getItem(`wogue-delivery-choice:${id}`) : null;
      const chosen = rows.find(row => row.id === preference);
      const defaultAddress = rows.find(row => row.is_default) ?? rows[0];
      const resolved = chosen ? fromAddress(chosen)
        : preference === "manual" && /^\d{6}$/.test(manualPin)
          ? { ...emptySelection, pincode: manualPin }
          : defaultAddress ? fromAddress(defaultAddress)
          : { ...emptySelection, pincode: /^\d{6}$/.test(manualPin) ? manualPin : "" };
      publish(resolved);
      setLoading(false);

      if (!resolved.pincode && !sessionStorage.getItem(ASKED_KEY)) {
        sessionStorage.setItem(ASKED_KEY, "1");
        setPin("");
        if (!dialog.current?.open) dialog.current?.showModal();
      }
    }

    function refresh() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { void load().catch(() => {
        if (active) { setLoading(false); setError("Unable to load delivery location."); }
      }); }, 0);
    }
    function open() {
      setPin(current.current.pincode);
      setError("");
      if (!dialog.current?.open) dialog.current?.showModal();
      refresh();
    }
    function requestSelection() {
      window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: current.current }));
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange(refresh);
    window.addEventListener(OPEN_EVENT, open);
    window.addEventListener(ADDRESS_EVENT, refresh);
    window.addEventListener("wogue-delivery-request", requestSelection);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    refresh();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
      subscription.unsubscribe();
      window.removeEventListener(OPEN_EVENT, open);
      window.removeEventListener(ADDRESS_EVENT, refresh);
      window.removeEventListener("wogue-delivery-request", requestSelection);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [pathname, publish]);

  function selectAddress(address: SavedAddress) {
    if (userId.current) localStorage.setItem(`wogue-delivery-choice:${userId.current}`, address.id);
    publish(fromAddress(address));
    dialog.current?.close();
  }

  function confirmPin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^[1-9]\d{5}$/.test(pin)) {
      setError("Enter a valid six-digit Indian PIN code.");
      return;
    }
    localStorage.setItem(PIN_KEY, pin);
    if (userId.current) localStorage.setItem(`wogue-delivery-choice:${userId.current}`, "manual");
    publish({ ...emptySelection, pincode: pin });
    dialog.current?.close();
  }

  function detectCurrentLocation() {
    if (!navigator.geolocation) {
        setError("Location detection is not supported by your browser.");
        return;
    }

    setLocating(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
        async (position) => {
        try {
            const response = await fetch("/api/location/reverse", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
            }),
            });

            const data = await response.json();

            if (!response.ok || !/^[1-9]\d{5}$/.test(data.pincode)) {
            throw new Error("Unable to detect your PIN code.");
            }

            setPin(data.pincode);
        } catch {
            setError("Unable to detect location. Please enter your PIN code manually.");
        } finally {
            setLocating(false);
        }
        },
        () => {
        setLocating(false);
        setError("Location unavailable or permission denied. Enter your PIN code manually.");
        },
        {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 60000,
        }
    );
    }

  return (
    <>
      <button type="button" onClick={openDeliveryLocation}
        className="flex shrink-0 items-center gap-1.5 px-2 text-left text-[#111111] transition-colors hover:text-[#9B7544]"
        aria-label="Change delivery location">
        <MapPin size={19} strokeWidth={1.6} className="shrink-0 text-[#B89152]" />
        <span className="hidden min-w-0 lg:block">
            <span className="block truncate text-[11px] font-normal leading-tight text-[#6B665F]">
                Deliver to{selection.name
                ? ` ${selection.name.split(" ")[0]}`
                : ""}
            </span>

            <span className="block truncate text-[11px] font-bold leading-tight text-[#111111]">
                {selection.pincode
                ? [selection.city, selection.pincode]
                    .filter(Boolean)
                    .join(" ")
                : "Set location"}
            </span>
            </span>
        <ChevronDown size={11} className="hidden shrink-0 lg:block" />
      </button>

      <dialog ref={dialog} aria-labelledby="delivery-title"
        className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-sm border border-[#E5DED4] bg-white p-5 text-[#111111] shadow-xl backdrop:bg-black/30 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#9B7544]">WOGUE</p>
            <h2 id="delivery-title" className="mt-2 font-serif text-xl">Choose your delivery location</h2>
          </div>
          <button type="button" aria-label="Close location selector" onClick={() => dialog.current?.close()} className="p-1 text-[#6B665F] hover:text-black"><X size={19} /></button>
        </div>
        <p className="mt-2 text-xs leading-5 text-[#6B665F]">Select a saved address or enter your delivery PIN code.</p>
        {loading && <p className="mt-3 text-xs text-[#6B665F]">Loading delivery details...</p>}
        {addresses.length > 0 && (
          <div className="mt-4 space-y-2">
            {addresses.map(address => (
              <button key={address.id} type="button" onClick={() => selectAddress(address)}
                aria-pressed={selection.addressId === address.id}
                className={`block w-full rounded-sm border p-3 text-left text-xs transition-colors hover:border-[#B89152] ${selection.addressId === address.id ? "border-[#B89152]" : "border-[#E5DED4]"}`}>
                <span className="flex flex-wrap items-center gap-2 font-medium">
                  {address.city}, {address.pincode}
                  {address.is_default && <span className="bg-[#B89152]/10 px-2 py-0.5 text-[9px] uppercase text-[#76562C]">Default</span>}
                </span>
                <span className="mt-1 block text-[#6B665F]">{[address.house_address, address.area, address.state].filter(Boolean).join(", ")}</span>
              </button>
            ))}
          </div>
        )}
        <form onSubmit={confirmPin} className="mt-5 space-y-3">
          <label htmlFor="delivery-pin" className="block text-xs font-medium">Delivery PIN code</label>
          <input id="delivery-pin" inputMode="numeric" autoComplete="postal-code" maxLength={6} value={pin}
            onChange={event => setPin(event.target.value.replace(/\D/g, ""))}
            placeholder="Enter 6-digit PIN code" className="w-full rounded-sm border border-[#E5DED4] px-3 py-2.5 text-sm outline-none focus:border-[#B89152]" />
          {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
          <button type="submit" disabled={pin.length !== 6} className="w-full rounded-sm bg-[#111111] px-4 py-3 text-xs font-medium uppercase tracking-wider text-white transition hover:bg-[#c8a46a] hover:text-black disabled:opacity-50">Confirm location</button>
        </form>
        
        <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E5DED4]" />

            <span className="text-[10px] text-[#81796F]">
                OR
            </span>

            <div className="h-px flex-1 bg-[#E5DED4]" />
            </div>

            <button
            type="button"
            onClick={detectCurrentLocation}
            disabled={locating}
            className="flex w-full items-center justify-center gap-2 rounded-sm border border-[#B89152] bg-white px-4 py-3 text-xs font-medium text-[#9B7544] transition-colors duration-200 hover:bg-[#c8a46a] hover:text-[#111111] disabled:cursor-not-allowed disabled:opacity-50"
            >
            {locating ? (
                <LoaderCircle size={17} className="animate-spin" />
            ) : (
                <LocateFixed size={17} strokeWidth={1.7} />
            )}

            {locating
                ? "Detecting your location..."
                : "Use my current location"}
            </button>
        {signedIn && <Link href="/account" onClick={() => dialog.current?.close()} className="mt-4 block text-center text-xs text-[#9B7544] underline underline-offset-4">Manage saved addresses</Link>}
      </dialog>
    </>
  );
}
