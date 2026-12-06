"use client";

import { useEffect, useState, useRef, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ChevronRight, Package, Search, MapPin, Truck, X, CheckCircle2, Circle, LoaderCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";

type OrderItem = {
  id: number;
  name: string;
  brand?: string;
  image?: string;
  price: number | string;
  quantity: number;
  size?: string;
};

type SavedOrder = {
  id: number;
  order_number: string;
  created_at: string;
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  payment_method: string;
  payment_status: string;
  subtotal: number | string;
  shipping: number | string;
  total: number | string;
  status: string;
  items: OrderItem[];
  cancellation_reason: string | null;
  cancelled_at: string | null;
};

const columns = "id, order_number, created_at, customer_name, email, phone, address, city, state, pincode, payment_method, payment_status, subtotal, shipping, total, status, items, cancellation_reason, cancelled_at";
const stages = ["Order placed", "Confirmed", "Packed", "Shipped", "Out for delivery", "Delivered"];
const reasons = ["Ordered by mistake", "Incorrect size", "Incorrect delivery address", "Changed my mind", "Other reason"];
const primary = "inline-flex items-center justify-center gap-2 rounded-sm bg-[#111111] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#c8a46a] hover:text-[#111111] disabled:opacity-50";
const outline = "inline-flex items-center justify-center gap-2 rounded-sm border border-[#E5DED4] px-4 py-3 text-xs font-medium transition-colors hover:border-[#B89152]";
const danger = "inline-flex items-center justify-center gap-2 rounded-sm border border-red-600 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-red-700 transition-colors hover:bg-red-700 hover:text-white disabled:opacity-50";

function normalized(value: string) { return value.trim().toLowerCase(); }
function price(value: number | string) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `₹${amount.toLocaleString("en-IN")}` : "—";
}
function date(value: string) {
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}
function canCancel(order: SavedOrder) {
  return ["order placed", "confirmed"].includes(normalized(order.status))
    && normalized(order.payment_method) === "cash on delivery"
    && normalized(order.payment_status) === "pending";
}
function statusColor(status: string) {
  return ["cancelled", "canceled", "returned"].includes(normalized(status)) ? "text-red-700"
    : normalized(status) === "delivered" ? "text-[#52765B]" : "text-[#9B7544]";
}
function Item({ item }: { item: OrderItem }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="relative h-24 w-[74px] shrink-0 overflow-hidden rounded-sm bg-[#F5F3F0]">
        {item.image ? <Image src={item.image} alt={item.name} fill sizes="74px" className="object-contain" /> : <Package className="absolute inset-0 m-auto text-[#B89152]" size={24}/>}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[9px] font-semibold uppercase tracking-widest text-[#9B7544]">{item.brand || "WOGUE"}</p>
        <p className="mt-1 break-words text-sm font-medium">{item.name}</p>
        <p className="mt-1 text-xs text-[#6B665F]">{item.size ? `Size: ${item.size} · ` : ""}Qty: {item.quantity}</p>
        <p className="mt-1.5 text-sm font-semibold">{price(Number(item.price) * item.quantity)}</p>
      </div>
    </div>
  );
}

export default function OrderPage() {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const detail = selectedId !== null;
  const [orders, setOrders] = useState<SavedOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [tracking, setTracking] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const cancellationLock = useRef(false);

  useEffect(() => {
    let active = true;
    let generation = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function load() {
      const version = ++generation;
      setLoading(true);
      try {
        const { data: { session }, error: authError } = await supabase.auth.getSession();
        if (!active || version !== generation) return;
        if (authError) throw authError;
        setSignedIn(Boolean(session?.user));
        if (!session?.user) {
          setOrders([]);
          setSelectedId(null);
          setMessage("Please sign in to view your orders.");
          return;
        }
        const { data, error } = await supabase.from("orders").select(columns)
          .eq("user_id", session.user.id).order("created_at", { ascending: false });
        if (!active || version !== generation) return;
        if (error) {
          console.error("Supabase order query failed:", {
            message: error.message,
            details: error.details,
            hint: error.hint,
            code: error.code,
          });

          throw new Error(error.message);
        }
        const rows = (data ?? []) as SavedOrder[];
        setOrders(rows.map(row => ({ ...row, items: Array.isArray(row.items) ? row.items : [] })));
        setMessage(rows.length ? "" : "You haven't placed an order yet.");
      } catch (error) {
        if (!active || version !== generation) return;
        console.error("Unable to load orders:", error);
        setOrders([]);
        setMessage("We couldn't load your orders. Please try again later.");
      } finally {
        if (active && version === generation) setLoading(false);
      }
    }
    function refresh() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { void load(); }, 0);
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange(refresh);
    refresh();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, []);

  const order = orders.find(row => row.id === selectedId);
  const visible = orders.filter(row => {
    const matches = [row.order_number, ...row.items.map(item => item.name)].join(" ").toLowerCase().includes(search.trim().toLowerCase());
    return matches && (filter === "all" || normalized(row.status) === filter);
  });

  async function cancelOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!order || !reason || !canCancel(order) || cancellationLock.current) return;
    cancellationLock.current = true;
    setBusy(true);
    setActionError("");
    try {
      const { error } = await supabase.rpc("wogue_cancel_order", { p_order_id: order.id, p_reason: reason });
      if (error) throw new Error(error.message);
      const { data, error: refreshError } = await supabase.from("orders").select(columns).eq("id", order.id).single();
      if (!refreshError && data) setOrders(previous => previous.map(row => row.id === order.id ? { ...(data as SavedOrder), items: Array.isArray(data.items) ? data.items : [] } : row));
      else setOrders(previous => previous.map(row => row.id === order.id ? { ...row, status: "Cancelled", cancellation_reason: reason } : row));
      dialog.current?.close();
      setNotice("Your order has been cancelled.");
      setTracking(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Unable to cancel this order.");
    } finally {
      cancellationLock.current = false;
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-white px-5 py-7 text-[#111111] md:px-8 lg:px-10">
      <div className="mx-auto max-w-[1440px]">
        {detail && <button type="button" onClick={() => { setSelectedId(null); setTracking(false); setNotice(""); }} className="mb-3 inline-flex items-center gap-2 text-xs text-[#6B665F] hover:text-[#B89152]"><ArrowLeft size={15}/> Back to My Orders</button>}
        <section className="mb-6 flex items-end justify-between gap-3 border-b border-[#E5DED4] pb-6">
          <div><h1 className="font-serif text-3xl md:text-4xl">{detail ? "Order Details" : "My Orders"}</h1>
            {detail && order && <p className="mt-2 text-xs text-[#6B665F]">Order ID: {order.order_number}</p>}
          </div>
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#6B665F]">{detail ? "Your purchase" : "Order History"}</p>
        </section>
        {loading ? <p role="status" className="flex items-center justify-center gap-2 py-20 text-sm text-[#6B665F]"><LoaderCircle className="animate-spin" size={18}/> Loading your orders...</p>
          : !signedIn || orders.length === 0 ? (
            <div className="py-16 text-center">
              <Package className="mx-auto text-[#B89152]" size={36}/>
              <h2 className="mt-4 font-serif text-xl">{message}</h2>
              <Link href={!signedIn ? "/account" : detail ? "/order" : "/"} className={primary + " mt-5"}>{!signedIn ? "Sign in" : detail ? "Back to orders" : "Continue shopping"}</Link>
            </div>
          ) : !detail ? (
            <section className="mx-auto max-w-4xl">
              <div className="mb-4 flex flex-wrap gap-2">
                <label className="flex min-w-[180px] flex-1 items-center gap-2 rounded-sm border border-[#E5DED4] px-3">
                  <Search size={16} className="text-[#6B665F]"/>
                  <input aria-label="Search orders" placeholder="Search your orders" value={search} onChange={e => setSearch(e.target.value)} className="min-w-0 flex-1 py-2.5 text-sm outline-none"/>
                </label>
                <select aria-label="Filter by order status" value={filter} onChange={e => setFilter(e.target.value)} className="rounded-sm border border-[#E5DED4] bg-white px-3 py-2 text-xs">
                  <option value="all">All orders</option>
                  {[...stages, "Cancelled", "Returned"].map(stage => <option key={stage} value={normalized(stage)}>{stage}</option>)}
                </select>
              </div>
              {visible.length === 0 ? <p className="py-10 text-center text-sm text-[#6B665F]">No matching orders.</p> : (
                <div className="divide-y divide-[#E5DED4] rounded-sm border border-[#E5DED4]">
                  {visible.map(row => (
                    <button type="button" key={row.id} onClick={() => { setSelectedId(row.id); setTracking(false); setNotice(""); }} className="block w-full p-4 text-left transition hover:bg-[#FAFAFA] sm:p-5">
                      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                        <Package size={15} className={statusColor(row.status)}/>
                        <span className={`font-medium ${statusColor(row.status)}`}>{row.status}</span>
                        <span className="ml-auto text-[#6B665F]">{date(row.created_at)}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="min-w-0 flex-1 space-y-3">{row.items.map((item,index) => <Item key={`${item.id}-${index}`} item={item}/>)}{row.items.length === 0 && <p className="text-sm">Item details unavailable</p>}</div>
                        <ChevronRight size={20} className="shrink-0 text-[#6B665F]"/>
                      </div>
                      <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-[#6B665F]"><span>{row.order_number}</span><span>Total: <b className="text-[#111111]">{price(row.total)}</b></span></div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          ) : order ? (
            <section className="mx-auto max-w-5xl space-y-4">
              {notice && <p role="status" className="rounded-sm border border-[#B89152]/40 p-3 text-sm text-[#52765B]">{notice}</p>}
              <div className="rounded-sm border border-[#E5DED4] p-4 sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-3"><span className={`text-sm font-medium ${statusColor(order.status)}`}>{order.status}</span><span className="text-xs text-[#6B665F]">{date(order.created_at)}</span></div>
                <div className="space-y-4">{order.items.map((item,index) => <Item key={`${item.id}-${index}`} item={item}/>)}{order.items.length === 0 && <p className="text-sm text-[#6B665F]">Item details unavailable.</p>}</div>
                <div className="mt-4 grid gap-3 border-t border-[#E5DED4] pt-4 sm:grid-cols-2">
                  <button type="button" className={primary} aria-expanded={tracking} onClick={() => setTracking(value => !value)}><Truck size={16}/> Track Order</button>
                  <button type="button" className={danger} disabled={!canCancel(order)} onClick={() => { setReason(""); setActionError(""); dialog.current?.showModal(); }}><X size={16}/> Cancel Order</button>
                </div>
                {!canCancel(order) && <p className="mt-2 text-xs text-[#6B665F]">Cancellation is available only for unpaid Cash on Delivery orders before packing.</p>}
              </div>
              {tracking && <div className="rounded-sm border border-[#E5DED4] p-4 sm:p-5">
                <h2 className="font-serif text-xl">Track Order</h2>
                <p className="mt-1 text-xs text-[#6B665F]">Current status: {order.status}</p>
                {stages.some(stage => normalized(stage) === normalized(order.status)) ? (
                  <ol className="mt-4 space-y-4">
                    {stages.map((stage,index) => {
                      const currentIndex = stages.findIndex(value => normalized(value) === normalized(order.status));
                      const reached = index <= currentIndex;
                      return <li key={stage} className={`flex items-center gap-3 text-sm ${reached ? "text-[#111111]" : "text-[#81796F]"}`}>{reached ? <CheckCircle2 size={18} className="text-[#B89152]"/> : <Circle size={18} className="text-[#D9D3CB]"/>}{stage}{index === currentIndex && <span className="text-[10px] text-[#9B7544]">CURRENT</span>}</li>;
                    })}
                  </ol>
                ) : <p className="mt-4 text-sm">{order.status}{order.cancellation_reason && ` · ${order.cancellation_reason}`}</p>}
                <p className="mt-4 text-xs text-[#6B665F]">Tracking reflects recorded order status, not live courier location.</p>
              </div>}
              {order.cancellation_reason && <div className="rounded-sm border border-red-200 p-4 text-sm"><p className="font-medium text-red-700">Cancellation details</p><p className="mt-1 text-[#6B665F]">{order.cancellation_reason}{order.cancelled_at && ` · ${date(order.cancelled_at)}`}</p></div>}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-sm border border-[#E5DED4] p-4 sm:p-5">
                  <h2 className="flex items-center gap-2 font-serif text-xl"><MapPin size={18} className="text-[#B89152]"/> Shipping Address</h2>
                  <p className="mt-3 text-sm font-semibold">{order.customer_name}</p><p className="mt-1 whitespace-pre-line break-words text-sm leading-6 text-[#6B665F]">{order.address}{"\n"}{order.city}, {order.state} – {order.pincode}</p>
                  <p className="mt-2 break-words text-xs text-[#6B665F]">{order.phone} · {order.email}</p>
                </div>
                <div className="rounded-sm border border-[#E5DED4] p-4 sm:p-5">
                  <h2 className="font-serif text-xl">Price Details</h2>
                  <dl className="mt-4 space-y-3 text-sm">
                    {[["Subtotal",price(order.subtotal)],["Delivery charge",Number(order.shipping) === 0 ? "FREE" : price(order.shipping)],["Payment method",order.payment_method],["Payment status",order.payment_status]].map(([label,value]) => <div className="flex justify-between gap-3" key={label}><dt className="text-[#6B665F]">{label}</dt><dd className="text-right capitalize">{value}</dd></div>)}
                    <div className="flex justify-between border-t border-[#E5DED4] pt-3 font-semibold"><dt>Total Amount</dt><dd>{price(order.total)}</dd></div>
                  </dl>
                </div>
              </div>
              <dialog ref={dialog} aria-labelledby="cancel-order-title" onCancel={event => { if (busy) event.preventDefault(); }} className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-sm border border-[#E5DED4] bg-white p-5 backdrop:bg-black/40">
                <form onSubmit={cancelOrder}>
                  <h2 id="cancel-order-title" className="font-serif text-xl">Cancel Order</h2>
                  <p className="mt-2 text-xs leading-5 text-[#6B665F]">This cancels the entire order, including all products. Choose a reason to continue.</p>
                  <fieldset disabled={busy} className="mt-4 space-y-3">
                    <legend className="mb-3 text-xs font-medium">Reason for cancellation *</legend>
                    {reasons.map(value => <label key={value} className="flex items-center gap-2 text-sm"><input required type="radio" name="reason" value={value} checked={reason === value} onChange={() => setReason(value)} className="accent-[#B89152]"/>{value}</label>)}
                  </fieldset>
                  {actionError && <p role="alert" className="mt-3 text-xs text-red-700">{actionError}</p>}
                  <div className="mt-5 flex flex-wrap gap-3"><button disabled={busy} type="button" className={outline + " flex-1"} onClick={() => dialog.current?.close()}>Keep Order</button><button disabled={busy || !reason} type="submit" className={danger + " flex-1"}>{busy ? "Cancelling..." : "Confirm Cancellation"}</button></div>
                </form>
              </dialog>
            </section>
          ) : <p className="py-10 text-center text-sm">Order not found.</p>}
      </div>
    </main>
  );
}
