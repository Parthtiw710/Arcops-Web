# 🎨 ArcOps 1.0 — Modular Web Dashboard & Developer Portal

The official decoupled, modular Frontend User Interface for **ArcOps 1.0 Infrastructure Platform**.

---

### 🌐 Modular Architecture & Backend Integration

This Web Application is built with **Vite, React 19, TypeScript, TailwindCSS, and Shadcn UI**. It communicates seamlessly with ArcOps Core Microservices:

- **ArcAuth**: Unified OAuth, JWT, OTP, and API Key Management
- **DBMux**: Multi-tenant Database Proxy & Real-time Connection Pooling
- **BuckStream**: S3-compatible Object Storage & Asset Pipeline
- **Frontedge**: Edge Deployment Engine (GitHub Repo → Cloudflare Pages)

Default Managed Gateway Endpoint: `https://api.arcopscloud.in`

---

### ⚡ Quick Start

```bash
# Install dependencies
bun install   # or npm install

# Start development server
bun dev       # or npm run dev
```

Environment configuration (`.env`):
```env
VITE_GATEWAY_URL=https://api.arcopscloud.in
```

---

### 📄 Licensing & Commercial Terms

This software is released under the **ArcOps Business Source & Enterprise Customization License (BSL-ArcOps 1.0)**.

- **Permitted**: ArcOps users and enterprise clients may freely customize, theme, and adapt this UI for internal use or when connected to `https://api.arcopscloud.in`.
- **Restricted**: Reselling, sub-licensing, or hosting this UI as a competing standalone commercial SaaS product without written permission is strictly prohibited.
- **Open Source Version**: If you require the open-source Apache 2.0 Licensed full-stack edition of ArcOps, please visit the main repository at [https://github.com/Parthtiw710/Arcops_1.0](https://github.com/Parthtiw710/Arcops_1.0).

For enterprise white-label licensing or inquiries, see [LICENSE](./LICENSE) or contact `support@arcopscloud.in`.
