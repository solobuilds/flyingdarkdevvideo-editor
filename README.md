<div align="center">
  <img src="apps/web/public/logo.png" alt="FlyingDarkDev Logo" width="120" />
  <h1>FlyingDarkDev</h1>
  <p align="center">
    🎬 <b>The most powerful free, open-source video editor that respects your privacy.</b>
  </p>

  <p align="center">
    <img src="https://img.shields.io/github/license/solobuilds/flyingdarkdevvideo-editor?style=for-the-badge&color=purple" alt="License" />
    <img src="https://img.shields.io/github/stars/solobuilds/flyingdarkdevvideo-editor?style=for-the-badge&color=pink" alt="Stars" />
    <img src="https://img.shields.io/github/issues/solobuilds/flyingdarkdevvideo-editor?style=for-the-badge&color=orange" alt="Issues" />
  </p>

  <p align="center">
    <a href="https://flyingdarkdev.vercel.app">
      <img src="https://img.shields.io/badge/Live_Demo-purple?style=for-the-badge&logo=vercel" alt="Live Demo" />
    </a>
    <a href="#-getting-started">
      <img src="https://img.shields.io/badge/Getting_Started-pink?style=for-the-badge&logo=bookstack" alt="Getting Started" />
    </a>
    <a href=".github/CONTRIBUTING.md">
      <img src="https://img.shields.io/badge/Contributing-orange?style=for-the-badge&logo=githubsponsors" alt="Contributing" />
    </a>
    <a href="#-why-not-capcut">
      <img src="https://img.shields.io/badge/Philosophy-emerald?style=for-the-badge&logo=micro-dot-blog" alt="Philosophy" />
    </a>
  </p>
</div>

---

## ✨ Overview

FlyingDarkDev is a modern, professional-grade video editor built for the web and beyond. We believe creative tools should be powerful, intuitive, and most importantly, **private**. Your videos stay on your device—always.

### 🚀 Key Features

- 🎞️ **Multi-track Timeline**: Professional-grade timeline with support for multiple video and audio tracks.
- ⚡ **Real-time Preview**: Instant feedback as you edit, powered by modern browser technologies.
- 🔒 **Privacy-First**: All processing happens locally. No servers, no uploads, no data harvesting.
- 💎 **Truly Free**: No watermarks, no "Pro" paywalls, no hidden fees. Just create.
- 🎨 **Beautiful UI**: A clean, intuitive interface designed for modern creators.
- 🛠️ **Open Source**: Transparent, community-driven development.

---

## 🏗️ Monorepo Architecture

FlyingDarkDev is built as a highly modular monorepo using **Turborepo** and **Bun**.

| Package | Description | Technology |
| :--- | :--- | :--- |
| `apps/web` | Primary web application | Next.js, Tailwind, Zustand |
| `apps/desktop` | Cross-platform desktop app | Tauri, Rust |
| `apps/bg-remover` | AI background removal service | Python, U2Net, SAM |
| `apps/transcription` | Audio-to-text service | Python, Whisper |
| `packages/database` | Shared database schema | Drizzle ORM, PostgreSQL |
| `packages/auth` | Authentication logic | Better Auth |

---

## 📂 Project Structure

```text
.
├── 📂 apps
│   ├── 📂 web               # Main Next.js application
│   │   ├── 📂 src
│   │   │   ├── 📂 app       # App router (Pages & API)
│   │   │   ├── 📂 components# React components (Editor, UI, Landing)
│   │   │   ├── 📂 stores    # Zustand state management
│   │   │   ├── 📂 hooks     # Custom React hooks
│   │   │   └── 📂 lib       # Core logic (Timeline, FFmpeg, Storage)
│   │   └── 📄 package.json
│   ├── 📂 desktop           # Tauri-based desktop app
│   ├── 📂 bg-remover       # Python AI background removal
│   └── 📂 transcription     # Python audio transcription service
├── 📂 packages
│   ├── 📂 database          # Drizzle schema & migrations
│   └── 📂 auth              # Shared authentication logic
├── 📄 docker-compose.yaml   # Local DB & Redis setup
├── 📄 package.json          # Root workspace configuration
└── 📄 turbo.json            # Turborepo pipeline config
```

---

## 🖕 Why Not CapCut?

We're tired of "free" tools that turn into payment processors. CapCut breaks your workflow with:
- 💸 **Paywalls** every time you breathe
- 🕵️ **Terms of Service** that steal your content
- 🤡 **"Get Pro"** dialogs more annoying than malware
- 🚫 **Watermarks** on your hard-earned work

**FlyingDarkDev is the antidote.** [Read our full manifest here](https://flyingdarkdev.vercel.app/why-not-capcut).

---

## 🛠️ Tech Stack

- **Framework**: [Next.js 15](https://nextjs.org/) (App Router)
- **Runtime**: [Bun](https://bun.sh/)
- **State**: [Zustand](https://github.com/pmndrs/zustand)
- **Database**: [Drizzle ORM](https://orm.drizzle.team/)
- **Processing**: [FFmpeg.wasm](https://ffmpegwasm.netlify.app/)
- **Styling**: Tailwind CSS & Framer Motion
- **Storage**: IndexedDB & OPFS (Origin Private File System)

---

## 🚦 Getting Started

### Prerequisites

- [Bun](https://bun.sh/) (Recommended) or Node.js v18+
- [Docker](https://www.docker.com/) (For local DB/Redis)

### Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/solobuilds/flyingdarkdevvideo-editor.git
   cd flyingdarkdevvideo-editor
   ```

2. **Start services (Docker):**
   ```bash
   docker-compose up -d
   ```

3. **Install dependencies:**
   ```bash
   bun install
   ```

4. **Setup Environment:**
   Navigate to `apps/web` and copy `.env.example` to `.env.local`:
   ```bash
   cd apps/web
   cp .env.example .env.local
   ```

5. **Run Migrations & Dev:**
   ```bash
   bun run db:migrate
   bun run dev
   ```

---

## 🤝 Contributing

We welcome contributors! Check out our [Contributing Guide](.github/CONTRIBUTING.md).

- **🎯 Focus areas**: Timeline UI, project management, performance, bug fixes.
- **⚠️ Note**: We are currently refactoring the preview panel to use binary rendering. Avoid making deep changes to fonts/stickers in the preview panel for now.

---

## 💬 Community

- 🐦 [Follow on Twitter](https://twitter.com/DarkDev)
- 👾 [Join Discord](https://discord.gg/flyingdarkdev)
- ⭐ [Star on GitHub](https://github.com/solobuilds/flyingdarkdevvideo-editor)

## 📄 License

This project is licensed under the [MIT License](LICENSE).

---

<div align="center">
  <p>Made with ❤️ by FlyingDarkDev Community</p>
  <img src="https://api.star-history.com/svg?repos=solobuilds/flyingdarkdevvideo-editor&type=Date" alt="Star History Chart" width="100%" />
</div>
