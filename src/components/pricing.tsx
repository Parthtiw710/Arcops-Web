"use client";

import { CircleCheck, Database, Zap, HardDrive, Cpu, ShieldCheck, Server, ArrowRight, Sparkles, Layers } from "lucide-react";
import { useState, useEffect } from "react";
import { BillingModal } from "@/components/billing-modal";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

interface PricingPlan {
  id: string;
  name: string;
  description: string;
  monthlyDisplayPrice: string;
  yearlyDisplayPrice: string;
  periodTextMonthly?: string;
  periodTextYearly?: string;
  subTextMonthly?: string;
  subTextYearly?: string;
  features: string[];
  button: {
    text: string;
    url: string;
  };
  cardStyle?: "default" | "blueBorder" | "premiumGradient";
  badge?: string;
}

interface PricingProps {
  heading?: string;
  description?: string;
  plans?: PricingPlan[];
  className?: string;
}

const defaultProps: PricingProps = {
  heading: "Transparent Pricing for Modern Infra",
  description: "Deploy for free or upgrade to high-performance Pro and Premium Infrastructure.",
  plans: [
    {
      id: "free",
      name: "Hobby",
      description: "Free cloud tier for side projects and personal experiments.",
      monthlyDisplayPrice: "$0",
      yearlyDisplayPrice: "$0",
      periodTextMonthly: "/forever free",
      periodTextYearly: "/forever free",
      subTextMonthly: "(100% free)",
      subTextYearly: "(100% free)",
      features: [
        "600 MB Postgres Database ($0 hard cap)",
        "1 Million RUs / month ($0 hard cap)",
        "1 GB BuckStream S3 ($0 hard cap)",
        "100 MB Redis Cache Storage",
        "10 Requests / sec Rate Limit",
      ],
      button: {
        text: "Get Started Free",
        url: "/login",
      },
      cardStyle: "default",
      badge: "Side Projects",
    },
    {
      id: "pro",
      name: "Pro",
      description: "For indie hackers and early SaaS apps needing high throughput.",
      monthlyDisplayPrice: "$19",
      yearlyDisplayPrice: "$179",
      periodTextMonthly: "/month",
      periodTextYearly: "/year",
      subTextMonthly: "(Billed monthly)",
      subTextYearly: "($14.91 / month)",
      features: [
        "Dedicated K8s Namespace Isolation",
        "Database Engine: PostgreSQL Included (MongoDB/MySQL Optional Addon)",
        "Static Hosting + Edge Functions Included",
        "Server Functions / Heavy Custom Code (Requires Addon)",
        "4 GB Postgres DB (+$0.50/4GB)",
        "15 Million RUs/mo (+$0.50/1M RUs)",
        "5 GB BuckStream S3 (+$0.50/5GB)",
        "500 MB Redis Cache (+$2.00/extra GB)",
        "50 Requests / sec Rate Limit (+$0.50/extra 15 RPS)",
      ],
      button: {
        text: "Get Started with Pro",
        url: "/login",
      },
      cardStyle: "blueBorder",
      badge: "Most Popular",
    },
    {
      id: "premium",
      name: "Premium (3X Pro)",
      description: "3x capacity for production applications requiring high throughput.",
      monthlyDisplayPrice: "$39",
      yearlyDisplayPrice: "$399",
      periodTextMonthly: "/month",
      periodTextYearly: "/year",
      subTextMonthly: "(Billed monthly)",
      subTextYearly: "($33.25 / month)",
      features: [
        "Dedicated K8s Namespace Isolation",
        "Database Engine: PostgreSQL Included (MongoDB/MySQL Optional Addon)",
        "Static Hosting + Edge Functions Included",
        "Server Functions / Heavy Custom Code (Requires Addon)",
        "12 GB Postgres DB (+$0.50/4GB)",
        "50 Million RUs/mo (+$0.50/1M RUs)",
        "20 GB BuckStream S3 (+$0.50/5GB)",
        "2.5 GB Redis Cache (+$2.00/extra GB)",
        "150 Requests / sec Rate Limit (+$0.50/extra 15 RPS)",
      ],
      button: {
        text: "Get Started with Premium",
        url: "/login",
      },
      cardStyle: "default",
      badge: "3X Pro Capacity",
    },
    {
      id: "enterprise",
      name: "Enterprise Cloud",
      description: "Custom managed infrastructure for large organizations and agencies.",
      monthlyDisplayPrice: "Custom",
      yearlyDisplayPrice: "Custom",
      periodTextMonthly: " pricing",
      periodTextYearly: " pricing",
      subTextMonthly: "(Dedicated SLAs & Invoicing)",
      subTextYearly: "(Dedicated SLAs & Invoicing)",
      features: [
        "Hardware & Network Level Isolation",
        "ArcOps Managed Cloud OR Self-Hosted BYOC",
        "Multi-Engine: PostgreSQL 18, MongoDB 8.0, MySQL 8.4, Valkey 8",
        "Custom Dedicated DB Clusters & 200M+ RUs",
        "99.99% High-Availability SLA",
        "Isolated VPC Peering & Dedicated IPs",
        "24/7 Dedicated Support Channel",
      ],
      button: {
        text: "Talk to Sales",
        url: "mailto:parthtiw710@gmail.com?subject=ArcOps%20Enterprise%20%26%20Custom%20Cloud%20Inquiry&body=Hi%20ArcOps%20Engineering%20Team%2C%0A%0AWe%20are%20interested%20in%20deploying%20ArcOps%20Enterprise%20for%20our%20organization.%0A%0ACompany%2FApp%20Name%3A%20%5BYour%20Company%20Name%5D%0AEstimated%20DB%20Storage%20Required%3A%20%5Be.g.%2050GB%2B%5D%0AEstimated%20Monthly%20Request%20Units%20(RUs)%3A%20%5Be.g.%20200M%2B%5D%0ARequired%20Features%3A%20Dedicated%20DB%20Clusters%20%2F%20Custom%20SLA%20%2F%20VPC%20Peering%20%2F%20Custom%20Invoicing%0A%0APlease%20reach%20back%20out%20to%20discuss%20pricing%20and%20custom%20onboarding.%0A%0ABest%20regards%2C%0A%5BYour%20Name%5D",
      },
      cardStyle: "premiumGradient",
      badge: "Dedicated Infra",
    },
  ],
};

const Pricing = (props: PricingProps) => {
  const { heading, description, plans, className } = {
    ...defaultProps,
    ...props,
  };

  const [isYearly, setIsYearly] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(() => {
    try {
      const saved = localStorage.getItem("arcauth_user") || localStorage.getItem("authx_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const token = localStorage.getItem("arcauth_token") || localStorage.getItem("authx_token");
    if (token) {
      const GATEWAY_URL = import.meta.env.VITE_GATEWAY_URL || "http://localhost:8000";
      fetch(`${GATEWAY_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((user) => {
          if (user) {
            localStorage.setItem("arcauth_user", JSON.stringify(user));
            setCurrentUser(user);
          }
        })
        .catch(() => {});
    }
  }, []);

  const [selectedPlanForModal, setSelectedPlanForModal] = useState<{
    planId: string;
    planName: string;
    monthlyPrice: string;
    yearlyPrice: string;
  } | null>(null);

  const displayedPlans = plans ?? [];

  return (
    <section className={cn("py-16 bg-background text-foreground", className)}>
      <div className="container mx-auto max-w-7xl px-4">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <h2 className="mb-4 text-4xl font-extrabold tracking-tight lg:text-5xl font-['Outfit'] text-white">
            {heading}
          </h2>
          <p className="text-zinc-400 lg:text-lg">{description}</p>
        </div>

        <div className="flex flex-col items-center gap-10">
          {/* Billing Switch */}
          <div className="flex items-center gap-4 text-sm font-semibold bg-zinc-900/90 p-2 rounded-full border border-zinc-800 shadow-inner">
            <span
              onClick={() => setIsYearly(false)}
              className={cn("px-4 py-1.5 rounded-full transition-all duration-200 cursor-pointer", !isYearly ? "bg-primary text-white font-bold shadow-md" : "text-zinc-400 hover:text-zinc-200")}
            >
              Monthly Billing
            </span>
            <Switch
              checked={isYearly}
              onCheckedChange={setIsYearly}
              className="data-[state=checked]:bg-[#7950ee]"
            />
            <span
              onClick={() => setIsYearly(true)}
              className={cn("flex items-center gap-2 px-4 py-1.5 rounded-full transition-all duration-200 cursor-pointer", isYearly ? "bg-[#7950ee] text-white font-bold shadow-md" : "text-zinc-400 hover:text-zinc-200")}
            >
              Yearly Billing
              <span className="text-[10px] uppercase tracking-wider font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                Save ~20%
              </span>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 w-full">
            {displayedPlans.map((plan) => {
              const price = isYearly ? plan.yearlyDisplayPrice : plan.monthlyDisplayPrice;
              const period = isYearly ? plan.periodTextYearly : plan.periodTextMonthly;
              const subText = isYearly ? plan.subTextYearly : plan.subTextMonthly;

              const isBlueBorder = plan.cardStyle === "blueBorder";
              const isPremiumGradient = plan.cardStyle === "premiumGradient";

              return (
                <Card
                  key={plan.id}
                  className={cn(
                    "flex flex-col justify-between transition-all duration-300 relative rounded-2xl bg-zinc-950/80 backdrop-blur-md text-foreground overflow-hidden",
                    isBlueBorder
                      ? "border-2 border-[#7950ee] shadow-[0_0_35px_rgba(121,80,238,0.25)] scale-[1.02]"
                      : isPremiumGradient
                        ? "border border-amber-500/40 bg-gradient-to-b from-zinc-950 via-zinc-900 to-zinc-950 shadow-[0_0_30px_rgba(245,158,11,0.15)]"
                        : "border border-zinc-800/80 hover:border-zinc-700"
                  )}
                >
                  {plan.badge && (
                    <div
                      className={cn(
                        "absolute top-0 right-0 px-3 py-1 rounded-bl-xl text-[10px] font-black uppercase tracking-wider",
                        isBlueBorder
                          ? "bg-[#7950ee] text-white"
                          : isPremiumGradient
                            ? "bg-gradient-to-r from-amber-500 to-orange-500 text-black font-extrabold"
                            : "bg-zinc-800 text-zinc-300"
                      )}
                    >
                      {plan.badge}
                    </div>
                  )}

                  <div>
                    <CardHeader className="pt-6 pb-4">
                      <CardTitle className="text-xl font-bold font-['Outfit'] text-white">
                        {plan.name}
                      </CardTitle>
                      <p className="text-xs text-zinc-400 min-h-[32px] font-medium leading-relaxed">
                        {plan.description}
                      </p>
                    </CardHeader>

                    <CardContent className="space-y-6 pt-0">
                      <div>
                        <div className="flex items-baseline gap-1">
                          <span className="text-4xl font-black font-['Outfit'] tracking-tight text-white">
                            {price}
                          </span>
                          <span className="text-xs font-semibold text-zinc-400">
                            {period}
                          </span>
                        </div>
                        {subText && (
                          <div className="text-[11px] font-medium text-purple-300/80 mt-1">
                            {subText}
                          </div>
                        )}
                      </div>

                      <Separator className="bg-zinc-800/80" />

                      <ul className="space-y-2.5 text-xs text-zinc-300">
                        {plan.features.map((feature, idx) => (
                          <li key={idx} className="flex items-start gap-2 leading-snug">
                            <CircleCheck className="h-4 w-4 shrink-0 text-[#7950ee] mt-0.5" />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </div>

                  <div className="p-6 pt-0">
                    {(() => {
                      const userTier = currentUser?.plan_tier ?? -1;

                      if (plan.id === "enterprise") {
                        return (
                          <a
                            href={plan.button.url}
                            className="w-full h-12 flex items-center justify-center rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-black text-sm tracking-wide shadow-lg transition-all no-underline"
                          >
                            {plan.button.text}
                          </a>
                        );
                      }

                      if (plan.id === "free") {
                        if (!currentUser) {
                          return (
                            <a
                              href="/login?redirect=/pricing"
                              className="w-full h-12 flex items-center justify-center rounded-xl border border-zinc-700/80 bg-zinc-900/80 hover:bg-zinc-800 text-white font-bold text-sm tracking-wide transition-all no-underline"
                            >
                              Get Started Free
                            </a>
                          );
                        }
                        if (userTier === 0) {
                          return (
                            <div className="w-full h-12 flex items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/60 text-zinc-400 font-bold text-sm">
                              Current Plan (Free)
                            </div>
                          );
                        }
                        return (
                          <div className="w-full h-12 flex items-center justify-center rounded-xl border border-zinc-800/60 bg-zinc-950 text-zinc-500 font-semibold text-xs">
                            Free Tier Included
                          </div>
                        );
                      }

                      if (plan.id === "pro") {
                        if (!currentUser) {
                          return (
                            <a
                              href="/login?redirect=/pricing"
                              className="w-full h-12 flex items-center justify-center rounded-xl bg-[#7950ee] hover:bg-[#683de3] text-white font-extrabold text-sm tracking-wide shadow-lg shadow-purple-600/30 transition-all no-underline"
                            >
                              Get Started with Pro
                            </a>
                          );
                        }
                        if (userTier === 1 || userTier === 2) {
                          return (
                            <div className="w-full h-12 flex items-center justify-center gap-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-extrabold text-sm shadow-md">
                              Current Active Plan ✓
                            </div>
                          );
                        }
                        return (
                          <button
                            onClick={() =>
                              setSelectedPlanForModal({
                                planId: plan.id,
                                planName: plan.name,
                                monthlyPrice: plan.monthlyDisplayPrice + " / month",
                                yearlyPrice: plan.yearlyDisplayPrice + " / year",
                              })
                            }
                            className="w-full h-12 flex items-center justify-center rounded-xl bg-[#7950ee] hover:bg-[#683de3] text-white font-extrabold text-sm tracking-wide shadow-lg shadow-purple-600/30 transition-all cursor-pointer border-0"
                          >
                            Upgrade to Pro →
                          </button>
                        );
                      }

                      if (plan.id === "premium") {
                        if (!currentUser) {
                          return (
                            <a
                              href="/login?redirect=/pricing"
                              className="w-full h-12 flex items-center justify-center rounded-xl bg-[#7950ee] hover:bg-[#683de3] text-white font-extrabold text-sm tracking-wide shadow-lg shadow-purple-600/30 transition-all no-underline"
                            >
                              Get Started with Premium
                            </a>
                          );
                        }
                        if (userTier === 3 || userTier === 4) {
                          return (
                            <div className="w-full h-12 flex items-center justify-center gap-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 font-extrabold text-sm shadow-md">
                              Current Active Plan ✓
                            </div>
                          );
                        }
                        return (
                          <button
                            onClick={() =>
                              setSelectedPlanForModal({
                                planId: plan.id,
                                planName: plan.name,
                                monthlyPrice: plan.monthlyDisplayPrice + " / month",
                                yearlyPrice: plan.yearlyDisplayPrice + " / year",
                              })
                            }
                            className="w-full h-12 flex items-center justify-center rounded-xl bg-[#7950ee] hover:bg-[#683de3] text-white font-extrabold text-sm tracking-wide shadow-lg shadow-purple-600/30 transition-all cursor-pointer border-0"
                          >
                            Upgrade to Premium →
                          </button>
                        );
                      }

                      return null;
                    })()}
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Addon Modules & Infrastructure Passes Section */}
          <div className="w-full max-w-5xl space-y-8 mt-12 text-left">
            <div className="flex flex-col items-center justify-center text-center space-y-2 mb-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-400 text-xs font-semibold uppercase tracking-widest">
                <Sparkles className="w-3.5 h-3.5" /> Modular Power-ups
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold text-white font-['Outfit']">
                Infrastructure Add-ons &amp; Extensions
              </h2>
              <p className="text-sm text-zinc-400 max-w-xl">
                Unlock specialized database engines, heavy server runtime containers, or cache capacity independently without changing your core subscription.
              </p>
            </div>

            {/* Addon Card 1: Multi-Engine Database & Hybrid Storage Pass */}
            <div className="group relative w-full rounded-3xl border border-blue-500/30 bg-gradient-to-r from-blue-950/40 via-[#091124] to-zinc-950 p-6 md:p-8 shadow-2xl backdrop-blur-xl transition-all duration-300 hover:border-blue-500/60 hover:shadow-blue-500/10 hover:shadow-2xl">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 bg-blue-500/20 text-blue-300 border border-blue-500/40 text-[11px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                      <Database className="w-3.5 h-3.5 text-blue-400" /> Database &amp; Multi-Engine Pass
                    </span>
                    <span className="text-xs font-medium text-blue-400/80 bg-blue-950/60 px-2.5 py-0.5 rounded-md border border-blue-800/40">
                      MongoDB 8.0 + MySQL 8.4 + PG 18
                    </span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-bold text-white font-['Outfit'] flex items-center gap-2">
                    PostgreSQL 18, Dedicated MongoDB 8.0 &amp; MySQL 8.4 Addon Pass
                  </h3>
                  <p className="text-sm text-zinc-300 leading-relaxed font-normal max-w-2xl">
                    Select your database mode at creation. Enable <strong>Hybrid Mode</strong> (3.5GB MongoDB + 0.5GB Postgres) or deploy dedicated <strong>MongoDB 8.0 / MySQL 8.4</strong> instances. Includes automatic daily snapshots and cross-region replication. Extra storage available at <strong>$0.50 / mo</strong> per +4GB PG or +3GB Mongo block.
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400 pt-1">
                    <span className="flex items-center gap-1.5 text-blue-300 font-medium">
                      <CircleCheck className="w-3.5 h-3.5 text-blue-400" /> Multi-Engine Multiplexer
                    </span>
                    <span className="flex items-center gap-1.5 text-blue-300 font-medium">
                      <CircleCheck className="w-3.5 h-3.5 text-blue-400" /> +4GB PG / +3GB Mongo: $0.50/mo
                    </span>
                    <span className="flex items-center gap-1.5 text-blue-300 font-medium">
                      <CircleCheck className="w-3.5 h-3.5 text-blue-400" /> Zero Connection Limits
                    </span>
                  </div>
                </div>

                {/* Right Action & Purchase Column */}
                <div className="w-full lg:w-auto shrink-0 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-between lg:justify-center bg-zinc-900/90 border border-zinc-800/90 p-5 rounded-2xl gap-4">
                  <div className="text-left lg:text-right">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-black text-white font-['Outfit']">$9</span>
                      <span className="text-sm font-medium text-zinc-400">/ month</span>
                    </div>
                    <div className="text-[11px] font-semibold text-blue-400 mt-0.5">
                      or $79 / year (Save 25%)
                    </div>
                  </div>

                  <button
                    onClick={() =>
                      setSelectedPlanForModal({
                        planId: "addon_database",
                        planName: "Multi-Engine Database & Hybrid Pass",
                        monthlyPrice: "$9 / month",
                        yearlyPrice: "$79 / year",
                      })
                    }
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-blue-600/25 transition-all transform active:scale-95 cursor-pointer border-0"
                  >
                    Purchase Addon Pass <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Addon Card 2: Custom Server & Fullstack Node.js Container Hosting */}
            <div className="group relative w-full rounded-3xl border border-purple-500/30 bg-gradient-to-r from-purple-950/40 via-[#120924] to-zinc-950 p-6 md:p-8 shadow-2xl backdrop-blur-xl transition-all duration-300 hover:border-purple-500/60 hover:shadow-purple-500/10 hover:shadow-2xl">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[11px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                      <Server className="w-3.5 h-3.5 text-purple-400" /> Hosting &amp; Server Runtime
                    </span>
                    <span className="text-xs font-medium text-purple-400/80 bg-purple-950/60 px-2.5 py-0.5 rounded-md border border-purple-800/40">
                      Node.js / Python / Docker
                    </span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-bold text-white font-['Outfit'] flex items-center gap-2">
                    Custom Server Functions &amp; Container Hosting Addon
                  </h3>
                  <p className="text-sm text-zinc-300 leading-relaxed font-normal max-w-2xl">
                    Pro and Premium plans natively include <strong>Static Hosting &amp; Edge Functions</strong> with <code>@arcops/sdk</code>. If your deployment requires heavy Server functions (Node.js/Python libraries like Prisma, Puppeteer, or FFmpeg), enable the <strong>Custom Server Addon</strong> to run dedicated container workers with skip-dependency checks.
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400 pt-1">
                    <span className="flex items-center gap-1.5 text-purple-300 font-medium">
                      <CircleCheck className="w-3.5 h-3.5 text-purple-400" /> Dedicated Container Isolation
                    </span>
                    <span className="flex items-center gap-1.5 text-purple-300 font-medium">
                      <CircleCheck className="w-3.5 h-3.5 text-purple-400" /> Native Frontedge Builder
                    </span>
                    <span className="flex items-center gap-1.5 text-purple-300 font-medium">
                      <CircleCheck className="w-3.5 h-3.5 text-purple-400" /> Custom Domain SSL Included
                    </span>
                  </div>
                </div>

                {/* Right Action & Purchase Column */}
                <div className="w-full lg:w-auto shrink-0 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-between lg:justify-center bg-zinc-900/90 border border-zinc-800/90 p-5 rounded-2xl gap-4">
                  <div className="text-left lg:text-right">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-black text-white font-['Outfit']">$12</span>
                      <span className="text-sm font-medium text-zinc-400">/ month</span>
                    </div>
                    <div className="text-[11px] font-semibold text-purple-400 mt-0.5">
                      or $99 / year (Save 31%)
                    </div>
                  </div>

                  <button
                    onClick={() =>
                      setSelectedPlanForModal({
                        planId: "addon_hosting",
                        planName: "Custom Server Container Hosting Addon",
                        monthlyPrice: "$12 / month",
                        yearlyPrice: "$99 / year",
                      })
                    }
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-sm shadow-lg shadow-purple-600/25 transition-all transform active:scale-95 cursor-pointer border-0"
                  >
                    Purchase Hosting Addon <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Addon Card 3: High-RPS Burst & Valkey Cache Expansion */}
            <div className="group relative w-full rounded-3xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/40 via-[#081b14] to-zinc-950 p-6 md:p-8 shadow-2xl backdrop-blur-xl transition-all duration-300 hover:border-emerald-500/60 hover:shadow-emerald-500/10 hover:shadow-2xl">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[11px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                      <Zap className="w-3.5 h-3.5 text-emerald-400" /> Speed &amp; Throughput
                    </span>
                    <span className="text-xs font-medium text-emerald-400/80 bg-emerald-950/60 px-2.5 py-0.5 rounded-md border border-emerald-800/40">
                      Valkey 8 In-Memory Cache
                    </span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-bold text-white font-['Outfit'] flex items-center gap-2">
                    High-RPS Burst &amp; Valkey Cache Expansion Pass
                  </h3>
                  <p className="text-sm text-zinc-300 leading-relaxed font-normal max-w-2xl">
                    Upgrade your API gateway rate limits up to <strong>200+ RPS burst throughput</strong>. Includes <strong>2GB dedicated in-memory Valkey 8 cache</strong>, sub-millisecond key-value storage for real-time OTPs, user sessions, and priority edge routing.
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400 pt-1">
                    <span className="flex items-center gap-1.5 text-emerald-300 font-medium">
                      <CircleCheck className="w-3.5 h-3.5 text-emerald-400" /> +150 RPS Rate Limit Burst
                    </span>
                    <span className="flex items-center gap-1.5 text-emerald-300 font-medium">
                      <CircleCheck className="w-3.5 h-3.5 text-emerald-400" /> 2GB Dedicated Valkey Cache
                    </span>
                    <span className="flex items-center gap-1.5 text-emerald-300 font-medium">
                      <CircleCheck className="w-3.5 h-3.5 text-emerald-400" /> &lt;1ms Edge Latency
                    </span>
                  </div>
                </div>

                {/* Right Action & Purchase Column */}
                <div className="w-full lg:w-auto shrink-0 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-between lg:justify-center bg-zinc-900/90 border border-zinc-800/90 p-5 rounded-2xl gap-4">
                  <div className="text-left lg:text-right">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-black text-white font-['Outfit']">$8</span>
                      <span className="text-sm font-medium text-zinc-400">/ month</span>
                    </div>
                    <div className="text-[11px] font-semibold text-emerald-400 mt-0.5">
                      or $69 / year (Save 28%)
                    </div>
                  </div>

                  <button
                    onClick={() =>
                      setSelectedPlanForModal({
                        planId: "addon_cache",
                        planName: "High-RPS Burst & Valkey Cache Pass",
                        monthlyPrice: "$8 / month",
                        yearlyPrice: "$69 / year",
                      })
                    }
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/25 transition-all transform active:scale-95 cursor-pointer border-0"
                  >
                    Purchase Speed Addon <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {selectedPlanForModal && (
        <BillingModal
          isOpen={!!selectedPlanForModal}
          onClose={() => setSelectedPlanForModal(null)}
          planId={selectedPlanForModal.planId}
          planName={selectedPlanForModal.planName}
          monthlyPrice={selectedPlanForModal.monthlyPrice}
          yearlyPrice={selectedPlanForModal.yearlyPrice}
          defaultPeriod={isYearly ? "yearly" : "monthly"}
        />
      )}
    </section>
  );
};

export { Pricing, Pricing as Pricing2 };
