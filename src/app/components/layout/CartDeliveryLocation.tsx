"use client";

import { MapPin } from "lucide-react";
import {
  openDeliveryLocation,
  useDeliverySelection,
} from "@/app/components/layout/DeliveryLocation";

export default function CartDeliveryLocation() {
  const { name, city, state, pincode } = useDeliverySelection();

  return (
    <section className="mb-5 flex w-full max-w-[950px] items-center gap-3 rounded-sm border border-[#E5DED4] bg-white px-3 py-3">
      <MapPin
        size={22}
        strokeWidth={1.6}
        className="shrink-0 text-[#B89152]"
      />

      <div className="min-w-0 flex-1">
        <p className="text-xs font-normal text-[#6B665F]">
          Deliver to{ name ? ` ${name}` : ""}
        </p>

        <p className="mt-0.5 text-sm font-semibold text-[#111111]">
          {pincode
            ? [city, pincode].filter(Boolean).join(" ")
            : "Set your delivery location"}
        </p>

        {state && (
          <p className="mt-1 text-[12px] text-[#6B665F]">
            {state}, India
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={openDeliveryLocation}
        className="shrink-0 rounded-sm border border-[#B89152] px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#9B7544] transition-colors hover:bg-[#c8a46a] hover:text-[#111111]"
      >
        {pincode ? "Change" : "Select"}
      </button>
    </section>
  );
}