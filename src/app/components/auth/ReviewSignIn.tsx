
"use client";

import { useState } from "react";
import PhoneAuthModal from "@/components/PhoneAuthModal";

export default function ReviewSignIn() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className="rounded-md border border-[#111111] bg-[#111111] px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:border-[#B89152] hover:bg-[#FDE6B3] hover:text-[#111111]"
      >
        Sign in to review
      </button>

      <PhoneAuthModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={() => setModalOpen(false)}
      />
    </>
  );
}
