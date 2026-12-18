# WB Dimsum — Web & Read-Only Go Fiber API

Aplikasi web **WB Dimsum** terdiri dari frontend statis (`frontend/`) dan REST API read-only (`GET` only) berbasis **Go + Fiber v2** (`backend/` & `api/`), siap deploy langsung ke **Vercel**.

## Struktur Proyek

```text
├── api/
│   ├── index.go          # Entrypoint Go Serverless Function untuk Vercel
│   └── index_test.go     # Unit test handler Vercel
├── backend/
│   └── cmd/api/main.go   # Entrypoint server Go standalone
├── pkg/
│   ├── dimsum/           # Model, embedded dimsum.json, repository, handler
│   └── server/           # Konfigurasi Fiber, middleware CORS, & routing
├── frontend/             # Website statis (HTML, CSS, JS, assets)
├── go.mod                # Module Go di root (dibutuhkan runtime Go Vercel)
├── go.sum
└── vercel.json           # Routing /api/* ke Go serverless & outputDirectory frontend
```

> **Catatan:** kode Go bersama sengaja berada di `pkg/`, bukan `internal/`. Vercel membangun `api/index.go` sebagai paket `handler/api` (di luar path modul `wb-dimsum-api`), sehingga Go menolak impor dari `internal/` dengan error `use of internal package ... not allowed`.

## Deploy ke Vercel (Production)

1. Push repository ini ke GitHub/GitLab/Bitbucket:
   ```powershell
   git init
   git add .
   git commit -m "Prepare WB Dimsum for Vercel production"
   git branch -M main
   git remote add origin <URL_REPO_ANDA>
   git push -u origin main
   ```
2. Buka [Vercel](https://vercel.com), klik **Add New Project**, lalu import repository tersebut.
3. Biarkan **Framework Preset** pada `Other` (konfigurasi otomatis dibaca dari `vercel.json`):
   - Frontend statis disajikan dari `frontend/` pada `/`
   - Endpoint API berjalan di same-origin `/api/v1/dimsum`, `/api/v1/dimsum/categories`, `/api/v1/dimsum/:id`, dan `/api/health`
4. Klik **Deploy**.
   - *(Opsional)* Tambahkan Environment Variable `CORS_ALLOW_ORIGINS` di Project Settings Vercel jika ingin membatasi CORS hanya ke domain produksi Anda.

## Menjalankan Lokal

- **Dengan Vercel CLI** (simulasi persis seperti production):
  ```powershell
  vercel dev
  ```
- **Menjalankan Backend Standalone** (`http://localhost:8080`):
  ```powershell
  go run ./backend/cmd/api
  ```
- **Menjalankan Pengujian Go**:
  ```powershell
  go test -v ./...
  ```
