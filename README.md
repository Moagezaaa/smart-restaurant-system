# Smart Restaurant System (Backend)

Node.js/Express backend for a restaurant ordering system. The core idea is simple: a customer scans a QR code on a table, places an order from that table, and receives confirmation with an estimated finish time.

## Core Flow

1. **Scan QR code**: each table has a QR code that points to `/table/redirect/:hash`.
2. **Resolve table**: the backend validates the hash and redirects to the client (`CLIENT_URL/?hash=...`). The client can also resolve the table via `GET /table/get/:hash`.
3. **Browse menu**: the client fetches available dishes from `GET /api/dishes/getAvailableDishes`.
4. **Place order**: the client sends `POST /api/orders/createOrder` with the table `hash` (or `table_number`) and ordered `items`.
5. **Get ETA**: the backend calculates preparation time (including queue from active orders) and returns `total_time`, `remaining_minutes`, and `ended_at`.
6. **Track status**: the customer checks progress with `GET /api/orders/status?hash=...` until the order is ready.

Admins can log in, manage dishes, and view active orders.

## What This Service Does

- Authenticates an admin using credentials from environment variables
- Stores admin session tokens in Redis
- Manages menu dishes (CRUD/availability/price/description/image updates)
- Creates and tracks table orders in MySQL
- Generates table QR codes once (on first startup) and maps QR hashes to table numbers
- Serves uploaded dish images from `backend/pictures`

## Tech Stack

- Node.js + Express
- MySQL (`mysql2`)
- Redis (`redis`)
- JWT (`jsonwebtoken`)
- Multer (image uploads)
- QR code generation (`qrcode`)
- Docker / Docker Compose

## Project Structure

```text
.
├── backend/
│   ├── app.js                 # App entrypoint
│   ├── config/                # DB/Redis/init setup
│   ├── controllers/           # Request handlers
│   ├── middlewares/           # Auth, upload, async wrapper
│   ├── model/                 # Table creation scripts
│   ├── routes/                # API routes
│   ├── services/              # QR generation service
│   ├── utils/                 # Validation/helpers
│   ├── pictures/              # Uploaded dish images
│   └── qrs/                   # Generated QR images
├── docker-compose.yml
├── .env.example
└── README.md
```

## Requirements

- Node.js 18+ (Node 20 recommended)
- npm
- MySQL
- Redis

## Environment Variables

Create `backend/.env` for local runs (or use root `.env` with Docker Compose).

```env
DB_HOST=localhost
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=your_db_name

REDIS_URL=redis://127.0.0.1:6379

ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change_me
JWT_SECRET=replace_with_a_long_random_secret

PORT=3000
CLIENT_URL=http://localhost:5173
```

## Run Locally

1. Install dependencies:

```bash
cd backend
npm install
```

2. Configure `backend/.env` (see above). You can start from `backend/.env.example`.

3. Start the server:

```bash
npm start
```

The API starts on `http://localhost:3000` (or your configured `PORT`).

## Run with Docker

1. (Optional) create a root env file:

```bash
cp .env.example .env
```

2. Build and start:

```bash
docker compose up --build
```

Services started by Compose:
- `db` (MySQL 8)
- `redis` (Redis 7)
- `backend` (Express API, port `3000`)

API URL: `http://localhost:3000`

### Docker Notes

- MySQL is not exposed to the host by default to avoid local port conflicts. To expose it, uncomment `db.ports` in `docker-compose.yml` (example: `3307:3306`).
- `backend/pictures` and `backend/qrs` are mounted as volumes for persistence.
- The backend connects to services inside Compose using `DB_HOST=db` and `REDIS_URL=redis://redis:6379`.
- `CLIENT_URL` controls where `/table/redirect/:hash` sends the user (default: `http://localhost:5173`).

## Startup Behavior

On startup, the backend:
- Creates database tables if they do not exist (`qr_codes`, `dishes`, `orders`)
- Generates QR codes for 10 tables only if no QR records exist yet
- Stores QR metadata in the `qr_codes` table

## API Overview

Base URL: `http://localhost:3000`

### Health
- `GET /` - service status message

### Admin (`/api/admin`)
- `POST /login` - returns JWT token
- `POST /logout` - invalidates current token (requires `Authorization: Bearer <token>`)

### Dishes (`/api/dishes`)
- `GET /getAvailableDishes` - public
- `GET /getAllDishes` - admin only
- `GET /getNotAvailableDishes` - admin only
- `POST /addDish` - admin only (multipart form, image field: `image`)
- `DELETE /deleteDish` - admin only
- `PUT /Available` - admin only
- `PUT /NotAvailable` - admin only
- `PUT /updateImage` - admin only (multipart form, image field: `image`)
- `PUT /updatePrice` - admin only
- `PUT /updateDescription` - admin only
- `PUT /updateName` - admin only

### Orders (`/api/orders`)
- `POST /createOrder` - create an order for a table (accepts `table_number` or `hash`, plus `items`)
- `GET /status?hash=...` - get active order status/remaining time for a table (public, supports `hash` or `table_number`)
- `GET /status/:table_number` - get active order status/remaining time by table number (public)
- `DELETE /deleteOrder` - delete an order by table number
- `GET /gettableOrders` - admin only (accepts `table_number` as query param or body)
- `GET /active` - admin only, list all active orders with remaining time

### Tables / QR (`/table`)
- `GET /redirect/:hash` - resolves QR hash and redirects to `CLIENT_URL/?hash=...`
- `GET /get/:hash` - returns the table number for a QR hash

### Static Files
- `GET /pictures/<filename>` - serves uploaded dish images
