"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { ArrowLeft, X } from "lucide-react";
import { supabase } from "@/lib/supabase";

type PhoneAuthModalProps = {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
};

type AuthMode = "sign-in" | "sign-up";

function getPasswordStrength(password: string) {
  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[a-z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];

  const score = checks.filter(Boolean).length;

  let label = "Very weak";
  let color = "bg-red-500";
  let textColor = "text-red-600";

  if (score >= 5) {
    label = "Strong";
    color = "bg-green-500";
    textColor = "text-green-600";
  } else if (score === 4) {
    label = "Good";
    color = "bg-lime-500";
    textColor = "text-lime-600";
  } else if (score === 3) {
    label = "Fair";
    color = "bg-yellow-500";
    textColor = "text-yellow-600";
  } else if (score === 2) {
    label = "Weak";
    color = "bg-orange-500";
    textColor = "text-orange-600";
  }

  return { score, label, color, textColor };
}

async function saveProfile(user: User, preferredName: string) {
  const metadataName = user.user_metadata?.full_name;

  const fullName =
    preferredName.trim() ||
    (typeof metadataName === "string" ? metadataName.trim() : "");

  const profile: {
    id: string;
    updated_at: string;
    full_name?: string;
  } = {
    id: user.id,
    updated_at: new Date().toISOString(),
  };

  if (fullName) {
    profile.full_name = fullName;
  }

  const { error } = await supabase
    .from("profiles")
    .upsert(profile, { onConflict: "id" });

  if (error) {
    throw error;
  }
}

export default function PhoneAuthModal({
  open,
  onClose,
  onSuccess,
}: PhoneAuthModalProps) {
  const router = useRouter();

  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const passwordStrength = getPasswordStrength(password);

  function closeModal() {
    if (loading) return;

    setError("");
    setMessage("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setMode("sign-in");
    onClose();
  }

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !loading) {
        closeModal();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };

    // closeModal uses current modal state and callbacks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, loading]);


  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError("");
    setMessage("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError("Please enter your email address.");
      return;
    }

    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    if (mode === "sign-up") {
      if (name.trim().length < 2) {
        setError("Please enter your full name.");
        return;
      }

      if (passwordStrength.score < 5) {
        setError(
          "Use at least 8 characters, uppercase and lowercase letters, a number, and a special character."
        );
        return;
      }

      if (password !== confirmPassword) {
        setError("Your passwords do not match.");
        return;
      }
    }

    setLoading(true);

    try {
      if (mode === "sign-up") {
        const { data, error: signUpError } =
          await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: {
              data: {
                full_name: name.trim(),
              },
            },
          });

        if (signUpError) throw signUpError;

        if (!data.user) {
          throw new Error(
            "Your account could not be created. Please try again."
          );
        }

        if (!data.session) {
          setMessage(
            "Account created. Check your email for the confirmation link, then sign in."
          );
          return;
        }

        await saveProfile(data.user, name);

        onSuccess?.();
        setPassword("");
        setConfirmPassword("");
        setMode("sign-in");
        onClose();

        router.replace("/");
        return;
      }

      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

      if (signInError) throw signInError;

      if (!data.user) {
        throw new Error("Sign-in failed. Please try again.");
      }

      await saveProfile(data.user, "");

      onSuccess?.();
      setPassword("");
      setConfirmPassword("");
      setMode("sign-in");
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      inert={!open}
      aria-hidden={!open}
      className={`fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-3 backdrop-blur-sm transition-[opacity,visibility] duration-[250ms] ease-in-out motion-reduce:transition-none ${
        open
          ? "visible opacity-100"
          : "invisible pointer-events-none opacity-0"
      }`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
          closeModal();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal={open ? true : undefined}
        aria-labelledby="auth-modal-title"
        className={`relative my-auto max-h-[95dvh] w-full max-w-sm overflow-y-auto rounded-xl bg-white p-4 shadow-2xl transition-[transform,opacity] duration-[250ms] ease-in-out motion-reduce:transition-none sm:p-5 ${
          open
            ? "scale-100 opacity-100"
            : "scale-[0.96] opacity-0"
        }`}
      >
        <button
          type="button"
          onClick={closeModal}
          disabled={loading}
          aria-label="Close"
          className="absolute right-3 top-3 rounded-full p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-black disabled:opacity-50"
        >
          <X size={18} />
        </button>

        <button
          type="button"
          onClick={closeModal}
          disabled={loading}
          className="mb-3 inline-flex items-center gap-1.5 text-xs text-gray-500 transition hover:text-black"
        >
          <ArrowLeft size={14} />
          Back to store
        </button>

        <div className="mb-4">
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-gray-500">
            Wogue
          </p>

          <h2
            id="auth-modal-title"
            className="text-lg font-semibold tracking-tight text-gray-900"
          >
            {mode === "sign-in"
              ? "Welcome back"
              : "Create your account"}
          </h2>

          <p className="mt-1 text-xs leading-4 text-gray-500">
            {mode === "sign-in"
              ? "Sign in to continue shopping."
              : "Create an account to get started."}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs leading-4 text-red-700"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="mb-3 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-xs leading-4 text-green-800"
          >
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === "sign-up" && (
            <div>
              <label
                htmlFor="auth-name"
                className="mb-1 block text-xs font-medium text-gray-700"
              >
                Full name
              </label>

              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Enter your full name"
                required
                minLength={2}
                disabled={loading}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-xs text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-black focus:ring-1 focus:ring-black disabled:bg-gray-100"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="mb-1 block text-xs font-medium text-gray-700"
            >
              Email address
            </label>

            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
              disabled={loading}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-xs text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-black focus:ring-1 focus:ring-black disabled:bg-gray-100"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="mb-1 block text-xs font-medium text-gray-700"
            >
              Password
            </label>

            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                autoComplete={
                  mode === "sign-in"
                    ? "current-password"
                    : "new-password"
                }
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
                minLength={8}
                disabled={loading}
                className="w-full rounded-md border border-gray-300 px-3 py-2 pr-14 text-xs text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-black focus:ring-1 focus:ring-black disabled:bg-gray-100"
              />

              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                disabled={loading}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-medium text-gray-500 hover:text-black"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            {mode === "sign-up" && password.length > 0 && (
              <div className="mt-2 space-y-1.5">
                <div
                  className="flex gap-1"
                  aria-label={`Password strength: ${passwordStrength.label}`}
                >
                  {Array.from({ length: 5 }).map((_, index) => (
                    <div
                      key={index}
                      className={`h-1 flex-1 rounded-full transition-colors ${
                        index < passwordStrength.score
                          ? passwordStrength.color
                          : "bg-gray-200"
                      }`}
                    />
                  ))}
                </div>

                <p className="text-[10px] font-medium text-gray-600">
                  Strength:{" "}
                  <span className={passwordStrength.textColor}>
                    {passwordStrength.label}
                  </span>
                </p>
              </div>
            )}
          </div>

          {mode === "sign-up" && (
            <div>
              <label
                htmlFor="auth-confirm-password"
                className="mb-1 block text-xs font-medium text-gray-700"
              >
                Confirm password
              </label>

              <input
                id="auth-confirm-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) =>
                  setConfirmPassword(event.target.value)
                }
                placeholder="Re-enter your password"
                required
                minLength={8}
                disabled={loading}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-xs text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-black focus:ring-1 focus:ring-black disabled:bg-gray-100"
              />

              {confirmPassword.length > 0 && (
                <p
                  className={`mt-1 text-[10px] ${
                    password === confirmPassword
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {password === confirmPassword
                    ? "Passwords match"
                    : "Passwords do not match"}
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={
              loading ||
              (mode === "sign-up" &&
                (passwordStrength.score < 5 ||
                  password !== confirmPassword))
            }
            className="flex w-full items-center justify-center rounded-md bg-black px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : mode === "sign-in"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-gray-600">
          {mode === "sign-in"
            ? "Don't have an account?"
            : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() =>
              changeMode(
                mode === "sign-in" ? "sign-up" : "sign-in"
              )
            }
            disabled={loading}
            className="font-semibold text-black underline underline-offset-2 hover:text-gray-600 disabled:opacity-50"
          >
            {mode === "sign-in" ? "Create one" : "Sign in"}
          </button>
        </p>

        <p className="mt-3 text-center text-[10px] leading-4 text-gray-400">
          By continuing, you agree to our{" "}
          <Link
            href="/terms"
            className="underline underline-offset-2 hover:text-gray-600"
          >
            Terms
          </Link>{" "}
          and{" "}
          <Link
            href="/privacy"
            className="underline underline-offset-2 hover:text-gray-600"
          >
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}