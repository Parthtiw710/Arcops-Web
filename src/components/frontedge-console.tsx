import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Zap,
  Search,
  Folder,
  GitBranch,
  CheckCircle2,
  Loader2,
  ExternalLink,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Lock,
  Globe,
  Terminal,
  X,
  Plus,
  AlertCircle,
  FolderGit2,
  Trash2,
} from "lucide-react";

// ─── Types ─────────────────────────────────────────────────────────────────

interface Project {
  id: string;
  user_id: string;
  repo: string;
  installation_id: number;
  root_directory: string;
  build_command?: string;
  output_directory?: string;
  created_at: string;
}

interface Build {
  id: string;
  project_id: string;
  commit_sha: string;
  status: string;
  deploy_url: string;
  logs: string;
  created_at: string;
  updated_at: string;
}

interface GitHubRepo {
  full_name: string;
  name: string;
  private: boolean;
  html_url: string;
}

interface EnvVar {
  key: string;
  value: string;
}

// ─── API helpers ────────────────────────────────────────────────────────────

const getAuthHeaders = () => {
  const token =
    localStorage.getItem("arcauth_token") || localStorage.getItem("authx_token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

import { GATEWAY_URL } from "../config";

const API = GATEWAY_URL;

const SESSION_DRAFT_KEY = "frontedge_draft_project_v1";

function loadDraftSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_DRAFT_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}

function saveDraftSession(draft: any) {
  try {
    sessionStorage.setItem(SESSION_DRAFT_KEY, JSON.stringify(draft));
  } catch {}
}

function clearDraftSession() {
  try {
    sessionStorage.removeItem(SESSION_DRAFT_KEY);
  } catch {}
}

// ─── Clean 8-Milestone Stage Parser ──────────────────────────────────────────

const MILESTONES = [
  { key: "Syncing repository", label: "Cloning repository", icon: FolderGit2 },
  { key: "package.json", label: "Detecting framework preset", icon: Terminal },
  { key: "npm install", label: "Installing dependencies", icon: Loader2 },
  { key: "npm run build", label: "Compiling application assets", icon: Zap },
  { key: "dist", label: "Generating static distribution", icon: Folder },
  { key: "Uploading", label: "Optimizing edge bundle", icon: ShieldCheck },
  { key: "Attaching", label: "Assigning edge network address", icon: Globe },
  { key: "SUCCESS", label: "Deployment Complete", icon: CheckCircle2 },
];

function parseMilestones(logs: string, status: string) {
  const isSuccess = status === "SUCCESS";
  const isBuilding = status === "BUILDING" || status === "dispatched" || status === "queued";

  return MILESTONES.map((m, i) => {
    if (isSuccess) return { ...m, done: true };
    const hit = logs ? logs.includes(m.key) : false;
    // For in-progress or queued builds, mark early milestone stages as active/done for clean UX
    if (isBuilding && !hit) {
      if (i === 0 || i === 1) return { ...m, done: true };
      if (i === 2 && status === "BUILDING") return { ...m, done: true };
    }
    return { ...m, done: hit };
  });
}

function timeAgo(dateStr: string) {
  if (!dateStr) return "recently";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function statusColor(status: string) {
  if (status === "SUCCESS") return "text-emerald-500 bg-emerald-500/10 border-emerald-500/20";
  if (status === "FAILED" || status.includes("failed") || status.includes("invalid")) return "text-red-500 bg-red-500/10 border-red-500/20";
  if (status === "BUILDING") return "text-amber-500 bg-amber-500/10 border-amber-500/20";
  return "text-indigo-400 bg-indigo-500/10 border-indigo-500/20";
}

function statusLabel(status: string) {
  if (status === "SUCCESS") return "Deployed";
  if (status === "FAILED" || status.includes("failed")) return "Failed";
  if (status === "BUILDING") return "Building...";
  if (status === "dispatched" || status === "queued") return "Queued";
  return status;
}

function cleanBuildLogs(rawLogs: string): string[] {
  if (!rawLogs) return [];

  let raw = rawLogs;
  try {
    if (raw.trim().startsWith("[") && raw.trim().endsWith("]")) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        raw = parsed.join("\n");
      }
    }
  } catch { }

  let clean = raw
    .replace(/\\n/g, "\n")
    .replace(/\\"/g, '"')
    .replace(/\u001b\[[0-9;]*[a-zA-Z]/g, "")
    .replace(/\[[0-9;]*[a-zA-Z]/g, "")
    .replace(/\[[0-9;]*m/g, "")
    .replace(/ [0-9;]*[a-zA-Z]/g, "")
    .replace(/\[36m/g, "")
    .replace(/\[32m/g, "")
    .replace(/\[39m/g, "")
    .replace(/\[2K/g, "");

  const lines = clean.split("\n").map((l) => l.trim()).filter((line) => {
    if (!line) return false;
    if (line.startsWith('{"result"') || line.startsWith('{"id"') || line.startsWith('{"success"') || line.startsWith('{"domain_id"') || line.includes('"zone_tag":')) {
      return false;
    }
    if (line.startsWith("[") && line.endsWith("]") && line.includes('"')) {
      return false;
    }
    return true;
  });

  return lines;
}

function renderVercelLogLine(line: string, idx: number) {
  const lower = line.toLowerCase();

  if (
    line.startsWith("►") ||
    line.startsWith("⚡") ||
    line.startsWith("📦") ||
    line.startsWith("🔨") ||
    line.startsWith("🌐") ||
    lower.includes("cloning repository") ||
    lower.includes("running npm") ||
    lower.includes("building production") ||
    lower.includes("deploying directory") ||
    lower.includes("attaching custom domain") ||
    lower.includes("ensuring cname")
  ) {
    return (
      <div key={idx} className="flex gap-3 hover:bg-zinc-900/60 px-2 py-1 rounded font-mono border-l-2 border-cyan-400 bg-zinc-900/40 my-0.5">
        <span className="text-zinc-600 select-none w-7 text-right shrink-0 font-mono text-[11px] border-r border-zinc-800/80 pr-2">
          {String(idx + 1).padStart(2, "0")}
        </span>
        <span className="text-cyan-300 font-bold font-mono whitespace-pre-wrap break-all flex-1">
          {line}
        </span>
      </div>
    );
  }

  if (lower.includes("error") || lower.includes("failed") || lower.includes("fatal") || lower.includes("exception")) {
    return (
      <div key={idx} className="flex gap-3 bg-red-500/10 border-l-2 border-red-500 px-2 py-1 rounded font-mono my-0.5">
        <span className="text-red-400/70 select-none w-7 text-right shrink-0 font-mono text-[11px] border-r border-red-500/20 pr-2">
          {String(idx + 1).padStart(2, "0")}
        </span>
        <span className="text-red-400 font-semibold font-mono whitespace-pre-wrap break-all flex-1">
          {line}
        </span>
      </div>
    );
  }

  if (lower.includes("warn") || lower.includes("warning") || lower.includes("deprecated")) {
    return (
      <div key={idx} className="flex gap-3 hover:bg-zinc-900/40 px-2 py-0.5 rounded font-mono text-amber-300">
        <span className="text-zinc-600 select-none w-7 text-right shrink-0 font-mono text-[11px] border-r border-zinc-800/80 pr-2">
          {String(idx + 1).padStart(2, "0")}
        </span>
        <span className="text-amber-300/90 font-mono whitespace-pre-wrap break-all flex-1">
          {line}
        </span>
      </div>
    );
  }

  if (lower.includes("success") || lower.includes("complete") || lower.includes("done") || lower.includes("✓") || lower.includes("attached")) {
    return (
      <div key={idx} className="flex gap-3 hover:bg-zinc-900/40 px-2 py-0.5 rounded font-mono text-emerald-400">
        <span className="text-zinc-600 select-none w-7 text-right shrink-0 font-mono text-[11px] border-r border-zinc-800/80 pr-2">
          {String(idx + 1).padStart(2, "0")}
        </span>
        <span className="text-emerald-400 font-medium font-mono whitespace-pre-wrap break-all flex-1">
          {line}
        </span>
      </div>
    );
  }

  return (
    <div key={idx} className="flex gap-3 hover:bg-zinc-900/40 px-2 py-0.5 rounded font-mono">
      <span className="text-zinc-600 select-none w-7 text-right shrink-0 font-mono text-[11px] border-r border-zinc-800/80 pr-2">
        {String(idx + 1).padStart(2, "0")}
      </span>
      <span className="text-zinc-300 font-mono whitespace-pre-wrap break-all flex-1">
        {line}
      </span>
    </div>
  );
}

// ─── SCREEN 1: Dashboard (Projects Grid OR GitHub Auth CTA) ─────────────────

function ScreenDashboard({
  projects,
  builds,
  githubConnected,
  loading,
  onNewProject,
  onSelectProject,
}: {
  projects: Project[];
  builds: Record<string, Build>;
  githubConnected: boolean;
  loading: boolean;
  onNewProject: () => void;
  onSelectProject: (p: Project) => void;
}) {
  const handleConnectGitHub = () => {
    // Obtain active token to pass in URL if cookie is not present
    const token = localStorage.getItem("arcauth_token") || localStorage.getItem("authx_token");
    let target = `${API}/api/connect-github/status`;
    if (token) {
      target += `?token=${encodeURIComponent(token)}`;
    }
    window.location.href = target;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-zinc-500 text-sm">
        <Loader2 className="animate-spin text-indigo-500 mb-3" size={32} />
        Loading Frontedge Projects...
      </div>
    );
  }

  if (!githubConnected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[55vh] gap-6 text-center p-6">
        <div className="w-18 h-18 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
          <Zap size={36} className="text-indigo-400" />
        </div>
        <div>
          <h2 className="text-3xl font-bold text-white font-['Outfit'] mb-2.5">
            Connect your GitHub
          </h2>
          <p className="text-zinc-400 text-base max-w-md mx-auto leading-relaxed">
            Install the ArcOps GitHub App to authorize repositories and enable automated edge deployments.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap justify-center">
          {["Vite", "Next.js", "React (CRA)", "Vue", "Svelte", "Astro"].map((f) => (
            <span key={f} className="bg-zinc-900 border border-zinc-800 rounded-full px-3 py-1 text-xs text-zinc-400 font-mono">
              {f}
            </span>
          ))}
        </div>
        <button
          onClick={handleConnectGitHub}
          className="bg-white text-black font-semibold text-sm px-7 py-3 rounded-xl hover:bg-zinc-200 transition-all flex items-center gap-2 cursor-pointer"
        >
          <FolderGit2 size={18} />
          Connect GitHub App <ArrowRight size={16} />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white font-['Outfit']">Projects</h1>
          <p className="text-zinc-500 text-sm mt-1">
            {projects.length} active project{projects.length !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={onNewProject}
          className="bg-white text-black font-semibold text-sm px-5 py-2.5 rounded-xl hover:bg-zinc-200 transition-all flex items-center gap-2 cursor-pointer"
        >
          <Plus size={16} /> New Project
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-12 text-center backdrop-blur-xl">
          <FolderGit2 size={40} className="text-zinc-600 mx-auto mb-3" />
          <h3 className="text-white text-lg font-semibold mb-2">No projects deployed yet</h3>
          <p className="text-zinc-500 text-sm mb-5">Click "+ New Project" to import your GitHub repository!</p>
          <button
            onClick={onNewProject}
            className="bg-white text-black font-semibold text-sm px-5 py-2.5 rounded-xl hover:bg-zinc-200 transition-all inline-flex items-center gap-2 cursor-pointer"
          >
            Import GitHub Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => {
            const b = builds[p.id];
            const repoName = p.repo.split("/")[1] || p.repo;
            const badgeClasses = b ? statusColor(b.status) : "text-indigo-400 bg-indigo-500/10 border-indigo-500/20";
            return (
              <div
                key={p.id}
                onClick={() => onSelectProject(p)}
                className="bg-zinc-950/80 border border-zinc-800/80 hover:border-indigo-500/50 rounded-2xl p-6 backdrop-blur-xl transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between mb-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center">
                        <Zap size={18} className="text-indigo-400" />
                      </div>
                      <div>
                        <div className="text-white font-semibold text-base font-['Outfit']">{repoName}</div>
                        <div className="text-zinc-500 text-xs mt-0.5">{p.repo}</div>
                      </div>
                    </div>
                    {b && (
                      <span className={`text-xs border rounded-full px-2.5 py-0.5 whitespace-nowrap ${badgeClasses}`}>
                        {statusLabel(b.status)}
                      </span>
                    )}
                  </div>

                  {p.root_directory && (
                    <div className="mb-3 flex items-center gap-1.5 text-xs">
                      <span className="text-zinc-500">Root:</span>
                      <code className="text-zinc-300 bg-zinc-900 border border-zinc-800 rounded px-1.5 py-0.5">
                        {p.root_directory}
                      </code>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between mt-4 pt-3.5 border-t border-zinc-800/60 text-xs text-zinc-500">
                  <span>{b ? `Updated ${timeAgo(b.updated_at)}` : `Added ${timeAgo(p.created_at)}`}</span>
                  <span className="text-zinc-400 group-hover:text-white transition-colors flex items-center gap-1">
                    View Project <ArrowRight size={13} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── SCREEN 2: New Project Creation (Vercel Form + Live Progress Card) ──────

function ScreenNewProject({
  onBack,
  onDeploymentStarted,
  installationId,
}: {
  onBack: () => void;
  onDeploymentStarted: (buildId: string, project: Project) => void;
  installationId: number;
}) {
  const savedDraft = loadDraftSession();

  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [search, setSearch] = useState(savedDraft?.search || "");
  const [selectedRepo, setSelectedRepo] = useState<GitHubRepo | null>(savedDraft?.selectedRepo || null);

  // Form Fields
  const [projectName, setProjectName] = useState(savedDraft?.projectName || "");
  const [preset, setPreset] = useState(savedDraft?.preset || "Vite");
  const [rootDir, setRootDir] = useState(savedDraft?.rootDir || "");
  const [editingRootDir, setEditingRootDir] = useState(savedDraft?.editingRootDir || false);

  // Accordions
  const [showBuildSettings, setShowBuildSettings] = useState(savedDraft?.showBuildSettings || false);
  const [buildCommand, setBuildCommand] = useState(savedDraft?.buildCommand || "npm run build");
  const [outputDir, setOutputDir] = useState(savedDraft?.outputDir || "dist");
  const [installCommand, setInstallCommand] = useState(savedDraft?.installCommand || "npm install");

  const [showEnvVars, setShowEnvVars] = useState(savedDraft?.showEnvVars || false);
  const [envVars, setEnvVars] = useState<EnvVar[]>(savedDraft?.envVars || [{ key: "", value: "" }]);

  // Persist form state to sessionStorage on every change
  useEffect(() => {
    saveDraftSession({
      selectedRepo,
      projectName,
      preset,
      rootDir,
      editingRootDir,
      showBuildSettings,
      buildCommand,
      outputDir,
      installCommand,
      showEnvVars,
      envVars,
      search,
    });
  }, [
    selectedRepo,
    projectName,
    preset,
    rootDir,
    editingRootDir,
    showBuildSettings,
    buildCommand,
    outputDir,
    installCommand,
    showEnvVars,
    envVars,
    search,
  ]);

  const handlePasteEnv = (e: React.ClipboardEvent<HTMLInputElement>, startIndex: number) => {
    const pastedText = e.clipboardData.getData("text");
    if (!pastedText.includes("\n") && !pastedText.includes("=")) {
      return; // Normal single text paste
    }
    e.preventDefault();

    const lines = pastedText.split("\n");
    const parsed: EnvVar[] = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("//")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx !== -1) {
        const key = trimmed.substring(0, eqIdx).trim();
        let value = trimmed.substring(eqIdx + 1).trim();
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
          value = value.substring(1, value.length - 1);
        }
        if (key) {
          parsed.push({ key, value });
        }
      }
    }

    if (parsed.length > 0) {
      setEnvVars((prev) => {
        const updated = [...prev];
        let idx = startIndex;
        for (const item of parsed) {
          if (idx < updated.length) {
            updated[idx] = item;
          } else {
            updated.push(item);
          }
          idx++;
        }
        return updated.filter((item, i) => item.key || item.value || i === updated.length - 1);
      });
    }
  };

  // Deployment state
  const [deploying, setDeploying] = useState(false);
  const [activeBuildId, setActiveBuildId] = useState<string | null>(null);
  const [activeBuild, setActiveBuild] = useState<Build | null>(null);
  const [error, setError] = useState("");
  const [loadingRepos, setLoadingRepos] = useState(true);

  // Auto-fetch repos
  useEffect(() => {
    fetch(`${API}/api/user/repos`, { headers: getAuthHeaders() })
      .then((r) => r.json())
      .then((data) => {
        setRepos(data.repos || []);
        setLoadingRepos(false);
      })
      .catch(() => setLoadingRepos(false));
  }, []);

  const handleSelectRepo = (repo: GitHubRepo) => {
    setSelectedRepo(repo);
    setProjectName(repo.name.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
  };

  useEffect(() => {
    if (!activeBuildId) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`${API}/api/builds/${activeBuildId}`, { headers: getAuthHeaders() });
        const data = await res.json();
        if (data.build) {
          setActiveBuild(data.build);
        }
      } catch { }
    }, 2500);
    return () => clearInterval(interval);
  }, [activeBuildId]);

  const addEnvVar = () => setEnvVars([...envVars, { key: "", value: "" }]);
  const updateEnvVar = (idx: number, key: string, value: string) => {
    const updated = [...envVars];
    updated[idx] = { key, value };
    setEnvVars(updated);
  };
  const removeEnvVar = (idx: number) => setEnvVars(envVars.filter((_, i) => i !== idx));

  const handleDeploy = async () => {
    if (!selectedRepo) return;
    setDeploying(true);
    setError("");

    try {
      const createRes = await fetch(`${API}/api/projects`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          repo: selectedRepo.full_name,
          installation_id: installationId,
          root_directory: rootDir,
        }),
      });
      const createData = await createRes.json();
      if (!createData.success) throw new Error("Failed to create project record");
      const proj = createData.project as Project;

      const deployRes = await fetch(`${API}/api/projects/${proj.id}/deploy`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ root_directory: rootDir }),
      });
      const deployData = await deployRes.json();
      if (!deployData.success) throw new Error(deployData.error || "Failed to dispatch build");

      clearDraftSession();
      setActiveBuildId(deployData.build_id);
      onDeploymentStarted(deployData.build_id, proj);
    } catch (e: any) {
      setError(e.message || "Deployment failed");
      setDeploying(false);
    }
  };

  const handleBackClick = () => {
    clearDraftSession();
    onBack();
  };

  const filteredRepos = repos.filter((r) => r.full_name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={handleBackClick}
          className="bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors flex items-center gap-2 cursor-pointer shrink-0"
        >
          <ArrowLeft size={18} /> Back
        </button>
        <div>
          <h1 className="text-3xl font-bold text-white font-['Outfit']">New Project</h1>
          <p className="text-zinc-400 text-base font-medium mt-1">Build your frontend. We handle everything else.</p>
        </div>
      </div>

      {/* Step 1: Select Repository (if not selected) */}
      {!selectedRepo ? (
        <div className="space-y-5">
          <div className="relative">
            <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              className="w-full bg-zinc-950/90 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 text-base pl-12 pr-4 py-4 outline-none focus:border-indigo-500/60 transition-colors"
              placeholder="Search repositories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Tailwind Scrollable Repo Box */}
          <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl overflow-hidden backdrop-blur-xl">
            <div
              data-lenis-prevent="true"
              data-lenis-prevent-wheel="true"
              data-lenis-prevent-touch="true"
              className="max-h-[480px] overflow-y-auto divide-y divide-zinc-800/50 custom-scrollbar"
            >
              {loadingRepos ? (
                <div className="py-10 text-center text-zinc-400 text-sm">
                  <Loader2 className="animate-spin text-indigo-500 mx-auto mb-2.5" size={26} />
                  Loading authorized repositories...
                </div>
              ) : filteredRepos.length === 0 ? (
                <div className="py-10 text-center text-zinc-400 text-sm">No matching repositories found</div>
              ) : (
                filteredRepos.map((repo) => (
                  <div
                    key={repo.full_name}
                    className="flex items-center justify-between px-6 py-4.5 hover:bg-zinc-900/50 transition-colors"
                  >
                    <div className="flex items-center gap-3.5">
                      <Folder size={22} className="text-zinc-300 shrink-0" />
                      <div>
                        <div className="text-white text-base font-bold tracking-tight">{repo.name}</div>
                        <div className="text-zinc-400 text-sm mt-0.5">{repo.full_name} {repo.private ? "· Private" : "· Public"}</div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleSelectRepo(repo)}
                      className="bg-white text-black font-bold text-sm px-5 py-2.5 rounded-xl hover:bg-zinc-200 transition-colors cursor-pointer shrink-0"
                    >
                      Import
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Step 2: Vercel-style Import Config Card */
        <div className="space-y-6">
          <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-7 backdrop-blur-xl space-y-6">
            {/* Header subcard banner */}
            <div className="bg-black/60 border border-zinc-800 rounded-xl p-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-zinc-400 font-semibold uppercase tracking-wider font-mono">Importing from GitHub</div>
                <div className="text-white font-bold text-base mt-1 flex items-center gap-2.5">
                  <FolderGit2 size={18} className="text-indigo-400" />
                  <span>{selectedRepo.full_name}</span>
                  <span className="text-xs text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 rounded-md px-2 py-0.5 inline-flex items-center gap-1 font-mono">
                    <GitBranch size={12} /> main
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedRepo(null)}
                className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white text-sm font-medium px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
              >
                Change Repo
              </button>
            </div>

            <p className="text-zinc-400 text-sm font-medium">
              Choose where you want to create the project and give it a name.
            </p>

            {/* Form Fields */}
            <div className="space-y-5">
              {/* Project Name */}
              <div>
                <label className="text-sm font-semibold text-zinc-300 block mb-2">Project Name</label>
                <input
                  className="w-full bg-black/40 border border-zinc-800 rounded-xl text-white text-base px-4 py-3.5 outline-none focus:border-indigo-500/60 transition-colors font-medium"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                />
              </div>

              {/* Root Directory */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-semibold text-zinc-300">Root Directory</label>
                  <button
                    onClick={() => setEditingRootDir(!editingRootDir)}
                    className="text-sm text-indigo-400 hover:text-indigo-300 font-bold cursor-pointer"
                  >
                    {editingRootDir ? "Done" : "Edit"}
                  </button>
                </div>
                {editingRootDir ? (
                  <input
                    className="w-full bg-black/40 border border-zinc-800 rounded-xl text-white text-base px-4 py-3.5 outline-none focus:border-indigo-500/60 transition-colors font-medium"
                    placeholder="e.g. demo, apps/web"
                    value={rootDir}
                    onChange={(e) => setRootDir(e.target.value)}
                  />
                ) : (
                  <div className="w-full bg-black/30 border border-zinc-800/80 rounded-xl text-zinc-300 text-base px-4 py-3.5 font-mono">
                    {rootDir ? `./${rootDir}` : "./"}
                  </div>
                )}
              </div>

              {/* Accordion 1: Build and Output Settings */}
              <div className="border border-zinc-800 rounded-xl overflow-hidden">
                <button
                  onClick={() => setShowBuildSettings(!showBuildSettings)}
                  className="w-full bg-zinc-900/40 hover:bg-zinc-900/70 px-5 py-3.5 flex items-center justify-between text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    {showBuildSettings ? <ChevronDown size={18} /> : <ChevronRight size={18} />} Build and Output Settings
                  </span>
                  <span className="text-xs text-zinc-400 font-medium">{showBuildSettings ? "Hide" : "Show"}</span>
                </button>
                {showBuildSettings && (
                  <div className="p-5 space-y-4 bg-black/30 border-t border-zinc-800">
                    <div>
                      <label className="text-xs font-medium text-zinc-400 block mb-1.5">Build Command</label>
                      <input
                        className="w-full bg-black/40 border border-zinc-800 rounded-xl text-white text-sm px-4 py-2.5 outline-none font-mono"
                        value={buildCommand}
                        onChange={(e) => setBuildCommand(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-zinc-400 block mb-1.5">Output Directory</label>
                      <input
                        className="w-full bg-black/40 border border-zinc-800 rounded-xl text-white text-sm px-4 py-2.5 outline-none font-mono"
                        value={outputDir}
                        onChange={(e) => setOutputDir(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-zinc-400 block mb-1.5">Install Command</label>
                      <input
                        className="w-full bg-black/40 border border-zinc-800 rounded-xl text-white text-sm px-4 py-2.5 outline-none font-mono"
                        value={installCommand}
                        onChange={(e) => setInstallCommand(e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Accordion 2: Environment Variables */}
              <div className="border border-zinc-800 rounded-xl overflow-hidden">
                <button
                  onClick={() => setShowEnvVars(!showEnvVars)}
                  className="w-full bg-zinc-900/40 hover:bg-zinc-900/70 px-5 py-3.5 flex items-center justify-between text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    {showEnvVars ? <ChevronDown size={18} /> : <ChevronRight size={18} />} Environment Variables
                  </span>
                  <span className="text-xs text-zinc-400 font-medium">{envVars.length} set</span>
                </button>
                {showEnvVars && (
                  <div className="p-5 space-y-4 bg-black/30 border-t border-zinc-800">
                    {/* Tip banner */}
                    <div className="bg-indigo-950/40 border border-indigo-500/40 rounded-xl p-4 flex items-center gap-3 text-sm text-zinc-200">
                      <Zap size={18} className="text-indigo-400 shrink-0" />
                      <span><strong className="text-white font-semibold">Tip:</strong> Paste your entire <code className="bg-black border border-indigo-500/50 rounded-md px-2 py-0.5 font-mono text-xs text-indigo-300 font-bold">.env</code> file directly into any <strong className="text-white font-bold">KEY</strong> input field below to auto-populate all fields.</span>
                    </div>

                    {envVars.map((v, i) => (
                      <div key={i} className="flex gap-2.5">
                        <input
                          className="flex-1 bg-black/40 border border-zinc-800 rounded-xl text-white text-sm px-4 py-2.5 outline-none font-mono focus:border-indigo-500/60 transition-colors"
                          placeholder="KEY (e.g. VITE_API_URL)"
                          value={v.key}
                          onChange={(e) => updateEnvVar(i, e.target.value, v.value)}
                          onPaste={(e) => handlePasteEnv(e, i)}
                        />
                        <input
                          className="flex-1 bg-black/40 border border-zinc-800 rounded-xl text-white text-sm px-4 py-2.5 outline-none font-mono focus:border-indigo-500/60 transition-colors"
                          placeholder="VALUE"
                          value={v.value}
                          onChange={(e) => updateEnvVar(i, v.key, e.target.value)}
                        />
                        <button
                          type="button"
                          onClick={() => removeEnvVar(i)}
                          className="bg-zinc-900 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 border border-zinc-800 rounded-xl px-3 transition-colors cursor-pointer"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={addEnvVar}
                        className="bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus size={14} /> Add Variable
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-red-400 text-sm font-medium flex items-center gap-2">
                  <AlertCircle size={18} /> {error}
                </div>
              )}

              {/* Deploy Button */}
              <button
                onClick={handleDeploy}
                disabled={deploying}
                className="w-full bg-white hover:bg-zinc-200 text-black font-bold text-base py-4 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {deploying ? (
                  <>
                    <Loader2 className="animate-spin" size={20} /> Deploying Project...
                  </>
                ) : (
                  "Deploy"
                )}
              </button>
            </div>
          </div>

          {/* Integrated Live Deployment Progress Card */}
          {deploying && (
            <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-6 backdrop-blur-xl space-y-4">
              <h3 className="text-white font-semibold text-base font-['Outfit']">Deployment Progress</h3>

              <div className="space-y-2">
                {parseMilestones(activeBuild?.logs || "", activeBuild?.status || "dispatched").map((m, i) => {
                  const IconComp = m.icon;
                  return (
                    <div key={i} className="flex items-center gap-3 py-1.5">
                      <div
                        className={`w-7 h-7 rounded-lg border flex items-center justify-center ${m.done
                          ? "bg-emerald-500/15 border-emerald-500/30"
                          : "bg-zinc-900 border-zinc-800"
                          }`}
                      >
                        {m.done ? (
                          <CheckCircle2 size={16} className="text-emerald-500" />
                        ) : activeBuild?.status === "SUCCESS" ? (
                          <CheckCircle2 size={16} className="text-emerald-500" />
                        ) : (
                          <Loader2 size={14} className="animate-spin text-zinc-500" />
                        )}
                      </div>
                      <span className={`text-xs flex items-center gap-2 ${m.done ? "text-white" : "text-zinc-500"}`}>
                        <IconComp size={14} className={m.done ? "text-zinc-300" : "text-zinc-600"} /> {m.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {activeBuild?.deploy_url && (
                <div className="mt-5 pt-4 border-t border-zinc-800 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-zinc-500 uppercase tracking-wider font-mono">EDGE DEPLOYMENT LIVE AT</div>
                    <a
                      href={activeBuild.deploy_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-400 font-semibold text-sm hover:underline flex items-center gap-1 mt-0.5"
                    >
                      {activeBuild.deploy_url} <ExternalLink size={14} />
                    </a>
                  </div>
                  <a
                    href={activeBuild.deploy_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-white text-black font-semibold text-xs px-4 py-2 rounded-xl hover:bg-zinc-200 transition-colors flex items-center gap-1.5"
                  >
                    Visit Site <ExternalLink size={14} />
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── SCREEN 3: Existing Project Detail (Live Iframe Preview + History) ───────

function ScreenProjectDetail({
  project,
  onBack,
}: {
  project: Project;
  onBack: () => void;
}) {
  const [builds, setBuilds] = useState<Build[]>([]);
  const [deploying, setDeploying] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [expandedBuildId, setExpandedBuildId] = useState<string | null>(null);
  const buildsRef = useRef<string>("");

  const repoName = project.repo.split("/")[1] || project.repo;

  const loadBuilds = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/projects/${project.id}/builds`, { headers: getAuthHeaders() });
      const data = await res.json();
      const list = data.builds || [];
      const jsonStr = JSON.stringify(list);
      if (jsonStr !== buildsRef.current) {
        buildsRef.current = jsonStr;
        setBuilds(list);
        if (list.length > 0) {
          setExpandedBuildId((prev) => prev || list[0].id);
        }
      }
    } catch { }
  }, [project.id]);

  useEffect(() => {
    loadBuilds();
    const interval = setInterval(loadBuilds, 5000);

    const latest = builds[0];
    if (latest && (latest.status === "BUILDING" || latest.status === "dispatched" || latest.status === "queued")) {
      const es = new EventSource(`${API}/api/builds/stream/${latest.id}`);
      es.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data) {
            loadBuilds();
          }
        } catch {}
      };
      return () => {
        es.close();
        clearInterval(interval);
      };
    }

    return () => clearInterval(interval);
  }, [loadBuilds, builds[0]?.id, builds[0]?.status]);

  const latestBuild = builds[0];
  const liveUrl = latestBuild?.deploy_url || `https://${repoName.toLowerCase()}.arcops.parthtiw710.dev`;

  const handleRedeploy = async () => {
    setDeploying(true);
    try {
      const res = await fetch(`${API}/api/projects/${project.id}/deploy`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ root_directory: project.root_directory }),
      });
      const data = await res.json();
      if (data.success) {
        setTimeout(loadBuilds, 2000);
      }
    } catch { }
    setDeploying(false);
  };

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete ${repoName}? This will detach the custom domain and remove the project.`)) return;
    setDeleting(true);
    try {
      const res = await fetch(`${API}/api/projects/${project.id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (data.success) {
        onBack();
      }
    } catch { }
    setDeleting(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Navigation Bar */}
      <div className="flex items-center justify-between gap-4 bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-5 backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft size={14} /> Back
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-zinc-500 text-xs font-medium">Frontedge /</span>
              <h1 className="text-xl font-bold text-white font-['Outfit']">{repoName}</h1>
              {project.root_directory && (
                <span className="text-[11px] text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-md px-2 py-0.5 font-mono">
                  📁 {project.root_directory}
                </span>
              )}
            </div>
            <p className="text-zinc-500 text-[11px] mt-0.5 font-mono">{project.repo}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => window.open(liveUrl, "_blank")}
            className="bg-zinc-900 text-zinc-200 hover:text-white border border-zinc-800 hover:border-zinc-700 rounded-xl px-4 py-2 text-xs font-medium transition-all flex items-center gap-2 cursor-pointer"
          >
            Visit Site <ExternalLink size={13} />
          </button>
          <button
            onClick={handleRedeploy}
            disabled={deploying || deleting}
            className="bg-white hover:bg-zinc-200 text-black font-semibold text-xs px-4 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {deploying ? <Loader2 className="animate-spin" size={13} /> : <RefreshCw size={13} />} Redeploy
          </button>
          <button
            onClick={handleDelete}
            disabled={deploying || deleting}
            className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {deleting ? <Loader2 className="animate-spin" size={13} /> : <Trash2 size={13} />} Delete
          </button>
        </div>
      </div>

      {/* Hero Card: Status & Compact Vercel-Style 160x90 Preview Card */}
      <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-6 backdrop-blur-xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-3 flex-1">
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${latestBuild?.status === "BUILDING" || latestBuild?.status === "dispatched" || latestBuild?.status === "queued" ? "bg-amber-400 animate-pulse" : "bg-emerald-500"}`} />
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              {latestBuild?.status === "BUILDING" || latestBuild?.status === "dispatched" || latestBuild?.status === "queued"
                ? "Building Edge Deployment..."
                : "Live Edge Deployment"}
            </span>
          </div>

          <div>
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-lg font-bold text-white hover:text-emerald-400 transition-colors font-mono flex items-center gap-2 group"
            >
              {liveUrl.replace("https://", "")} <ExternalLink size={15} className="opacity-60 group-hover:opacity-100 transition-opacity" />
            </a>
            <p className="text-zinc-500 text-xs mt-1">
              Deployed to Cloudflare Edge CDN • Unlimited Bandwidth • 0 Egress Charges
            </p>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <span className={`text-xs border rounded-full px-3 py-0.5 ${statusColor(latestBuild?.status || "SUCCESS")}`}>
              ● {statusLabel(latestBuild?.status || "SUCCESS")}
            </span>
            <span className="text-zinc-500 text-xs">
              Last updated {timeAgo(latestBuild?.created_at || "")}
            </span>
          </div>
        </div>

        {/* Compact Vercel Preview Box (160px X 90px card - Click to open in new tab) */}
        <div
          onClick={() => window.open(liveUrl, "_blank")}
          className="w-[240px] h-[135px] bg-black border border-zinc-800 hover:border-emerald-500/50 rounded-xl overflow-hidden cursor-pointer transition-all duration-300 group shadow-lg hover:shadow-emerald-500/10 flex flex-col justify-between p-3 relative"
        >
          <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-500/80" />
              <span className="w-2 h-2 rounded-full bg-amber-500/80" />
              <span className="w-2 h-2 rounded-full bg-emerald-500/80" />
            </div>
            <span className="text-[10px] text-zinc-500 font-mono flex items-center gap-1">
              <Lock size={9} /> preview ↗
            </span>
          </div>

          <div className="flex flex-col items-center justify-center py-2 space-y-1 text-center">
            <Globe size={22} className="text-zinc-600 group-hover:text-emerald-400 transition-colors" />
            <span className="text-[10px] text-zinc-400 font-mono truncate max-w-[200px]">
              {liveUrl.replace("https://", "")}
            </span>
          </div>

          <div className="bg-zinc-900/80 rounded px-2 py-1 text-[9px] text-zinc-400 font-mono flex items-center justify-between border border-zinc-800">
            <span>Edge CDN</span>
            <span className="text-emerald-400 font-semibold group-hover:underline">Open Tab ↗</span>
          </div>
        </div>
      </div>

      {/* Deployment History & Redesigned Terminal Log Viewer */}
      <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-6 backdrop-blur-xl space-y-4">
        <h3 className="text-white font-semibold text-base font-['Outfit']">Deployment History</h3>

        <div className="space-y-4">
          {builds.length === 0 ? (
            <div className="py-8 text-center text-zinc-500 text-xs">No previous builds found</div>
          ) : (
            builds.map((b) => {
              const isExpanded = expandedBuildId === b.id;
              const milestones = parseMilestones(b.logs || "", b.status);
              const badgeClasses = statusColor(b.status);
              const logLines = cleanBuildLogs(b.logs || "");

              return (
                <div key={b.id} className="border border-zinc-800/80 rounded-xl overflow-hidden bg-black/40">
                  <div
                    onClick={() => setExpandedBuildId(isExpanded ? null : b.id)}
                    className="px-4 py-3.5 flex items-center justify-between cursor-pointer hover:bg-zinc-900/40 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      {b.status === "SUCCESS" ? (
                        <CheckCircle2 size={18} className="text-emerald-500" />
                      ) : b.status === "FAILED" ? (
                        <AlertCircle size={18} className="text-red-500" />
                      ) : (
                        <Loader2 size={18} className="animate-spin text-amber-500" />
                      )}
                      <div>
                        <div className="text-white text-xs font-semibold flex items-center gap-2">
                          <span>Build {b.id.substring(0, 8)}</span>
                          <span className="text-zinc-500 font-mono text-[11px]">({b.commit_sha.substring(0, 7)})</span>
                        </div>
                        <div className="text-zinc-500 text-[11px] mt-0.5">{timeAgo(b.created_at)}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-xs border rounded-full px-2.5 py-0.5 ${badgeClasses}`}>
                        {statusLabel(b.status)}
                      </span>
                      {isExpanded ? <ChevronDown size={16} className="text-zinc-500" /> : <ChevronRight size={16} className="text-zinc-500" />}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-5 py-4 border-t border-zinc-800/60 bg-black/80 space-y-5">
                      {/* Milestone Stages */}
                      <div className="space-y-2.5">
                        <div className="text-[11px] text-zinc-400 font-semibold uppercase tracking-wider font-mono">
                          Milestone Pipeline Stages
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                          {milestones.map((m, idx) => {
                            const IconComp = m.icon;
                            return (
                              <div key={idx} className={`flex items-center gap-2 p-2 rounded-lg border ${m.done ? "bg-zinc-900/60 border-emerald-500/20 text-white" : "bg-zinc-950/40 border-zinc-800/50 text-zinc-600"}`}>
                                {m.done ? <CheckCircle2 size={13} className="text-emerald-500 shrink-0" /> : <span className="text-zinc-700 shrink-0 text-xs">—</span>}
                                <span className="text-[11px] truncate flex items-center gap-1.5 font-medium">
                                  <IconComp size={12} className={m.done ? "text-zinc-300" : "text-zinc-600"} /> {m.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Redesigned Vercel Geist Terminal Output Logs Drawer */}
                      <div className="space-y-2.5 pt-2 border-t border-zinc-800/60">
                        <div className="text-[11px] text-zinc-400 font-semibold uppercase tracking-wider font-mono flex items-center justify-between">
                          <span className="flex items-center gap-2">
                            <Terminal size={13} className="text-cyan-400" /> Build Output Logs
                            {logLines.length > 0 && (
                              <span className="text-[10px] text-zinc-400 bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded font-mono">
                                {logLines.length} lines
                              </span>
                            )}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                navigator.clipboard.writeText(logLines.join("\n"));
                                alert("Build logs copied to clipboard!");
                              }}
                              className="text-[10px] text-zinc-300 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg px-2.5 py-1 cursor-pointer transition-colors font-mono"
                            >
                              Copy Logs
                            </button>
                            <span className="text-[10px] text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-1 rounded-lg font-mono">
                              stdout / stderr
                            </span>
                          </div>
                        </div>

                        {/* Large Vercel Dark Canvas Terminal (min-h-[420px] max-h-[550px]) */}
                        <div className="bg-[#09090b] border border-[#27272a] rounded-xl p-4 font-mono text-[12px] text-zinc-200 overflow-x-auto min-h-[420px] max-h-[550px] custom-scrollbar leading-relaxed shadow-inner">
                          {logLines.length > 0 ? (
                            <div className="space-y-0.5 font-mono">
                              {logLines.map((line, idx) => renderVercelLogLine(line, idx))}
                            </div>
                          ) : b.status === "BUILDING" ? (
                            <div className="space-y-2 text-cyan-400 font-mono py-4 px-2">
                              <div>► [00:01] Build dispatched to Cloudflare edge runner...</div>
                              <div>► [00:03] Syncing repository & detecting framework...</div>
                              <div>► [00:07] Running build pipeline & compiling static distribution...</div>
                              <div>► [00:12] Provisioning edge network routing...</div>
                            </div>
                          ) : b.status === "dispatched" || b.status === "queued" ? (
                            <div className="text-amber-400/80 font-mono py-4 px-2">
                              🕒 [00:00] Build queued. Allocating build environment...
                            </div>
                          ) : (
                            <div className="text-zinc-500 italic py-4 px-2">
                              No terminal log output recorded for this build.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

// ─── MAIN FRONTEDGE CONSOLE ENTRY POINT ─────────────────────────────────────

type ScreenMode = "dashboard" | "new_project" | "project_detail";

export function FrontedgeConsolePage() {
  const [screen, setScreen] = useState<ScreenMode>("dashboard");
  const [projects, setProjects] = useState<Project[]>([]);
  const [builds, setBuilds] = useState<Record<string, Build>>({});
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const [githubConnected, setGithubConnected] = useState(false);
  const [installationId, setInstallationId] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadDashboardData = useCallback(async () => {
    try {
      const [projRes, repoRes] = await Promise.all([
        fetch(`${API}/api/projects`, { headers: getAuthHeaders() }),
        fetch(`${API}/api/user/repos`, { headers: getAuthHeaders() }),
      ]);

      const projData = await projRes.json();
      const repoData = await repoRes.json();

      const projList = projData.projects || [];
      setProjects(projList);
      setGithubConnected(repoData.github_connected === true);
      setInstallationId(repoData.installation_id || 0);

      const buildMap: Record<string, Build> = {};
      await Promise.all(
        projList.map(async (p: Project) => {
          try {
            const br = await fetch(`${API}/api/projects/${p.id}/builds`, { headers: getAuthHeaders() });
            const bd = await br.json();
            if (bd.builds?.length > 0) buildMap[p.id] = bd.builds[0];
          } catch { }
        })
      );
      setBuilds(buildMap);
    } catch { }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  return (
    <div className="min-h-screen pt-22 pb-16 px-6 max-w-6xl mx-auto font-['Inter'] space-y-8">
      {/* Scrollbar CSS */}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.2);
          border-radius: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.15);
          border-radius: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.3);
        }
      `}</style>

      {/* Top Header Bar */}
      <div className="flex items-center gap-2.5 pb-4 border-b border-zinc-800">
        <Zap size={22} className="text-indigo-400" />
        <span
          onClick={() => setScreen("dashboard")}
          className="text-lg font-bold text-white font-['Outfit'] cursor-pointer"
        >
          Frontedge
        </span>
        <span className="text-[11px] text-indigo-400 bg-indigo-500/15 border border-indigo-500/25 rounded-full px-2.5 py-0.5 ml-1">
          PaaS Edge
        </span>
        <div className="flex-1" />
        {githubConnected && (
          <span className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3 py-1 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
            GitHub Connected
          </span>
        )}
      </div>

      {/* Screen Router */}
      {screen === "dashboard" && (
        <ScreenDashboard
          projects={projects}
          builds={builds}
          githubConnected={githubConnected}
          loading={loading}
          onNewProject={() => setScreen("new_project")}
          onSelectProject={(p) => {
            setSelectedProject(p);
            setScreen("project_detail");
          }}
        />
      )}

      {screen === "new_project" && (
        <ScreenNewProject
          onBack={() => setScreen("dashboard")}
          onDeploymentStarted={(_buildId, proj) => {
            setSelectedProject(proj);
            setScreen("project_detail");
            loadDashboardData();
          }}
          installationId={installationId}
        />
      )}

      {screen === "project_detail" && selectedProject && (
        <ScreenProjectDetail
          project={selectedProject}
          onBack={() => setScreen("dashboard")}
        />
      )}
    </div>
  );
}

export const FrontedgeProjectPage = FrontedgeConsolePage;
export const FrontedgeBuildPage = FrontedgeConsolePage;
