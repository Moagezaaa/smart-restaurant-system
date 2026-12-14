# Smart Restaurant System (Backend)

Node.js/Express backend for a restaurant ordering system. It provides APIs for admin auth, menu management, orders, and table QR-code access.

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
- Initializes database tables (`qr_codes`, `dishes`, `orders`)
- Generates QR codes for 10 tables only if no QR records exist yet
- Stores QR metadata in the `qr_codes` table

Important:
- `dishes` and `orders` tables are recreated on startup (existing data in those tables is reset).
- QR codes are generated once (first startup) and reused on later startups.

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
- `POST /createOrder` - create an order for a table
- `DELETE /deleteOrder` - delete an order by table number
- `GET /gettableOrders` - admin only (accepts `table_number` as query param or body)

### Tables / QR (`/table`)
- `GET /redirect/:hash` - resolves QR hash and redirects to `CLIENT_URL/?hash=...`
- `GET /get/:hash` - returns the table number for a QR hash

### Static Files
- `GET /pictures/<filename>` - serves uploaded dish images

## Notes / Known Limitations

- No automated tests are configured yet.
- Some request validation is basic and handled manually in controllers/utils.
- `dishes` and `orders` are reset on server startup (destructive init).
- `backend/node_modules` may exist locally, but Docker/normal installs should use dependencies from `package.json`/lockfile.
