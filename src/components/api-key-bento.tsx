import React, { useState, useEffect } from "react";
import { Key, Trash2, Plus, AlertCircle, Copy, Check, X, ShieldAlert, WifiOff, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { arcauth } from "@/lib/arcauth";

// ── Types ─────────────────────────────────────────────────────────────────────

type KeyRole = "anon" | "admin" | "sbx";

export interface ApiKeyItem {
  id: string;
  name: string;
  role: KeyRole;
  keyPrefix: string;
  createdAt: string;
  lastUsedAt?: string;
}

// ── Role meta (badge colour + label + description) ───────────────────────────

const ROLE_META: Record<KeyRole, { label: string; cls: string; desc: string }> = {
  anon: {
    label: "Anon Key",
    cls: "text-blue-400 bg-blue-500/10 border-blue-500/20",
    desc: "Public read-only client access",
  },
  admin: {
    label: "Admin Key",
    cls: "text-red-400 bg-red-500/10 border-red-500/20",
    desc: "Full DB & service privileges",
  },
  sbx: {
    label: "Sandbox Key",
    cls: "text-purple-400 bg-purple-500/10 border-purple-500/20",
    desc: "Isolated sandbox environment",
  },
};

function RoleBadge({ role }: { role: KeyRole }) {
  const meta = ROLE_META[role] ?? ROLE_META.anon;
  return (
    <span
      className={cn(
        "inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold border shrink-0",
        meta.cls
      )}
    >
      {meta.label}
    </span>
  );
}

function formatDisplayKey(key: string): string {
  if (!key) return "";
  if (key.length <= 26) return key;
  const clean = key.replace(/•/g, "");
  if (clean.length <= 26) return clean;
  const parts = clean.split("...");
  if (parts.length > 1) {
    const prefix = parts[0].slice(0, 10);
    const suffix = parts[parts.length - 1].slice(-6);
    return `${prefix}...${suffix}`;
  }
  return `${clean.slice(0, 12)}...${clean.slice(-6)}`;
}

// ── Props ─────────────────────────────────────────────────────────────────────

interface ApiKeyBentoProps {
  className?: string;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function ApiKeyBento({ className }: ApiKeyBentoProps) {
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyRole, setNewKeyRole] = useState<KeyRole>("anon");
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [generatedRole, setGeneratedRole] = useState<KeyRole>("anon");
  const [copied, setCopied] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ── Fetch live keys from backend ────────────────────────────────────────────
  useEffect(() => {
    const fetchKeys = async () => {
      try {
        const liveKeys = await arcauth.listAPIKeys();
        if (Array.isArray(liveKeys)) {
          const formatted: ApiKeyItem[] = liveKeys.map((k: any) => ({
            id: k.id,
            name: k.name || "API Key",
            role: (k.role as KeyRole) ?? "anon",
            keyPrefix: k.key_display
              ? k.key_display
              : k.key_display_prefix
              ? `${k.key_display_prefix}...`
              : `${k.role || "arc"}_...****`,
            createdAt: k.created_at
              ? new Date(k.created_at).toLocaleDateString()
              : "Active",
            lastUsedAt: k.last_used_at
              ? new Date(k.last_used_at).toLocaleDateString()
              : undefined,
          }));
          setKeys(formatted);
        }
      } catch {
        setKeys([]);
      }
    };
    fetchKeys();
  }, []);

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleDeleteKey = async (id: string) => {
    try {
      await arcauth.deleteAPIKey(id);
    } catch {
      // optimistic update still proceeds
    }
    setKeys((prev) => prev.filter((k) => k.id !== id));
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !newKeyName.trim()) return;
    setCreateError(null);
    setIsSubmitting(true);

    try {
      const result = await arcauth.createAPIKey(newKeyName.trim(), newKeyRole as any);
      const rawKey = result.raw_key || result.key;
      const newKeyItem: ApiKeyItem = {
        id: result.id || `key_${Date.now()}`,
        name: result.name || newKeyName.trim(),
        role: (result.role as KeyRole) ?? newKeyRole,
        keyPrefix: result.key_display
          ? result.key_display
          : result.key_prefix
          ? `${result.key_prefix.split("_").map((p, i) => (i === 1 && p.length > 8 ? `${p.slice(0, 8)}...` : p)).join("_")}...****`
          : `${result.role || newKeyRole}_...****`,
        createdAt: "Just now",
      };
      setKeys((prev) => [newKeyItem, ...prev]);
      setGeneratedKey(rawKey);
      setGeneratedRole((result.role as KeyRole) ?? newKeyRole);
    } catch (err: any) {
      // Show the real error — do NOT generate a fake offline key.
      setCreateError(
        err?.message || "Failed to create API key. Make sure you are connected to the ArcOps Gateway."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyGeneratedKey = () => {
    if (generatedKey) {
      navigator.clipboard.writeText(generatedKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setNewKeyName("");
    setNewKeyRole("anon");
    setGeneratedKey(null);
    setGeneratedRole("anon");
    setCopied(false);
    setCreateError(null);
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div
      className={cn(
        "w-full h-full p-5 flex flex-col justify-start gap-3 overflow-hidden relative",
        className
      )}
    >
      {/* Ambient glow */}
      <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-purple-600/[0.07] rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-white/[0.06] relative z-10">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20">
            <Key className="size-4 text-purple-400" />
          </div>
          <span className="text-base font-bold text-white">API Keys</span>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#7950ee] hover:bg-[#683de3] text-white transition-all shadow-md cursor-pointer"
        >
          <Plus className="size-3.5" />
          <span>Create Key</span>
        </button>
      </div>

      {/* Keys list */}
      <div className="flex flex-col gap-2.5 flex-1 overflow-y-auto pr-0.5 relative z-10">
        {keys.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-1 p-6 text-center border border-dashed border-white/[0.06] rounded-xl">
            <Key className="size-6 text-zinc-700 mb-2" />
            <span className="text-xs font-semibold text-zinc-500">No active API keys</span>
            <span className="text-[11px] text-zinc-600 mt-0.5">
              Create an API key to authenticate requests.
            </span>
          </div>
        ) : (
          keys.map((item) => (
            <div
              key={item.id}
              className="w-full p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800/80 hover:border-zinc-700/80 hover:bg-zinc-900/90 transition-all shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 group relative overflow-hidden"
            >
              <div className="flex flex-col min-w-0 gap-1.5 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-white font-mono">{item.name}</span>
                  <RoleBadge role={item.role} />
                </div>
                <div className="flex items-center gap-2 overflow-hidden">
                  <span className="font-mono text-[11px] font-bold text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20 truncate max-w-[240px] sm:max-w-[320px]" title={item.keyPrefix}>
                    {formatDisplayKey(item.keyPrefix)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 border-zinc-800/50 pt-2 sm:pt-0 shrink-0">
                <div className="flex flex-col text-right font-mono text-[11px] text-zinc-500">
                  <span>Created {item.createdAt}</span>
                  {item.lastUsedAt && <span className="text-zinc-600">Used {item.lastUsedAt}</span>}
                </div>
                <button
                  onClick={() => handleDeleteKey(item.id)}
                  title="Revoke API Key"
                  className="p-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/15 border border-zinc-800 hover:border-red-500/30 transition-all cursor-pointer shrink-0"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Key Creation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md p-6 rounded-2xl bg-[#16161a] border border-zinc-800 shadow-2xl flex flex-col gap-4">
            {/* Modal Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Key className="size-5 text-purple-400" />
                <span className="text-sm font-bold text-white">
                  {generatedKey ? "Save Your API Key" : "Create New API Key"}
                </span>
              </div>
              <button
                onClick={closeModal}
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
              >
                <X className="size-5" />
              </button>
            </div>

            {!generatedKey ? (
              <form onSubmit={handleCreateKey} className="flex flex-col gap-4">
                {/* Key Name */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-zinc-300">
                    Key Name / Description
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Production CI/CD Key"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700/80 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 transition-colors"
                  />
                </div>

                {/* Role Selector — Sleek 3-Column Grid */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-zinc-400">
                    Key Type / Role
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["anon", "admin", "sbx"] as KeyRole[]).map((role) => {
                      const meta = ROLE_META[role];
                      const active = newKeyRole === role;
                      return (
                        <button
                          key={role}
                          type="button"
                          onClick={() => setNewKeyRole(role)}
                          className={cn(
                            "flex flex-col items-start gap-1 p-2.5 rounded-xl border text-left transition-all cursor-pointer",
                            active
                              ? role === "admin"
                                ? "border-red-500 bg-red-500/10 text-white shadow-sm"
                                : role === "anon"
                                ? "border-blue-500 bg-blue-500/10 text-white shadow-sm"
                                : "border-purple-500 bg-purple-500/10 text-white shadow-sm"
                              : "border-zinc-800 bg-zinc-900/90 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                          )}
                        >
                          <div className="flex items-center gap-1.5 w-full">
                            <ShieldAlert
                              className={cn(
                                "size-3.5 shrink-0",
                                active
                                  ? role === "admin"
                                    ? "text-red-400"
                                    : role === "anon"
                                    ? "text-blue-400"
                                    : "text-purple-400"
                                  : "text-zinc-500"
                              )}
                            />
                            <span className="font-bold text-xs truncate">{meta.label.replace(" Key", "")}</span>
                          </div>
                          <span className="text-[10px] font-normal text-zinc-500 leading-tight line-clamp-2">
                            {role === "anon" && "Public read-only"}
                            {role === "admin" && "Full DB admin"}
                            {role === "sbx" && "Isolated sandbox"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Error state */}
                {createError && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 flex items-start gap-2 text-xs text-red-300">
                    <WifiOff className="size-3.5 shrink-0 mt-0.5" />
                    <span>{createError}</span>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 rounded-xl text-sm font-semibold text-zinc-400 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={cn(
                      "px-4 py-2 rounded-xl text-sm font-bold bg-[#7950ee] hover:bg-[#683de3] text-white transition-all shadow-md flex items-center gap-2",
                      isSubmitting && "opacity-60 cursor-not-allowed"
                    )}
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="size-4 animate-spin shrink-0" />
                        <span>Generating...</span>
                      </>
                    ) : (
                      <span>Generate Key</span>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex flex-col gap-4">
                {/* Role badge of the created key */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-zinc-400">Created as:</span>
                  <RoleBadge role={generatedRole} />
                </div>

                {/* 1-Time View Warning Alert */}
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2.5 text-sm text-amber-300">
                  <AlertCircle className="size-4 shrink-0 mt-0.5 text-amber-400" />
                  <span>
                    <strong>Important:</strong> Copy this API key now. It is shown{" "}
                    <strong>ONE TIME ONLY</strong> and will never be displayed again!
                  </span>
                </div>

                {/* 1-Time Key Box with Copy Button */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-900 border border-zinc-700/80 font-mono text-sm text-emerald-400 break-all select-all">
                  <span className="truncate pr-2">{generatedKey}</span>
                  <button
                    onClick={handleCopyGeneratedKey}
                    className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors shrink-0 cursor-pointer"
                  >
                    {copied ? (
                      <Check className="size-4 text-emerald-400" />
                    ) : (
                      <Copy className="size-4" />
                    )}
                  </button>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    onClick={closeModal}
                    className="px-5 py-2.5 rounded-xl text-sm font-bold bg-zinc-800 hover:bg-zinc-700 text-white transition-colors"
                  >
                    Done (I Have Saved My Key)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
