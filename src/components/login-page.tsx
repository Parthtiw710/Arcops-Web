"use client";

import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, AlertCircle, Sparkles, Mail, User, ShieldCheck } from "lucide-react";
import { GATEWAY_URL } from "../config";

export function LoginPage() {
  const navigate = useNavigate();

  // Form states
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);

  // Status states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  React.useEffect(() => {
    // Auto-logout if a logged-in user navigates to /login
    const hasToken = localStorage.getItem("arcauth_token") || localStorage.getItem("authx_token");
    if (hasToken) {
      localStorage.removeItem("arcauth_token");
      localStorage.removeItem("authx_token");
      localStorage.removeItem("arcauth_user");
      localStorage.removeItem("authx_user");
      window.dispatchEvent(new Event("arcauth_logout"));
      window.dispatchEvent(new Event("authx_logout"));
    }
  }, []);

  // Handle Send OTP
  const handleSendOTP = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!email) {
      setError("Please enter a valid email address.");
      return;
    }

    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const res = await fetch(`${GATEWAY_URL}/api/auth/otp/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ target: email, type: "email" }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.error || "Failed to send OTP code");
      }

      setOtpSent(true);
      setIsNewUser(!!data.is_new_user);
      setSuccess(
        data.is_new_user
          ? `New registration for ${email}! 6-Digit OTP code sent to your email.`
          : `Welcome back! 6-Digit OTP code sent to ${email}.`
      );
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Handle Verify OTP
  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode || otpCode.length < 6) {
      setError("Please enter the 6-digit OTP code sent to your email.");
      return;
    }

    if (isNewUser && !fullName.trim()) {
      setError("Please enter your Full Name to complete registration.");
      return;
    }

    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const res = await fetch(`${GATEWAY_URL}/api/auth/authenticate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          method: "otp",
          target: email,
          code: otpCode,
          full_name: isNewUser ? fullName : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.error || "OTP verification failed");
      }

      if (data.token) {
        localStorage.setItem("arcauth_token", data.token);
        localStorage.setItem("authx_token", data.token);
        if (data.user) {
          localStorage.setItem("arcauth_user", JSON.stringify(data.user));
          localStorage.setItem("authx_user", JSON.stringify(data.user));
        }
        window.dispatchEvent(new Event("arcauth_login_success"));
        window.dispatchEvent(new Event("authx_login_success"));
        setSuccess(data.is_new_user ? "Account created successfully! Redirecting..." : "Logged in successfully! Redirecting...");
        setTimeout(() => navigate("/"), 1000);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Handle Social OAuth Redirect
  const handleSocialOAuth = (provider: "github" | "google") => {
    const returnUrl = encodeURIComponent(window.location.origin);
    window.location.href = `${GATEWAY_URL}/api/auth/oauth/${provider}?redirect_url=${returnUrl}`;
  };

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-white flex flex-col justify-center items-center px-4 relative overflow-hidden font-sans">
      {/* Background ambient lighting glow */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-purple-900/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-indigo-900/20 rounded-full blur-3xl pointer-events-none" />

      {/* Top back button */}
      <div className="absolute top-6 left-6">
        <Link
          to="/"
          className="flex items-center gap-2 text-sm text-neutral-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="size-4" /> Go to Home
        </Link>
      </div>

      {/* Main Login Card */}
      <div className="w-full max-w-md bg-[#121215] border border-neutral-800/80 rounded-2xl p-8 shadow-2xl backdrop-blur-xl relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center size-12 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 mb-3">
            <Sparkles className="size-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Welcome to ArcOps</h1>
          <p className="text-sm text-neutral-400 mt-1">Passwordless Authentication & Identity</p>
        </div>

        {/* Error / Success Notifications */}
        {error && (
          <div className="mb-5 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="mb-5 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* EMAIL OTP FORM */}
        <form onSubmit={otpSent ? handleVerifyOTP : handleSendOTP} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5 flex items-center gap-1.5">
              <Mail className="size-3.5 text-neutral-400" /> Email Address
            </label>
            <input
              type="email"
              required
              disabled={otpSent}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full bg-[#18181b] border border-neutral-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-neutral-600 transition-colors disabled:opacity-60"
            />
          </div>

          {/* Full Name field — ONLY appears when backend detects a new registration */}
          {otpSent && isNewUser && (
            <div className="animate-in fade-in duration-200">
              <label className="block text-xs font-medium text-purple-300 mb-1.5 flex items-center gap-1.5">
                <User className="size-3.5 text-purple-400" /> Full Name (New User Registration)
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Parth Tiwari"
                className="w-full bg-[#18181b] border border-purple-500/40 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-purple-500 transition-colors"
              />
            </div>
          )}

          {otpSent && (
            <div className="animate-in fade-in duration-200">
              <label className="block text-xs font-medium text-neutral-300 mb-1.5 flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-purple-400" /> 6-Digit Email OTP Code
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="123456"
                className="w-full bg-[#18181b] border border-purple-500/40 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-purple-500 transition-colors text-center tracking-widest font-mono text-lg shadow-[0_0_15px_rgba(168,85,247,0.15)]"
              />
              <div className="flex justify-between items-center mt-2">
                <button
                  type="button"
                  onClick={() => { setOtpSent(false); setIsNewUser(false); setOtpCode(""); setError(null); setSuccess(null); }}
                  className="text-[11px] text-neutral-400 hover:text-white transition-colors"
                >
                  Change Email
                </button>
                <button
                  type="button"
                  onClick={() => handleSendOTP()}
                  className="text-[11px] text-purple-400 hover:text-purple-300 font-medium transition-colors"
                >
                  Resend Code
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-white text-black font-semibold py-2.5 px-4 rounded-lg hover:bg-neutral-200 transition-all text-sm shadow-md mt-2 disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Processing..." : otpSent ? (isNewUser ? "Complete Registration" : "Verify Code & Sign In") : "Send Email OTP"}
          </button>
        </form>

        {/* HORIZONTAL DIVIDER */}
        <div className="relative my-6 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-neutral-800" />
          </div>
          <span className="relative bg-[#121215] px-3 text-xs text-neutral-500 font-medium">
            Or continue with 1-Click OAuth
          </span>
        </div>

        {/* SOCIAL LOGINS (Google & GitHub) */}
        <div className="flex items-center justify-center gap-4">
          {/* Google Button */}
          <button
            type="button"
            onClick={() => handleSocialOAuth("google")}
            title="Sign in with Google"
            className="flex-1 py-2.5 px-4 rounded-xl bg-[#18181b] border border-neutral-800 flex items-center justify-center gap-2.5 hover:bg-neutral-800 hover:border-neutral-700 transition-all cursor-pointer shadow-sm group text-xs font-medium text-neutral-200"
          >
            <svg className="size-4 shrink-0 transition-transform group-hover:scale-110" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            Google
          </button>

          {/* GitHub Button */}
          <button
            type="button"
            onClick={() => handleSocialOAuth("github")}
            title="Sign in with GitHub"
            className="flex-1 py-2.5 px-4 rounded-xl bg-[#18181b] border border-neutral-800 flex items-center justify-center gap-2.5 hover:bg-neutral-800 hover:border-neutral-700 transition-all cursor-pointer shadow-sm group text-xs font-medium text-neutral-200"
          >
            <svg className="size-4 shrink-0 fill-current text-white transition-transform group-hover:scale-110" viewBox="0 0 24 24">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
            GitHub
          </button>
        </div>
      </div>
    </div>
  );
}
