# ETLE Command Center — Frontend (`React 19 + TypeScript + Tailwind CSS v4`)

Antarmuka web modern untuk **Sistem Cerdas Pemantauan Lalu Lintas & Keselamatan Pengendara [I2]**, terhubung ke backend FastAPI (`../api.py`) melalui proxy Vite (`/api` & `/media`).

## Teknologi Utama

- **React 19 + TypeScript** (`verbatimModuleSyntax` & `erasableSyntaxOnly` aktif di `tsconfig.app.json`)
- **Vite 8** dengan lazy-loaded route/tab chunks & Rolldown vendor splitting (`vendor-recharts`, `vendor-motion`)
- **Tailwind CSS v4** (`@tailwindcss/vite`, `@custom-variant dark`, `@theme` tokens)
- **Motion (`motion/react`)** dengan `<MotionConfig reducedMotion="user">` dan shared tokens di `src/lib/motion.ts`
- **Zustand** (`subscribeWithSelector`) + **Zod** runtime API & form validation (`react-hook-form` + `@hookform/resolvers/zod`)
- **Recharts** untuk grafik statistik arus lalu lintas & pelanggaran

## Struktur Direktori

```text
src/
├── components/
│   ├── ailab/        # Tab 5: BatchAnalysisPanel, ProviderComparePanel, AiLabTab
│   ├── common/       # ErrorBoundary, MetricCard, StatusBadge, TabLoadingFallback
│   ├── documents/    # Tab 3: DocumentUploadForm, DocumentResultCard, DocumentsTab
│   ├── layout/       # Header (5-tab navigation + theme toggle), Sidebar (AI & CV controls)
│   ├── monitoring/   # Tab 1: SourceSelector, StaticInspectionView, VideoStreamView
│   ├── statistics/   # Tab 4: TrafficCharts (Recharts), CollectionGallery (Moderasi & Filter)
│   └── violations/   # Tab 2: ViolationsTable, ForensicDetailPanel
├── hooks/            # useTheme, useDebounce, useWebcam, useLiveAlerts (SSE)
├── lib/              # apiClient (Zod safeParse), cn, motion tokens
├── schemas/          # Zod schemas + z.infer types
└── store/            # Zustand stores (config, monitoring, violations, document, collection, aiLab)
```

## Perintah Pengembangan

Pastikan backend FastAPI berjalan di `http://127.0.0.1:8000`, lalu jalankan dari folder `frontend/`:

```powershell
pnpm install       # Instal dependensi
pnpm dev           # Jalankan Vite dev server (http://localhost:5173)
pnpm run lint      # ESLint check
pnpm run test:run  # Jalankan unit test Vitest
pnpm run build     # Type-check (tsc -b) + production build (dist/)
```
