"use client";

import React, { useState } from "react";
import { X, CheckCircle2, Loader2, AlertCircle, Tag, LogIn } from "lucide-react";

declare global {
  interface Window {
    Razorpay: any;
  }
}

const GATEWAY_URL = import.meta.env.VITE_GATEWAY_URL || "http://localhost:8000";

interface BillingModalProps {
  isOpen: boolean;
  onClose: () => void;
  planId: string;
  planName: string;
  monthlyPrice: string;
  yearlyPrice: string;
  defaultPeriod?: "monthly" | "yearly";
  onSuccess?: () => void;
}

export const BillingModal: React.FC<BillingModalProps> = ({
  isOpen,
  onClose,
  planId,
  planName,
  monthlyPrice,
  yearlyPrice,
  defaultPeriod = "yearly",
  onSuccess,
}) => {
  const [period, setPeriod] = useState<"monthly" | "yearly">(defaultPeriod);
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState<{
    code: string;
    percent: number;
    paise: number;
    instant: boolean;
  } | null>(null);

  const [couponLoading, setCouponLoading] = useState(false);
  const [payLoading, setPayLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  if (!isOpen) return null;

  const isAddon = planId.startsWith("addon_");
  const planKey = isAddon ? planId : `${planId}_${period}`;

  const getAuthToken = (): string => {
    if (typeof window === "undefined") return "";
    return (
      localStorage.getItem("arcauth_token") ||
      localStorage.getItem("authx_token") ||
      localStorage.getItem("token") ||
      sessionStorage.getItem("arcauth_token") ||
      sessionStorage.getItem("token") ||
      ""
    );
  };

  const safeFetchJson = async (url: string, bodyObj: any) => {
    const token = getAuthToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(bodyObj),
    });

    const text = await res.text();
    let data: any = {};
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text || `HTTP Error ${res.status}` };
    }

    return { ok: res.ok, status: res.status, data };
  };

  const applyCoupon = async () => {
    if (!coupon.trim()) return;

    const token = getAuthToken();
    if (!token) {
      setError("Please log in first to apply coupons and upgrade.");
      return;
    }

    setCouponLoading(true);
    setError("");

    try {
      const { ok, data } = await safeFetchJson(`${GATEWAY_URL}/api/billing/coupons/apply`, {
        code: coupon.trim(),
        plan_id: planKey,
      });

      if (!ok || !data.valid) {
        setError(data.error || "Invalid coupon code");
        return;
      }

      setDiscount({
        code: data.code,
        percent: data.discount_percent,
        paise: data.discounted_paise,
        instant: data.instant_upgrade || false,
      });

      if (data.instant_upgrade) {
        setDone("🎉 Plan upgraded instantly!");
        setTimeout(() => {
          onSuccess?.();
          onClose();
        }, 1500);
      }
    } catch (e: any) {
      setError("Failed to apply coupon: " + (e.message || "Network error"));
    } finally {
      setCouponLoading(false);
    }
  };

  const pay = async () => {
    const token = getAuthToken();
    if (!token) {
      setError("You are not logged in. Redirecting to login page...");
      setTimeout(() => {
        window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`;
      }, 1200);
      return;
    }

    if (!window.Razorpay) {
      setError("Razorpay SDK not loaded. Please refresh the page and try again.");
      return;
    }

    setPayLoading(true);
    setError("");

    try {
      const { ok, data: order } = await safeFetchJson(`${GATEWAY_URL}/api/billing/razorpay/create-order`, {
        plan_id: planKey,
        coupon_code: discount?.code ?? coupon.trim(),
      });

      if (!ok || order.error) {
        throw new Error(order.error || "Failed to create payment order");
      }

      const rzp = new window.Razorpay({
        key: order.key_id,
        amount: order.amount_paise,
        currency: order.currency || "INR",
        name: "ArcOps Cloud",
        description: `${planName} (${period})`,
        order_id: order.order_id,
        prefill: {
          name: order.user_name || "",
          email: order.user_email || "",
        },
        theme: {
          color: "#7c3aed",
          backdrop_color: "rgba(9, 6, 21, 0.85)",
        },
        modal: {
          backdropclose: false,
          ondismiss: () => setPayLoading(false),
        },
        handler: async (res: any) => {
          try {
            const { ok: vOk, data: vd } = await safeFetchJson(`${GATEWAY_URL}/api/billing/razorpay/verify-payment`, {
              razorpay_payment_id: res.razorpay_payment_id,
              razorpay_order_id: res.razorpay_order_id,
              razorpay_signature: res.razorpay_signature,
              plan_id: planKey,
              coupon_code: discount?.code ?? coupon.trim(),
            });

            if (vOk && vd.success) {
              setDone("✅ Payment verified! Plan upgraded.");
              setTimeout(() => {
                onSuccess?.();
                onClose();
              }, 1200);
            } else {
              setError(vd.error || "Verification failed. Please contact support.");
            }
          } catch (e: any) {
            setError(e.message || "Verification error");
          } finally {
            setPayLoading(false);
          }
        },
      });

      rzp.on("payment.failed", (res: any) => {
        setError(res.error?.description || "Payment failed");
        setPayLoading(false);
      });

      try {
        rzp.open();
      } catch (openErr: any) {
        setError("Failed to open Razorpay checkout popup: " + (openErr.message || openErr));
      } finally {
        setPayLoading(false);
      }
    } catch (e: any) {
      setError(e.message || "Failed to start payment");
      setPayLoading(false);
    }
  };

  const price = isAddon ? monthlyPrice : period === "yearly" ? yearlyPrice : monthlyPrice;
  const isLoggedIn = !!getAuthToken();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-sm bg-zinc-950 border border-zinc-800 rounded-2xl p-6 space-y-5 shadow-2xl relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-500 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div>
          <p className="text-xs text-zinc-500 uppercase tracking-widest font-bold mb-1">Upgrade</p>
          <h2 className="text-lg font-bold text-white">{planName}</h2>
        </div>

        {/* Not Logged In Warning */}
        {!isLoggedIn && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs flex items-center justify-between">
            <span>You need to log in to complete purchase.</span>
            <a
              href={`/login?redirect=${encodeURIComponent(window.location.pathname)}`}
              className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold flex items-center gap-1 no-underline"
            >
              <LogIn className="w-3 h-3" /> Log In
            </a>
          </div>
        )}

        {/* Period toggle — base plans only */}
        {!isAddon && (
          <div className="flex rounded-xl overflow-hidden border border-zinc-800 text-xs font-semibold">
            <button
              onClick={() => {
                setPeriod("monthly");
                setDiscount(null);
              }}
              className={`flex-1 py-2 transition-colors ${
                period === "monthly" ? "bg-zinc-800 text-white" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              Monthly · {monthlyPrice}
            </button>
            <button
              onClick={() => {
                setPeriod("yearly");
                setDiscount(null);
              }}
              className={`flex-1 py-2 transition-colors ${
                period === "yearly" ? "bg-violet-700 text-white" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              Yearly · {yearlyPrice} <span className="text-violet-300">−25%</span>
            </button>
          </div>
        )}

        {/* Coupon Input */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
            <input
              type="text"
              placeholder="Promo code"
              value={coupon}
              onChange={(e) => {
                setCoupon(e.target.value.toUpperCase());
                setDiscount(null);
                setError("");
              }}
              disabled={!!discount}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white font-mono placeholder-zinc-600 focus:outline-none focus:border-violet-600 disabled:opacity-50 transition-colors"
            />
          </div>
          <button
            onClick={applyCoupon}
            disabled={couponLoading || !coupon.trim() || !!discount}
            className="px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold disabled:opacity-40 transition-colors flex items-center gap-1 cursor-pointer"
          >
            {couponLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : discount ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              "Apply"
            )}
          </button>
        </div>

        {/* Coupon success */}
        {discount && !discount.instant && (
          <p className="text-xs text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {discount.percent}% OFF applied — {discount.code}
          </p>
        )}

        {/* Error Feedback */}
        {error && (
          <p className="text-xs text-red-400 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {error}
          </p>
        )}

        {/* Success Feedback */}
        {done && <p className="text-xs text-emerald-400 font-semibold">{done}</p>}

        {/* Price + Pay Button */}
        {!discount?.instant && (
          <div className="pt-1">
            <div className="flex items-baseline justify-between mb-3">
              <span className="text-xs text-zinc-500">Total due today</span>
              <div className="text-right">
                {discount && <span className="text-xs text-zinc-600 line-through mr-2">{price}</span>}
                <span className="text-xl font-black text-white">
                  {discount ? `₹${(discount.paise / 100).toLocaleString("en-IN")}` : price}
                </span>
              </div>
            </div>

            <button
              onClick={pay}
              disabled={payLoading}
              className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-500 active:bg-violet-700 text-white font-bold text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer border-0"
            >
              {payLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Opening Razorpay…
                </>
              ) : (
                "Pay with Razorpay →"
              )}
            </button>
          </div>
        )}

        <p className="text-center text-[11px] text-zinc-600">
          Secured by Razorpay · 256-bit SSL
        </p>
      </div>
    </div>
  );
};
