"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Package,
  MapPin,
  UserRound,
  LockKeyhole,
  LogOut,
  ChevronRight,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Plus,
  Pencil,
  Trash2,
  Star,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type Section = "orders" | "address" | "details" | "password";

type AccountUser = {
  id: string;
  email: string;
  name: string;
};

type AddressForm = {
  firstName: string;
  lastName: string;
  company: string;
  country: string;
  street: string;
  area: string;
  landmark: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  instructions: string;
};

type SavedAddress = {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  country: string;
  pincode: string;
  house_address: string;
  area: string;
  landmark: string | null;
  city: string;
  state: string;
  delivery_instructions: string | null;
  is_default: boolean;
  created_at: string;
};

const initialAddress: AddressForm = {
  firstName: "",
  lastName: "",
  company: "",
  country: "India",
  street: "",
  area: "",
  landmark: "",
  city: "",
  state: "",
  zip: "",
  phone: "",
  instructions: "",
};

const navigation = [
  { id: "details", label: "Account Details", icon: UserRound },
  { id: "address", label: "My Address", icon: MapPin },
  { id: "orders", label: "Your Orders", icon: Package },
  { id: "password", label: "Change Password", icon: LockKeyhole },
] as const;

const indianStates = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Puducherry",
];

export default function AccountPage() {
  const router = useRouter();

  const [section, setSection] = useState<Section>("details");
  const [user, setUser] = useState<AccountUser | null>(null);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginSaving, setLoginSaving] = useState(false);

  const [shippingName, setShippingName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState("");
  const [editingDetails, setEditingDetails] = useState(false);
  const [snapshot, setSnapshot] = useState({firstName: "", lastName: "", phone: "", gender: "", screenName: ""});
  const [screenName, setScreenName] = useState("");
  const [email, setEmail] = useState("");

  const [address, setAddress] = useState<AddressForm>(initialAddress);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(
    null
  );
  const [defaultAddress, setDefaultAddress] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const accountDialog = useRef<HTMLDialogElement>(null);
  const accountActionLock = useRef(false);
  const [accountAction, setAccountAction] = useState<"deactivate" | "delete">("deactivate");
  const [actionPassword, setActionPassword] = useState("");
  const [actionConfirmation, setActionConfirmation] = useState("");
  const [showActionPassword, setShowActionPassword] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const inputClass =
    "w-full rounded-sm border border-[#E5DED4] bg-white px-3 py-3 text-sm text-[#111111] outline-none transition placeholder:text-[#A8A096] focus:border-[#B89152] focus:ring-1 focus:ring-[#B89152]";

  const labelClass = "mb-2 block text-xs font-medium text-[#333333]";

  useEffect(() => 
    
    
    
    {

    let active = true;

    async function loadAccount() {
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (!active) return;

        if (sessionError) {
          console.error("Unable to check login session:", sessionError);
        }

        if (!session) {
          setUser(null);
          return;
        }

        const authUser = session.user;

        const metadataName =
          typeof authUser.user_metadata?.full_name === "string"
            ? authUser.user_metadata.full_name
            : "";

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", authUser.id)
          .maybeSingle();

        if (!active) return;
        if (profileError) throw profileError;

        const name =
          (typeof profile?.full_name === "string" ? profile.full_name : "") ||
          metadataName ||
          "";

        setUser({
          id: authUser.id,
          email: authUser.email ?? "",
          name,
        });

        setFirstName(profile?.first_name ?? name.trim().split(/\s+/)[0] ?? "");
        setLastName(profile?.last_name ?? name.trim().split(/\s+/).slice(1).join(" "));
        setPhone(profile?.phone ?? "");
        setGender(profile?.gender ?? "");
        setScreenName(
          typeof profile?.screen_name === "string"
            ? profile.screen_name
            : ""
        );
        setEmail(authUser.email ?? "");
        setShippingName(
          typeof profile?.shipping_name === "string"
            ? profile.shipping_name
            : ""
        );

        const { data: addressRows, error: addressError } = await supabase
          .from("user_addresses")
          .select("*")
          .eq("user_id", authUser.id)
          .order("is_default", { ascending: false })
          .order("created_at", { ascending: false });

        if (addressError) throw addressError;
        if (!active) return;

        setSavedAddresses((addressRows ?? []) as SavedAddress[]);

        setAddress({
          ...initialAddress,
          firstName:
            typeof profile?.first_name === "string"
              ? profile.first_name
              : name.split(" ")[0] || "",
          lastName:
            typeof profile?.last_name === "string"
              ? profile.last_name
              : name.split(" ").slice(1).join(" "),
          company:
            typeof profile?.company === "string" ? profile.company : "",
          country:
            typeof profile?.country === "string"
              ? profile.country
              : "India",
          street:
            typeof profile?.street_address === "string"
              ? profile.street_address
              : "",
          city: typeof profile?.city === "string" ? profile.city : "",
          state: typeof profile?.state === "string" ? profile.state : "",
          zip: typeof profile?.zip === "string" ? profile.zip : "",
          phone: typeof profile?.phone === "string" ? profile.phone : "",
        });
      } catch (error) {
        if (!active) return;

        console.error("Unable to load account:", error);
        setNotice({
          type: "error",
          text: "Unable to load your account. Please try again.",
        });
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadAccount();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => 
  {
    function handleOutsideClick(event: PointerEvent) {
      if (!(event.target instanceof Node)) return;

      document
        .querySelectorAll<HTMLDetailsElement>(
          "details.wogue-address-menu[open]"
        )
        .forEach((menu) => {
          if (!menu.contains(event.target as Node)) {
            menu.removeAttribute("open");
          }
        });
    }

    document.addEventListener("pointerdown", handleOutsideClick);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
    };
  }, []);

  async function handleAccountLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginSaving(true);
    setNotice(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword,
      });

      if (error) throw error;
      window.location.reload();
    } catch (error) {
      setNotice({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Unable to sign in. Please try again.",
      });
      setLoginSaving(false);
    }
  }

  function updateAddress(field: keyof AddressForm, value: string) {
    setAddress((previous) => ({ ...previous, [field]: value }));
  }

  function resetAddressForm() {
    setAddress(initialAddress);
    setEditingAddressId(null);
    setDefaultAddress(false);
    setShowInstructions(false);
    setAddressFormOpen(false);
  }

  function editAddress(saved: SavedAddress) {
    const names = saved.full_name.trim().split(/\s+/);

    setAddress({
      firstName: names[0] ?? "",
      lastName: names.slice(1).join(" "),
      company: "",
      country: saved.country || "India",
      street: saved.house_address,
      area: saved.area,
      landmark: saved.landmark ?? "",
      city: saved.city,
      state: saved.state,
      zip: saved.pincode,
      phone: saved.phone,
      instructions: saved.delivery_instructions ?? "",
    });

    setEditingAddressId(saved.id);
    setDefaultAddress(saved.is_default);
    setShowInstructions(Boolean(saved.delivery_instructions));
    setAddressFormOpen(true);
    setNotice(null);
  }

  async function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;

    if (!/^\d{6}$/.test(address.zip.trim())) {
      setNotice({
        type: "error",
        text: "Enter a valid 6-digit PIN code.",
      });
      return;
    }

    const phone = address.phone.replace(/\D/g, "");
    if (!/^\d{10}$/.test(phone)) {
      setNotice({
        type: "error",
        text: "Enter a valid 10-digit mobile number.",
      });
      return;
    }

    setSaving(true);
    setNotice(null);

    try {
      if (defaultAddress || savedAddresses.length === 0) {
        const { error } = await supabase
          .from("user_addresses")
          .update({ is_default: false })
          .eq("user_id", user.id);

        if (error) throw error;
      }

      const payload = {
        user_id: user.id,
        full_name: `${address.firstName.trim()} ${address.lastName.trim()}`.trim(),
        phone,
        country: address.country.trim() || "India",
        pincode: address.zip.trim(),
        house_address: address.street.trim(),
        area: address.area.trim(),
        landmark: address.landmark.trim() || null,
        city: address.city.trim(),
        state: address.state.trim(),
        delivery_instructions: address.instructions.trim() || null,
        is_default: defaultAddress || savedAddresses.length === 0,
        updated_at: new Date().toISOString(),
      };

      if (editingAddressId) {
        const { error } = await supabase
          .from("user_addresses")
          .update(payload)
          .eq("id", editingAddressId)
          .eq("user_id", user.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("user_addresses")
          .insert(payload);

        if (error) throw error;
      }

      const { data, error: reloadError } = await supabase
        .from("user_addresses")
        .select("*")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });

      if (reloadError) throw reloadError;

      setSavedAddresses((data ?? []) as SavedAddress[]);
      setShippingName(payload.full_name);
      resetAddressForm();
      setNotice({
        type: "success",
        text: editingAddressId
          ? "Your address has been updated."
          : "Your address has been added.",
      });
    } catch (error) {
      console.error("Unable to save address:", error);
      setNotice({
        type: "error",
        text:
          error instanceof Error
            ? `Unable to save address: ${error.message}`
            : "Unable to save your address. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function removeAddress(id: string) {
    if (!user) return;

    const target = savedAddresses.find((item) => item.id === id);
    if (!target) return;

    if (!window.confirm("Are you sure you want to remove this address?")) {
      return;
    }

    setSaving(true);
    setNotice(null);

    try {
      const { error } = await supabase
        .from("user_addresses")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);

      if (error) throw error;

      let remaining = savedAddresses.filter((item) => item.id !== id);

      if (target.is_default && remaining.length > 0) {
        const nextDefault = remaining[0];

        const { error: defaultError } = await supabase
          .from("user_addresses")
          .update({ is_default: true })
          .eq("id", nextDefault.id)
          .eq("user_id", user.id);

        if (defaultError) throw defaultError;

        remaining = remaining.map((item) => ({
          ...item,
          is_default: item.id === nextDefault.id,
        }));
      }

      setSavedAddresses(remaining);

      if (editingAddressId === id) resetAddressForm();

      setNotice({
        type: "success",
        text: "Address removed successfully.",
      });
    } catch (error) {
      console.error("Unable to remove address:", error);
      setNotice({
        type: "error",
        text: "Unable to remove this address. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function makeDefaultAddress(id: string) {
    if (!user) return;

    setSaving(true);
    setNotice(null);

    try {
      const { error: clearError } = await supabase
        .from("user_addresses")
        .update({ is_default: false })
        .eq("user_id", user.id);

      if (clearError) throw clearError;

      const { error: setError } = await supabase
        .from("user_addresses")
        .update({ is_default: true })
        .eq("id", id)
        .eq("user_id", user.id);

      if (setError) throw setError;

      setSavedAddresses((previous) =>
        previous.map((item) => ({
          ...item,
          is_default: item.id === id,
        }))
      );

      setNotice({
        type: "success",
        text: "Default address updated.",
      });
    } catch (error) {
      console.error("Unable to set default address:", error);
      setNotice({
        type: "error",
        text: "Unable to update the default address.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function saveAccountDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;

    setSaving(true);
    setNotice(null);

    try {
      const trimmedName = [firstName.trim(), lastName.trim()].join(" ");
      if (!editingDetails || !firstName.trim() || !lastName.trim() || !/^[0-9]{10}$/.test(phone.trim())) {
        throw new Error("Enter both names and a valid 10-digit phone number.");
      }
      const trimmedScreenName = screenName.trim();

      const { error: authError } = await supabase.auth.updateUser({
        data: { full_name: trimmedName },
      });

      if (authError) throw authError;

      const { error: profileError } = await supabase
        .from("profiles")
        .upsert(
          {
            id: user.id,
            full_name: trimmedName,
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            phone: phone.trim(),
            gender: gender || null,
            screen_name: trimmedScreenName || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        );

      if (profileError) throw profileError;

      setUser({ ...user, name: trimmedName });
      setEditingDetails(false);
      window.dispatchEvent(new Event("wogue-screen-name-updated"));

      setNotice({
        type: "success",
        text: "Your account details have been updated.",
      });
    } catch (error) {
      console.error("Unable to update account:", error);
      setNotice({
        type: "error",
        text: "Unable to update your details. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;

    setNotice(null);

    if (newPassword.length < 8) {
      setNotice({
        type: "error",
        text: "Your new password must be at least 8 characters.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setNotice({
        type: "error",
        text: "Your new passwords do not match.",
      });
      return;
    }

    setSaving(true);

    try {
      const { error: verifyError } =
        await supabase.auth.signInWithPassword({
          email: user.email,
          password: currentPassword,
        });

      if (verifyError) {
        throw new Error("Your current password is incorrect.");
      }

      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setNotice({
        type: "success",
        text: "Your password has been changed successfully.",
      });
    } catch (error) {
      setNotice({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Unable to change your password. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function sendPasswordReset() {
    setNotice(null);
    if (!user?.email) return;

    setSaving(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        user.email,
        {
          redirectTo: `${window.location.origin}/account`,
        }
      );

      if (error) throw error;

      setNotice({
        type: "success",
        text: "If password reset is available, check your email for instructions.",
      });
    } catch (error) {
      console.error("Unable to send password reset:", error);
      setNotice({
        type: "error",
        text: "Unable to send a password reset email.",
      });
    } finally {
      setSaving(false);
    }
  }

  function openAccountAction(action: "deactivate" | "delete") {
    setAccountAction(action);
    setActionPassword("");
    setActionConfirmation("");
    setShowActionPassword(false);
    setActionError("");
    setActionSuccess("");
    accountDialog.current?.showModal();
  }

  function closeAccountAction() {
    if (accountActionLock.current) return;
    if (actionSuccess) {
      window.location.replace("/");
      return;
    }
    accountDialog.current?.close();
  }

  async function submitAccountAction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (accountActionLock.current || actionSuccess) return;
    if (!actionPassword || actionConfirmation !== accountAction.toUpperCase()) return;

    accountActionLock.current = true;
    setActionBusy(true);
    setActionError("");

    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error || !session) throw new Error("Please sign in again.");

      const response = await fetch("/api/account/manage", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: accountAction,
          password: actionPassword,
          confirmation: actionConfirmation,
        }),
      });

      const result = await response.json();
      if (!response.ok || result.success !== true) {
        throw new Error(result.error || "Unable to complete account action.");
      }

      setActionPassword("");
      setActionConfirmation("");
      setActionSuccess(
        accountAction === "delete"
          ? "Your account has been permanently deleted."
          : "Your account has been deactivated for 30 days."
      );

      // Clear only the current browser session; the API revokes refresh tokens.
      await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to complete account action.");
    } finally {
      accountActionLock.current = false;
      setActionBusy(false);
      setActionPassword("");
    }
  }

  async function logout() {
    setSaving(true);
    setNotice(null);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;
      router.replace("/");
    } catch (error) {
      console.error("Unable to sign out:", error);
      setNotice({
        type: "error",
        text: "Unable to sign out. Please try again.",
      });
      setSaving(false);
    }
  }

  function renderField(
    label: string,
    field: keyof AddressForm,
    required = false,
    placeholder = ""
  ) {
    return (
      <div>
        <label className={labelClass} htmlFor={field}>
          {label}
          {required && <span className="text-[#B89152]"> *</span>}
        </label>

        <input
          id={field}
          value={address[field]}
          onChange={(event) => updateAddress(field, event.target.value)}
          className={inputClass}
          required={required}
          placeholder={placeholder}
          autoComplete={
            field === "firstName"
              ? "given-name"
              : field === "lastName"
                ? "family-name"
                : field === "zip"
                  ? "postal-code"
                  : field === "phone"
                    ? "tel"
                    : "off"
          }
        />
      </div>
    );
  }

  function renderAddressForm() {
    return (
      <div className="border border-[#E5DED4] bg-[white] p-5 sm:p-7">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#B89152]">
              Delivery Details
            </p>
            <h3 className="mt-2 font-serif text-2xl text-[#211e1a]">
              {editingAddressId ? "Edit address" : "Add a new address"}
            </h3>
            <p className="mt-2 text-sm text-[#6B665F]">
              Enter the details for your delivery location.
            </p>
          </div>

          <button
            type="button"
            onClick={resetAddressForm}
            aria-label="Close address form"
            className="rounded-full border border-[#E5DED4] p-2 text-[#6B665F] transition hover:border-[#B89152] hover:text-[#111111]"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={saveAddress} className="space-y-5">
          <div>
            <label className={labelClass} htmlFor="address-country">
              Country / Region
            </label>
            <select
              id="address-country"
              value={address.country}
              onChange={(event) =>
                updateAddress("country", event.target.value)
              }
              className={inputClass}
              required
            >
              <option value="India">India</option>
            </select>
          </div>

          <div>
            <label className={labelClass} htmlFor="address-full-name">
              Full name
              <span className="text-[#B89152]"> *</span>
            </label>
            <input
              id="address-full-name"
              value={`${address.firstName}${address.lastName ? ` ${address.lastName}` : ""}`}
              onChange={(event) => {
                const parts = event.target.value.split(/\s+/);
                setAddress((previous) => ({
                  ...previous,
                  firstName: parts[0] ?? "",
                  lastName: parts.slice(1).join(" "),
                }));
              }}
              className={inputClass}
              placeholder="First and last name"
              autoComplete="name"
              required
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="address-phone">
              Mobile number
              <span className="text-[#B89152]"> *</span>
            </label>
            <input
              id="address-phone"
              type="tel"
              inputMode="numeric"
              value={address.phone}
              onChange={(event) =>
                updateAddress(
                  "phone",
                  event.target.value.replace(/\D/g, "").slice(0, 10)
                )
              }
              className={inputClass}
              placeholder="10-digit mobile number"
              autoComplete="tel"
              maxLength={10}
              required
            />
            <p className="mt-1 text-xs text-[#6B665F]">
              May be used to assist delivery.
            </p>
          </div>

          {renderField("6-digit PIN code", "zip", true, "Enter PIN code")}
          {renderField(
            "Flat, house no., building, company, apartment",
            "street",
            true
          )}
          {renderField("Area, street, sector, village", "area", true)}
          {renderField("Landmark", "landmark", false, "e.g. near a hospital")}

          <div className="grid gap-5 sm:grid-cols-2">
            {renderField("Town / City", "city", true)}

            <div>
              <label className={labelClass} htmlFor="address-state">
                State
                <span className="text-[#B89152]"> *</span>
              </label>
              <select
                id="address-state"
                value={address.state}
                onChange={(event) =>
                  updateAddress("state", event.target.value)
                }
                className={inputClass}
                required
              >
                <option value="">Choose a state</option>
                {indianStates.map((stateName) => (
                  <option key={stateName} value={stateName}>
                    {stateName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-center gap-3 text-sm text-[#333333]">
            <input
              type="checkbox"
              checked={defaultAddress}
              onChange={(event) => setDefaultAddress(event.target.checked)}
              className="h-4 w-4 accent-[#B89152]"
            />
            Make this my default address
          </label>

          <div>
            <button
              type="button"
              onClick={() => setShowInstructions((value) => !value)}
              className="flex items-center gap-2 text-sm text-[#6B665F] underline underline-offset-4 transition hover:text-[#B89152]"
            >
              {showInstructions ? "Hide" : "Add"} delivery instructions
              <ChevronRight
                size={16}
                className={`transition-transform ${
                  showInstructions ? "rotate-90" : ""
                }`}
              />
            </button>

            {showInstructions && (
              <div className="mt-4">
                <label className={labelClass} htmlFor="address-instructions">
                  Delivery instructions (optional)
                </label>
                <textarea
                  id="address-instructions"
                  value={address.instructions}
                  onChange={(event) =>
                    updateAddress("instructions", event.target.value)
                  }
                  className={inputClass}
                  rows={3}
                  placeholder="Access notes, preferences, or other delivery details"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-sm bg-[#111111] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#B89152] hover:text-[#111111] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving && <LoaderCircle size={16} className="animate-spin" />}
              {saving
                ? "Saving..."
                : editingAddressId
                  ? "Save Address"
                  : "Add Address"}
            </button>

            <button
              type="button"
              onClick={resetAddressForm}
              disabled={saving}
              className="rounded-sm border border-[#E5DED4] px-6 py-3 text-sm text-[#6B665F] transition hover:border-[#B89152] hover:text-[#111111]"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    );
  }

  function renderAddressSection() {
    return (
      <div>
        <div className="mb-5">
          <h2 className="font-serif text-2xl text-[#211e1a]">My Addresses</h2>
          <p className="mt-1 text-xs text-[#6B665F]">Manage your saved delivery addresses.</p>
        </div>

        {addressFormOpen ? (
          renderAddressForm()
        ) : (
          <>
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setAddress(initialAddress);
                setEditingAddressId(null);
                setDefaultAddress(savedAddresses.length === 0);
                setShowInstructions(false);
                setAddressFormOpen(true);
                setNotice(null);
              }}
              className="flex w-full items-center gap-3 rounded-sm border border-[#E5DED4] bg-white px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-[0.12em] text-[#9B7544] transition-colors hover:border-[#B89152] hover:bg-[#B89152]/5 disabled:opacity-50"
            >
              <Plus size={19} strokeWidth={1.6} />
              Add a new address
            </button>

            {savedAddresses.length === 0 ? (
              <p className="mt-6 text-sm text-[#6B665F]">No saved addresses yet.</p>
            ) : (
              <div className="mt-6 divide-y divide-[#E5DED4] rounded-sm border border-[#E5DED4] bg-white">
                {savedAddresses.map((saved) => (
                  <article key={saved.id} className="relative px-4 py-4 sm:px-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="bg-[#F5F3F0] px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-[#6B665F]">Delivery address</span>
                        {saved.is_default && (
                          <span className="inline-flex items-center gap-1 bg-[#B89152]/10 px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-[#76562C]">
                            <Star size={11} /> Default
                          </span>
                        )}
                      </div>

                      <details className="wogue-address-menu relative shrink-0">
                        <summary aria-label={`Manage address for ${saved.full_name}`} className="flex size-8 cursor-pointer list-none items-center justify-center rounded-sm text-[#6B665F] hover:bg-[#F5F3F0] hover:text-[#111111] [&::-webkit-details-marker]:hidden">
                          <span aria-hidden="true" className="text-xl leading-none">⋮</span>
                        </summary>
                        <div className="absolute right-0 top-full z-20 mt-1 w-40 rounded-sm border border-[#E5DED4] bg-white p-1 shadow-md">
                          <button type="button" disabled={saving} onClick={() => editAddress(saved)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs hover:bg-[#F5F3F0] disabled:opacity-50">
                            <Pencil size={14} /> Edit
                          </button>
                          {!saved.is_default && (
                            <button type="button" disabled={saving} onClick={(event) => {
                              event.currentTarget.closest("details")?.removeAttribute("open");
                              void makeDefaultAddress(saved.id);
                            }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs hover:bg-[#F5F3F0] disabled:opacity-50">
                              <Star size={14} /> Set as default
                            </button>
                          )}
                          <button type="button" disabled={saving} onClick={(event) => {
                            event.currentTarget.closest("details")?.removeAttribute("open");
                            void removeAddress(saved.id);
                          }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-red-700 hover:bg-red-50 disabled:opacity-50">
                            <Trash2 size={14} /> Remove
                          </button>
                        </div>
                      </details>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold text-[#111111]">
                      <span>{saved.full_name}</span>
                      <span>{saved.phone}</span>
                    </div>
                    <p className="mt-2 max-w-2xl break-words text-sm leading-6 text-[#6B665F]">
                      {[saved.house_address, saved.area, saved.landmark, saved.city, saved.state].filter(Boolean).join(", ")}
                      {" – "}<strong className="font-semibold text-[#111111]">{saved.pincode}</strong>
                      {saved.country && `, ${saved.country}`}
                    </p>
                    {saved.delivery_instructions && (
                      <p className="mt-2 text-xs leading-5 text-[#6B665F]">Delivery notes: {saved.delivery_instructions}</p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  function renderContent() {
    if (section === "orders") {
      return (
        <div>
          <h2 className="text-xl font-medium text-[#111111]">Your Orders</h2>
          <p className="mt-2 text-sm leading-6 text-[#6B665F]">
            View your purchases and order updates.
          </p>
          <Link
            href="/order"
            className="mt-6 inline-flex rounded-full bg-[#111111] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#B89152] hover:text-[#111111]"
          >
            View Orders
          </Link>
        </div>
      );
    }

    if (section === "address") {
      return renderAddressSection();
    }

    if (section === "details") {
      const fields = [
        { label: "First Name", value: firstName, setter: setFirstName, required: true, autoComplete: "given-name" },
        { label: "Last Name", value: lastName, setter: setLastName, required: true, autoComplete: "family-name" },
        { label: "Phone Number", value: phone, setter: setPhone, required: true, autoComplete: "tel" },
        { label: "Screen Name", value: screenName, setter: setScreenName, required: false, autoComplete: "nickname" },
      ];
      const action = "inline-flex items-center gap-2 rounded-sm bg-[#111111] px-5 py-2.5 text-xs font-medium text-white transition hover:bg-[#c8a46a] hover:text-[#111111] disabled:opacity-50";
      return (
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-medium">Account Details</h2>
              <p className="mt-1 text-sm text-[#6B665F]">Manage your personal information.</p>
            </div>
            {!editingDetails && <button type="button" className={action} onClick={() => {
              setSnapshot({firstName, lastName, phone, gender, screenName});
              setEditingDetails(true);
              setNotice(null);
            }}><Pencil size={14} /> Edit</button>}
          </div>
          <form
            onSubmit={saveAccountDetails}
            className={`mt-5 rounded-sm border border-[#E5DED4] p-4 transition-opacity duration-300 sm:p-5 ${
              editingDetails
                ? "opacity-100"
                : "pointer-events-none opacity-60"
            }`}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map(field => (
                <label key={field.label} className="block text-xs font-medium">
                  {field.label} {field.required && <span className="text-[#9B7544]">*</span>}
                  <input value={field.value} onChange={event => field.setter(event.target.value)}
                    readOnly={!editingDetails || saving} required={field.required}
                    type={field.autoComplete === "tel" ? "tel" : "text"}
                    pattern={field.autoComplete === "tel" ? "[0-9]{10}" : undefined}
                    autoComplete={field.autoComplete}
                    className={inputClass + " mt-2 rounded-sm read-only:bg-[#fafafa]"} />
                </label>
              ))}
              <label className="sm:col-span-2 text-xs font-medium">
                Email Address <span className="text-[#9B7544]">*</span>
                <input value={email} type="email" readOnly className={inputClass + " mt-2 rounded-sm bg-[#fafafa]"} />
                <span className="mt-1 block text-[#6B665F]">Your sign-in email is read-only.</span>
              </label>
              <fieldset disabled={!editingDetails || saving} className="sm:col-span-2">
                <legend className={labelClass}>Gender (optional)</legend>
                <div className="flex flex-wrap gap-5 text-sm">
                  {["Male", "Female", "Other"].map(option => (
                    <label key={option} className="flex items-center gap-2">
                      <input type="radio" name="gender" checked={gender === option.toLowerCase()} onChange={() => setGender(option.toLowerCase())} className="accent-[#B89152]" />
                      {option}
                    </label>
                  ))}
                  {editingDetails && <button type="button" onClick={() => setGender("")} className="text-xs underline">Clear</button>}
                </div>
              </fieldset>
            </div>
            {editingDetails && <div className="mt-5 flex flex-wrap items-center gap-3">
              <button type="submit" disabled={saving} className={action}>{saving ? "Saving..." : "Save Changes"}</button>
              <button type="button" disabled={saving} className="rounded-sm border border-[#E5DED4] px-5 py-2.5 text-xs hover:border-[#B89152]" onClick={() => {
                setFirstName(snapshot.firstName); setLastName(snapshot.lastName);
                setPhone(snapshot.phone); setGender(snapshot.gender); setScreenName(snapshot.screenName);
                setEditingDetails(false); setNotice(null);
              }}>Cancel</button>
              <span className="text-xs text-[#6B665F]">* Required fields</span>
            </div>}
          </form>
          <section className="mt-6">
            <h3 className="mb-3 font-medium">FAQs</h3>
            <div className="divide-y divide-[#E5DED4] rounded-sm border border-[#E5DED4]">
              {[
                ["How do I update my personal details?", "Select Edit, make changes and select Save Changes."],
                ["How do I change my delivery address?", "Open My Address to manage saved addresses."],
                ["How do I change my password?", "Open Change Password in the account menu."],
              ].map(([question, answer]) => (
                <details key={question} className="px-4 py-3 text-sm">
                  <summary className="cursor-pointer">{question}</summary>
                  <p className="mt-2 text-xs text-[#6B665F]">{answer}</p>
                </details>
              ))}
            </div>
          </section>
          <section className="mt-6 border-t border-[#E5DED4] pt-4">
            <h3 className="font-medium">Manage Account</h3>
            <p className="mt-1 text-xs text-[#6B665F]">Temporarily deactivate or permanently delete your account.</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <button type="button" disabled={saving} onClick={() => openAccountAction("deactivate")} className="rounded-sm border border-[#111111] bg-white px-4 py-2 text-xs font-medium text-[#111111] transition-colors hover:border-[#B89152] hover:bg-[#c8a46a] disabled:opacity-50">Deactivate Account</button>
              <button type="button" disabled={saving} onClick={() => openAccountAction("delete")} className="rounded-sm border border-red-600 bg-white px-4 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-600 hover:text-white disabled:opacity-50">Delete Account</button>
            </div>
          </section>
        </div>
      );
    }

    return (
      <div>
        <h2 className="text-xl font-medium text-[#111111]">Change Password</h2>
        <p className="mt-2 text-sm leading-6 text-[#6B665F]">
          Choose a strong password to keep your account secure.
        </p>

        <form onSubmit={changePassword} className="mt-6 space-y-5">
          {[
            {
              label: "Current Password",
              value: currentPassword,
              setValue: setCurrentPassword,
              autoComplete: "current-password",
            },
            {
              label: "New Password",
              value: newPassword,
              setValue: setNewPassword,
              autoComplete: "new-password",
            },
            {
              label: "Confirm New Password",
              value: confirmPassword,
              setValue: setConfirmPassword,
              autoComplete: "new-password",
            },
          ].map((field) => (
            <div key={field.label}>
              <label
                className={labelClass}
                htmlFor={field.label.replaceAll(" ", "-")}
              >
                {field.label}
              </label>

              <div className="relative">
                <input
                  id={field.label.replaceAll(" ", "-")}
                  type={showPasswords ? "text" : "password"}
                  value={field.value}
                  onChange={(event) => field.setValue(event.target.value)}
                  className={`${inputClass} pr-12`}
                  autoComplete={field.autoComplete}
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  aria-label={
                    showPasswords ? "Hide passwords" : "Show passwords"
                  }
                  onClick={() => setShowPasswords((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B665F] transition hover:text-[#B89152]"
                >
                  {showPasswords ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>
          ))}

          <p className="text-xs leading-5 text-[#6B665F]">
            Use at least 8 characters. A combination of letters, numbers, and
            symbols is recommended.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-[#111111] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#B89152] hover:text-[#111111] disabled:opacity-50"
            >
              {saving && <LoaderCircle size={16} className="animate-spin" />}
              {saving ? "Updating..." : "Update Password"}
            </button>

            <button
              type="button"
              onClick={() => void sendPasswordReset()}
              disabled={saving}
              className="text-sm text-[#6B665F] underline underline-offset-4 transition hover:text-[#B89152] disabled:opacity-50"
            >
              Forgot password?
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (loading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-white">
        <LoaderCircle className="animate-spin text-[#B89152]" size={28} />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-5 py-12 text-[#111111]">
        <section className="w-full max-w-md rounded-md border border-[#E5DED4] bg-white p-6 sm:p-9">
          <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-[#6B665F]">
            Home / My Account
          </p>
          <h1 className="mt-3 font-serif text-3xl font-normal tracking-tight text-[#211e1a] sm:text-4xl">
            My Account
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#6B665F]">
            Sign in to view your orders, manage your address, and update your
            account details.
          </p>

          {notice && (
            <div
              role="alert"
              className="mt-6 rounded-sm border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {notice.text}
            </div>
          )}

          <form onSubmit={handleAccountLogin} className="mt-7 space-y-5">
            <div>
              <label htmlFor="account-login-email" className={labelClass}>
                Email Address
              </label>
              <input
                id="account-login-email"
                type="email"
                value={loginEmail}
                onChange={(event) => setLoginEmail(event.target.value)}
                className={inputClass}
                autoComplete="email"
                required
              />
            </div>

            <div>
              <label htmlFor="account-login-password" className={labelClass}>
                Password
              </label>
              <input
                id="account-login-password"
                type="password"
                value={loginPassword}
                onChange={(event) => setLoginPassword(event.target.value)}
                className={inputClass}
                autoComplete="current-password"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loginSaving}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#B89152] hover:text-[#111111] disabled:opacity-50"
            >
              {loginSaving && (
                <LoaderCircle size={16} className="animate-spin" />
              )}
              {loginSaving ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="mt-6 text-sm text-[#6B665F]">
            New to Wogue?{" "}
            <Link
              href="/"
              className="font-medium text-[#111111] underline underline-offset-4 hover:text-[#B89152]"
            >
              Return to Shop
            </Link>
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white text-[#111111]">
      <div className="mx-auto max-w-[1440px] px-5 pt-7 pb-3 md:px-8 md:pt-9 md:pb-4 lg:px-10">
        <section className="mb-2 border-b border-[#E5DED4] pb-6 md:mb-3">
        <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-[#6B665F]">
          Home / My Account
        </p>
        <h1 className="mt-3 font-serif text-3xl font-normal tracking-tight text-[#211e1a] sm:text-4xl">
          My Account
        </h1>
      </section>

      </div>
      

      <section className="mx-auto grid max-w-6xl gap-8 px-5 pt-2 pb-10 sm:px-8 sm:pt-3 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-16 lg:pb-14">
        <aside>
          <div className="overflow-hidden rounded-sm border border-[#E5DED4] bg-white">
            <div className="border-b border-[#E5DED4] bg-white px-4 py-4">
              <p className="truncate text-sm font-semibold">
                {shippingName || user.name || "My Account"}
              </p>
              <p className="mt-1 truncate text-xs text-[#6B665F]">
                {user.email}
              </p>
            </div>

            <nav className="divide-y divide-[#E5DED4]">
              {navigation.map((item) => {
                const Icon = item.icon;
                const selected = section === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      setNotice(null);
                    }}
                    className={`flex w-full items-center gap-3 px-4 py-4 text-left text-sm transition-colors ${
                      selected
                        ? "border-l-2 border-[#B89152] bg-white font-medium text-[#111111]"
                        : "border-l-2 border-transparent text-[#6B665F] hover:bg-white hover:text-[#111111]"
                    }`}
                  >
                    <Icon
                      size={17}
                      strokeWidth={1.7}
                      className={selected ? "text-[#B89152]" : ""}
                    />
                    <span className="flex-1">{item.label}</span>
                    <ChevronRight size={15} className="opacity-50" />
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => void logout()}
                disabled={saving}
                className="flex w-full items-center gap-3 border-l-2 border-transparent px-4 py-4 text-left text-sm text-[#6B665F] transition-colors hover:bg-white hover:text-[#111111] disabled:opacity-50"
              >
                <LogOut size={17} strokeWidth={1.7} />
                Logout
              </button>
            </nav>
          </div>
        </aside>

        <section className="min-w-0">
          {notice && (
            <div
              role={notice.type === "error" ? "alert" : "status"}
              className={`mb-6 flex items-start gap-2 rounded-sm border px-4 py-3 text-sm ${
                notice.type === "success"
                  ? "border-[#B89152]/50 bg-[#FDE6B3]/30 text-[#111111]"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {notice.type === "success" ? (
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
              ) : (
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
              )}
              <p>{notice.text}</p>
            </div>
          )}

          {renderContent()}
        </section>
      </section>
      <dialog
        ref={accountDialog}
        aria-labelledby="account-action-title"
        onClose={() => {
          setActionPassword("");
          setActionConfirmation("");
          setShowActionPassword(false);
          setActionError("");
        }}
        onCancel={(event) => {
          event.preventDefault();
          closeAccountAction();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-sm border border-[#E5DED4] bg-white p-6 text-[#111111] shadow-xl backdrop:bg-black/40"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-[#9B7544]">Wogue Account</p>
            <h2 id="account-action-title" className="font-serif text-2xl">
              {actionSuccess ? "Account updated" : accountAction === "delete" ? "Delete Account" : "Deactivate Account"}
            </h2>
          </div>
          <button type="button" aria-label="Close" disabled={actionBusy} onClick={closeAccountAction} className="p-1 text-[#6B665F] hover:text-black disabled:opacity-50">
            <X size={20} />
          </button>
        </div>

        {actionSuccess ? (
          <div className="mt-5 space-y-4">
            <p role="status" className="flex items-start gap-2 text-sm text-[#52765B]">
              <CheckCircle2 size={18} className="shrink-0" /> {actionSuccess}
            </p>
            <button type="button" disabled={actionBusy} onClick={closeAccountAction} className="w-full rounded-sm bg-[#111111] px-4 py-3 text-xs font-medium text-white hover:bg-[#c8a46a] hover:text-[#111111] disabled:opacity-50">
              Return to Home
            </button>
          </div>
        ) : (
          <form onSubmit={submitAccountAction} className="mt-4 space-y-4">
            <p className="text-sm leading-6 text-[#6B665F]">
              {accountAction === "delete"
                ? "Your profile, saved addresses and reviews will be permanently removed. Historical order records will be retained. This action cannot be undone."
                : "Your account access will be suspended for 30 days. Your profile, saved addresses and orders will be retained."}
            </p>
            <div className="border-t border-[#E5DED4] pt-4">
              <label htmlFor="action-password" className={labelClass}>Current password *</label>
              <div className="relative">
                <input id="action-password" type={showActionPassword ? "text" : "password"} autoComplete="current-password" required disabled={actionBusy} value={actionPassword} onChange={(event) => setActionPassword(event.target.value)} className={inputClass + " pr-12"} />
                <button type="button" disabled={actionBusy} aria-label={showActionPassword ? "Hide password" : "Show password"} onClick={() => setShowActionPassword(!showActionPassword)} className="absolute inset-y-0 right-0 flex items-center px-3 text-[#6B665F]">
                  {showActionPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="action-confirmation" className={labelClass}>Type {accountAction.toUpperCase()} to confirm *</label>
              <input id="action-confirmation" value={actionConfirmation} onChange={(event) => setActionConfirmation(event.target.value)} disabled={actionBusy} required autoComplete="off" spellCheck={false} className={inputClass} />
            </div>
            {actionError && <p role="alert" className="text-xs text-red-700">{actionError}</p>}
            <div className="flex gap-3 pt-1">
              <button type="button" disabled={actionBusy} onClick={closeAccountAction} className="flex-1 rounded-sm border border-[#E5DED4] px-4 py-3 text-xs hover:border-[#B89152] disabled:opacity-50">Cancel</button>
              <button type="submit" disabled={actionBusy || !actionPassword || actionConfirmation !== accountAction.toUpperCase()} className={`flex flex-1 items-center justify-center gap-2 rounded-sm px-4 py-3 text-xs font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${accountAction === "delete" ? "bg-red-700 hover:bg-red-800" : "bg-[#111111] hover:bg-[#c8a46a] hover:text-[#111111]"}`}>
                {actionBusy && <LoaderCircle size={15} className="animate-spin" />}
                {actionBusy ? "Please wait..." : accountAction === "delete" ? "Delete Account" : "Deactivate Account"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </main>
  );
}