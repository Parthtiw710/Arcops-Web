import React, { useState, useEffect } from "react";
import {
  ArrowRight,
  LayoutDashboard,
  LogIn,
  Download,
  CheckCircle2,
  X,
  Sparkles,
} from "lucide-react";

interface ActionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AGENT_MD_CONTENT = `# 📱 ArcOps Complete API & SDK Specification (\`AGENT.md\`)

This guide is designed for **application developers and AI coding agents** building applications on top of ArcOps. It provides an **exhaustive, 100% verified reference for all official client libraries (TypeScript, Python, Go, Java)** and raw HTTP/REST/ConnectRPC protocol payloads.

---

## 🔑 1. Gateway Base URL & Headers

* **Gateway Base URL**: \`http://localhost:8000\`
* **ConnectRPC Base Path**: \`http://localhost:8000/dbmux.v1.<Service>/<Method>\`

### HTTP Authentication Headers
\`\`\`http
Content-Type: application/json
Authorization: Bearer <JWT_TOKEN>
X-Anon-Key: arc_live_...
X-Service-Role-Key: arc_secret_...
\`\`\`

---

## 📦 2. Package Manager Installation & Initialization (All 4 Languages)

### 1. ⚡ TypeScript / JavaScript (\`@arcops-cloud/sdk\`)
\`\`\`bash
npm install @arcops-cloud/sdk
\`\`\`

\`\`\`typescript
import { createClient } from "@arcops-cloud/sdk";

export const arcops = createClient({
  gatewayUrl: "http://localhost:8000",
  apiKey: "arc_live_...",
  authToken: "eyJhbGciOiJIUzI1...",
});
\`\`\`

---

### 2. 🐍 Python (\`arcops-cloud\`)
\`\`\`bash
pip install arcops-cloud
\`\`\`

\`\`\`python
from arcops import ArcOpsClient

arcops = ArcOpsClient(
    gateway_url="http://localhost:8000",
    api_key="arc_live_...",
    auth_token="eyJhbGciOiJIUzI1..."
)
\`\`\`

---

### 3. 🐹 Go (\`arcops/sdk/go\`)
\`\`\`bash
go get github.com/arcops/arcops/sdk/go
\`\`\`

\`\`\`go
client := arcops.NewClient(arcops.Config{
    BaseURL: "http://localhost:8000",
    APIKey:  "arc_live_...",
})
res, err := client.DB.Query(ctx, "SELECT * FROM users WHERE active = $1", true)
\`\`\`

---

### 4. ☕ Java (\`io.arcops:arcops-sdk\`)
\`\`\`xml
<dependency>
    <groupId>io.arcops</groupId>
    <artifactId>arcops-sdk</artifactId>
    <version>1.0.0</version>
</dependency>
\`\`\`

\`\`\`java
ArcOpsClient arcops = new ArcOpsClient("http://localhost:8000", "arc_live_...", "eyJhbGciOiJIUzI1...", null);
String result = arcops.db.query("SELECT * FROM users WHERE active = true");
\`\`\`

---

## 🔑 3. ArcAuth Identity Module

| SDK Function | HTTP Endpoint | Request | Response |
|:---|:---|:---|:---|
| \`signup({ email, password, fullName })\` | \`POST /api/auth/register\` | \`{"email":"u@ex.com","password":"pass","full_name":"John"}\` | \`{"token":"jwt...","user":{...}}\` |
| \`login({ email, password })\` | \`POST /api/auth/login\` | \`{"email":"u@ex.com","password":"pass"}\` | \`{"token":"jwt...","user":{...}}\` |
| \`me()\` | \`GET /api/auth/me\` | *(None)* | \`{"user":{"id":"usr_1","email":"u@ex.com"}}\` |
| \`logout()\` | \`POST /api/auth/logout\` | \`{}\` | \`{"message":"Logged out"}\` |
| \`sendOTP({ recipient })\` | \`POST /api/auth/otp/send\` | \`{"recipient":"+1234567890"}\` | \`{"message":"OTP sent"}\` |
| \`verifyOTP({ recipient, code })\` | \`POST /api/auth/otp/verify\` | \`{"recipient":"+1234567890","code":"123456"}\` | \`{"token":"jwt..."}\` |
| \`sendMagicLink({ email })\` | \`POST /api/auth/magic-link/send\` | \`{"email":"u@ex.com"}\` | \`{"message":"Magic link sent"}\` |
| \`verifyMagicLink({ token })\` | \`POST /api/auth/magic-link/verify\` | \`{"token":"magic_123"}\` | \`{"token":"jwt..."}\` |
| \`createAPIKey({ name })\` | \`POST /api/auth/api-keys\` | \`{"name":"Frontend Key"}\` | \`{"id":"key_1","raw_key":"arc_live_..."}\` |
| \`listAPIKeys()\` | \`GET /api/auth/api-keys\` | *(None)* | \`{"api_keys":[{"id":"key_1","name":"Key"}]}\` |
| \`revokeAPIKey(keyId)\` | \`DELETE /api/auth/api-keys/{id}\` | *(None)* | \`{"message":"Key revoked"}\` |
| \`getQuotas()\` | \`GET /api/auth/tenant/quotas\` | *(None)* | \`{"db_mode":"isolated","db_quota_mb":500}\` |

---

## 🗄️ 4. DBMux Multistore Data Engines

| SDK Function | ConnectRPC Path | Request | Response |
|:---|:---|:---|:---|
| \`query(sql, params)\` | \`/dbmux.v1.Postgres/Query\` | \`{"sql":"SELECT * FROM users WHERE active = $1","params":[true]}\` | \`{"rows":[{"id":1,"name":"Alice"}]}\` |
| \`exec(sql, params)\` | \`/dbmux.v1.Postgres/Exec\` | \`{"sql":"UPDATE users SET active = $1","params":[false]}\` | \`{"rows_affected":1}\` |
| \`mysql.query(sql, params)\` | \`/dbmux.v1.MySQL/Query\` | \`{"sql":"SELECT * FROM orders WHERE status = ?","params":["shipped"]}\` | \`{"rows":[{"id":10}]}\` |
| \`mongo.find(collection, filter)\` | \`/dbmux.v1.Mongo/Find\` | \`{"collection":"logs","filter":{"level":"error"}}\` | \`{"documents":[{"_id":"1"}]}\` |
| \`mongo.insert(collection, document)\` | \`/dbmux.v1.Mongo/Insert\` | \`{"collection":"logs","document":{"level":"info"}}\` | \`{"inserted_id":"1"}\` |
| \`vector.search(collection, vector, limit)\` | \`/dbmux.v1.Vector/Search\` | \`{"collection":"docs","vector":[0.1,0.2],"limit":5}\` | \`{"results":[{"id":"d1","score":0.98}]}\` |
| \`vector.upsert(collection, id, vector, metadata)\` | \`/dbmux.v1.Vector/Upsert\` | \`{"collection":"docs","id":"d1","vector":[0.1,0.2],"metadata":{}}\` | \`{"status":"upserted"}\` |

---

## ⚡ 5. KV, State, Queue, PubSub, Secrets & Cron

| SDK Function | ConnectRPC Path | Request | Response |
|:---|:---|:---|:---|
| \`kv.set(key, value, ttlSeconds)\` | \`/dbmux.v1.KV/Set\` | \`{"key":"theme","value":"dark","ttl_seconds":3600}\` | \`{"status":"ok"}\` |
| \`kv.get(key)\` | \`/dbmux.v1.KV/Get\` | \`{"key":"theme"}\` | \`{"key":"theme","value":"dark"}\` |
| \`kv.delete(key)\` | \`/dbmux.v1.KV/Delete\` | \`{"key":"theme"}\` | \`{"status":"deleted"}\` |
| \`state.save(key, value)\` | \`/dbmux.v1.State/SaveState\` | \`{"key":"s1","value":{"step":2}}\` | \`{"status":"ok"}\` |
| \`state.get(key)\` | \`/dbmux.v1.State/GetState\` | \`{"key":"s1"}\` | \`{"key":"s1","value":{"step":2}}\` |
| \`queue.enqueue(queueName, payload)\` | \`/dbmux.v1.Queue/Enqueue\` | \`{"queue_name":"pdf","payload":"{}"}\` | \`{"message_id":"msg_1"}\` |
| \`queue.dequeue(queueName)\` | \`/dbmux.v1.Queue/Dequeue\` | \`{"queue_name":"pdf"}\` | \`{"message_id":"msg_1","payload":"{}"}\` |
| \`pubsub.publish(channel, payload)\` | \`/dbmux.v1.PubSub/Publish\` | \`{"channel":"events","payload":"{}"}\` | \`{"receivers":3}\` |
| \`secret.getSecret(key)\` | \`/dbmux.v1.Secret/GetSecret\` | \`{"key":"STRIPE_KEY"}\` | \`{"key":"STRIPE_KEY","value":"sk_123"}\` |
| \`secret.getBulkSecrets()\` | \`/dbmux.v1.Secret/GetBulkSecrets\` | \`{}\` | \`{"secrets":{"STRIPE_KEY":"sk_123"}}\` |
| \`cron.registerCron(name, expr, payload)\` | \`/dbmux.v1.Cron/RegisterCron\` | \`{"cron_name":"c1","cron_expr":"0 0 * * *","payload":"{}"}\` | \`{"cron_id":"c1"}\` |

---

## 📦 6. BuckStream Storage Module

| SDK Function | HTTP Endpoint | Request | Response |
|:---|:---|:---|:---|
| \`upload(fileKey, file)\` | \`POST /api/storage/intent\` + \`/api/upload/proxy\` | \`{"filename":"avatar.png","size":1024}\` | \`{"status":"uploaded","key":"uploads/avatar.png"}\` |
| \`download(fileKey)\` | \`GET /api/storage/download/{key}\` | *(None)* | Binary Stream or HTTP 302 Redirect |
| \`list(prefix)\` | \`GET /api/storage/list?prefix=...\` | *(None)* | \`{"files":[{"key":"file1.png","size":1024}]}\` |
| \`delete(fileKey)\` | \`DELETE /api/storage/delete/{key}\` | *(None)* | \`{"message":"File deleted"}\` |

---

## 🛠️ 7. Frontedge CI/CD Build Engine

| SDK Function | HTTP Endpoint | Request | Response |
|:---|:---|:---|:---|
| \`listProjects()\` | \`GET /api/frontedge/projects\` | *(None)* | \`{"projects":[{"id":"prj_1","name":"App"}]}\` |
| \`createProject({ name, repositoryUrl, framework })\` | \`POST /api/frontedge/projects\` | \`{"name":"App","repository_url":"https://...","framework":"nextjs"}\` | \`{"id":"prj_1","name":"App"}\` |
| \`deleteProject(projectId)\` | \`DELETE /api/frontedge/projects/{id}\` | *(None)* | \`{"message":"Project deleted"}\` |
| \`triggerBuild({ projectId, branch })\` | \`POST /api/frontedge/builds\` | \`{"project_id":"prj_1","branch":"main"}\` | \`{"id":"bld_1","status":"queued"}\` |
| \`listBuilds(projectId)\` | \`GET /api/frontedge/builds/{projectId}\` | *(None)* | \`{"builds":[{"id":"bld_1","status":"success"}]}\` |
| \`getBuildLogs(buildId)\` | \`GET /api/frontedge/builds/logs/{buildId}\` | *(None)* | \`{"logs":"[BUILD] Compiling..."}\` |
`;

export function ActionModal({ isOpen, onClose }: ActionModalProps) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadDone, setDownloadDone] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const token = localStorage.getItem("arcauth_token") || localStorage.getItem("authx_token");
      setIsLoggedIn(!!token);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const blob = new Blob([AGENT_MD_CONTENT], { type: "text/markdown;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "AGENT.md";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setDownloadDone(true);
      setTimeout(() => setDownloadDone(false), 4000);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
    >
      {/* Modal Container */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-3xl border border-neutral-800/90 bg-[#0c0c10] text-white shadow-[0_0_80px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col relative"
      >
        {/* Top Glow Highlights */}
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[500px] h-40 bg-gradient-to-r from-purple-600/30 via-indigo-600/30 to-emerald-600/20 blur-3xl pointer-events-none rounded-full" />

        {/* Modal Header */}
        <div className="flex items-center justify-between px-8 py-6 border-b border-neutral-800/80 bg-[#111116] relative z-10">
          <div>
            <h2 className="text-xl md:text-2xl font-extrabold text-white tracking-tight flex items-center gap-3">
              Developer Onboarding
              <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-purple-500/20 to-indigo-500/20 border border-purple-500/40 text-purple-300 text-xs font-black uppercase tracking-wider">
                ArcOps 1.0
              </span>
            </h2>
            <p className="text-sm text-neutral-400 font-normal mt-1">
              Complete these 3 simple steps to connect your project or AI coding agent
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="size-9 rounded-xl border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 hover:text-white flex items-center justify-center text-neutral-400 transition-all cursor-pointer shadow-sm"
            title="Close Window"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Modal Body / 3 Vibrant Mature Step Cards */}
        <div className="p-6 md:p-8 space-y-4 relative z-10">
          {/* STEP 1: AUTHENTICATION CARD (ELECTRIC PURPLE) */}
          <div
            className={`p-5 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 bg-gradient-to-r ${
              isLoggedIn
                ? "border-purple-500/40 from-purple-950/20 via-purple-900/10 to-indigo-950/20"
                : "border-purple-500/30 from-purple-950/30 via-[#13131a] to-[#13131a] hover:border-purple-500/60"
            }`}
          >
            <div className="flex items-center gap-4">
              <span
                className={`size-11 rounded-xl flex items-center justify-center text-base font-black shrink-0 border shadow-md ${
                  isLoggedIn
                    ? "bg-purple-500/20 border-purple-400 text-purple-300"
                    : "bg-purple-600/30 border-purple-500/50 text-purple-200"
                }`}
              >
                {isLoggedIn ? <CheckCircle2 className="size-6 text-purple-400" /> : "01"}
              </span>
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <h3 className="text-base md:text-lg font-bold text-white tracking-tight">
                    {isLoggedIn ? "Authenticated Account" : "Sign In or Create Account"}
                  </h3>
                  {isLoggedIn && (
                    <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 text-xs font-extrabold uppercase">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-xs md:text-sm text-neutral-300 font-normal leading-relaxed">
                  {isLoggedIn
                    ? "Your session is active. You can generate API keys in your workspace."
                    : "Register your free developer account or sign in to access cloud services."}
                </p>
              </div>
            </div>

            {!isLoggedIn && (
              <a
                href="/login?redirect=/"
                onClick={() => sessionStorage.setItem("arcops_onboarding_active", "true")}
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shrink-0 shadow-lg shadow-purple-600/30"
              >
                <LogIn className="size-4" />
                Sign In Free
                <ArrowRight className="size-4" />
              </a>
            )}
          </div>

          {/* STEP 2: API KEY CARD (WARM GOLD / AMBER) */}
          <div className="p-5 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-950/25 via-[#13131a] to-[#13131a] hover:border-amber-500/60 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <span className="size-11 rounded-xl bg-amber-500/20 border border-amber-500/50 text-amber-300 flex items-center justify-center text-base font-black shrink-0 shadow-md">
                02
              </span>
              <div className="space-y-1">
                <h3 className="text-base md:text-lg font-bold text-white tracking-tight">
                  Generate API Key
                </h3>
                <p className="text-xs md:text-sm text-neutral-300 font-normal leading-relaxed">
                  Go to <span className="text-amber-200 font-semibold">Dashboard → Settings → API Keys</span> & create your secret key (<code className="text-amber-300 bg-amber-950/60 border border-amber-500/40 px-1.5 py-0.5 rounded text-xs font-mono">arc_live_...</code>).
                </p>
              </div>
            </div>

            <a
              href={isLoggedIn ? "/dashboard" : "/login"}
              onClick={() => sessionStorage.setItem("arcops_onboarding_active", "true")}
              className={`w-full sm:w-auto px-5 py-3 rounded-xl border font-bold text-sm transition-all flex items-center justify-center gap-2 shrink-0 shadow-md ${
                isLoggedIn
                  ? "border-amber-500/50 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200"
                  : "border-neutral-800 bg-neutral-900/60 text-neutral-500 pointer-events-none"
              }`}
            >
              <LayoutDashboard className="size-4" />
              Open Dashboard
            </a>
          </div>

          {/* STEP 3: AGENT.MD DOWNLOAD CARD (EMERALD / CYAN) */}
          <div className="p-5 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/25 via-[#13131a] to-[#13131a] hover:border-emerald-500/60 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <span className="size-11 rounded-xl bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 flex items-center justify-center text-base font-black shrink-0 shadow-md">
                03
              </span>
              <div className="space-y-1">
                <h3 className="text-base md:text-lg font-bold text-white tracking-tight">
                  Download <span className="text-emerald-300 font-mono">AGENT.md</span>
                </h3>
                <p className="text-xs md:text-sm text-neutral-300 font-normal leading-relaxed">
                  Exhaustive API & SDK specification for Cursor, Windsurf, Claude & Antigravity agents.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-lg shadow-emerald-600/30 disabled:opacity-50"
            >
              {downloading ? (
                "Downloading..."
              ) : downloadDone ? (
                <>
                  <CheckCircle2 className="size-4 text-emerald-300" />
                  Downloaded
                </>
              ) : (
                <>
                  <Download className="size-4" />
                  Download
                </>
              )}
            </button>
          </div>
        </div>

        {/* Modal Footer Banner — Large, Clear & Prominent Message */}
        <div className="px-8 py-5 border-t border-neutral-800/80 bg-gradient-to-r from-[#111116] via-[#161422] to-[#111116] text-center relative z-10 flex items-center justify-center gap-3">
          <Sparkles className="size-5 text-purple-400 shrink-0" />
          <p className="text-sm md:text-base font-bold text-purple-200 tracking-tight leading-snug">
            This will always wait for you, come back when done with a particular step
          </p>
        </div>
      </div>
    </div>
  );
}
