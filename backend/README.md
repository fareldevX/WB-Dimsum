# WB Dimsum API (Go + Fiber v2)

REST API **read-only (`GET` only)** untuk mengambil data menu dimsum WB Dimsum. Module Go berada di root repository (`../go.mod`) agar kompatibel dengan runtime serverless Vercel (`api/index.go`) maupun dijalankan standalone.

## Menjalankan Server Standalone

Dari root repository:

```powershell
go run ./backend/cmd/api
```

Atau dari folder `backend/`:

```powershell
cd backend
go run ./cmd/api
```

Server berjalan di `http://localhost:8080` secara default.

## Konfigurasi Environment

Lihat `.env.example`:

- `APP_ENV` (default: `production`)
- `PORT` (default: `8080`)
- `CORS_ALLOW_ORIGINS` (default: `*`)
- `DIMSUM_DATA_PATH` (opsional; kosongkan untuk memakai `../internal/dimsum/dimsum.json` yang sudah di-embed)

## Daftar Endpoint

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| `GET` | `/health` / `/api/health` | Cek status server |
| `GET` | `/api/v1/dimsum` | Ambil seluruh daftar dimsum (mendukung `?category=` dan `?q=`) |
| `GET` | `/api/v1/dimsum/categories` | Ambil daftar kategori dan jumlah menu |
| `GET` | `/api/v1/dimsum/:id` | Ambil detail satu menu dimsum berdasarkan ID |

## Pengujian

Dari root repository:

```powershell
go test -v ./...
```
