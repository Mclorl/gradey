# Gradey

**Make every grade feel like progress.**

Gradey is a gamified academic progress web application built with **ASP.NET Core MVC (.NET 10)**, **React 19 Islands (Vite 6)**, **Bootstrap 5**, and **MySQL (Entity Framework Core + Pomelo)**.

This repository includes the full animated flow from the **Landing Page** through **Authentication (Sign In / Sign Up)**, **RPG Class Selection**, **Loading Screen 1 & 2**, and the **Dashboard Preview**, backed by MySQL persistence.

> Looking for a detailed breakdown of every file, folder, API endpoint, and architectural decision? See [DOCUMENTATION.md](./DOCUMENTATION.md).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Backend Framework | ASP.NET Core MVC (`.NET 10`) |
| Frontend UI | React 19 mounted inside Razor `.cshtml` Views (Vite 6) |
| Styling & Animations | Bootstrap 5.3 with a custom Gradey theme + CSS keyframe animations |
| Database | MySQL 8.4 (or MariaDB 10/11) via EF Core 9 + `Pomelo.EntityFrameworkCore.MySql` |
| Auth | ASP.NET Core Cookie Authentication + PBKDF2 password hashing (`PasswordHasher<User>`) |

---

## Prerequisites

Install the following before running the project:

1. **.NET 10 SDK** — verify with `dotnet --version`
2. **Node.js (v20+) & npm** — verify with `node -v` and `npm -v`
3. **Database** (choose one):
   - **Docker + Docker Compose** *(recommended — zero manual SQL setup)*, **or**
   - **Local MySQL 8 / MariaDB / XAMPP**

---

## Step-by-Step Setup & Run Guide

### Step 1: Clone or open the project folder

```bash
cd /path/to/gradey
```

### Step 2: Start MySQL

#### Option A — Using Docker (Recommended)

This uses [`docker-compose.yml`](./docker-compose.yml) to spin up MySQL 8.4 on `localhost:3306`, create `gradey_db`, and run [`Database/schema.sql`](./Database/schema.sql) automatically.

```bash
# Make sure the Docker daemon is running (Linux)
sudo systemctl start docker

# Start the MySQL container in the background
docker compose up -d

# Wait a few seconds and confirm MySQL is ready
docker exec gradey-mysql mysqladmin ping -h localhost -uroot -pgradey_password
```

You should see `mysqld is alive`.

#### Option B — Using Local MySQL / MariaDB / XAMPP (No Docker)

1. Start your local MySQL or MariaDB service (e.g., `sudo systemctl start mariadb` on Linux, or start MySQL in XAMPP).
2. Import [`Database/schema.sql`](./Database/schema.sql) (via MySQL Workbench, phpMyAdmin, or CLI):
   ```bash
   mysql -u root -p < Database/schema.sql
   ```
3. Update `ConnectionStrings:DefaultConnection` in [`appsettings.json`](./appsettings.json) with your local username and password:
   ```json
   "ConnectionStrings": {
     "DefaultConnection": "Server=localhost;Port=3306;Database=gradey_db;User=YOUR_USER;Password=YOUR_PASSWORD;TreatTinyAsBoolean=true;"
   }
   ```

### Step 3: Install & build the React + Bootstrap frontend

```bash
npm --prefix ClientApp install
npm --prefix ClientApp run build
```

This compiles the React components, Bootstrap, and the Gradey styles into `wwwroot/dist/` and generates `wwwroot/dist/.vite/manifest.json` so Razor views automatically load the latest hashed assets.

### Step 4: Restore .NET packages and run ASP.NET Core MVC

```bash
dotnet restore
dotnet run
```

When startup succeeds, you should see:

```text
info: Program[0]
      Connected to MySQL (localhost:3306/gradey_db) and verified Gradey schema.
info: Microsoft.Hosting.Lifetime[14]
      Now listening on: http://localhost:5080
```

### Step 5: Open Gradey in your browser

Visit **`http://localhost:5080`**.

---

## Stopping the App & Database

1. **Stop the ASP.NET Core MVC server**
   - In the terminal running `dotnet run`, press **`Ctrl + C`**.
   - *(If you also started the Vite HMR dev server with `npm --prefix ClientApp run dev`, press `Ctrl + C` in that terminal too.)*

2. **Stop MySQL**
   - **If using Docker (Option A):**
     ```bash
     # Stop the MySQL container while keeping your saved database data
     docker compose stop
     ```
     *(Optional — if you also want to stop the Docker daemon on Linux: `sudo systemctl stop docker docker.socket`.)*
     *(Optional — if you want to remove the container AND wipe all database data for a fresh reset: `docker compose down -v`.)*
   - **If using local MariaDB (Option B):**
     ```bash
     sudo systemctl stop mariadb
     ```

---

## Implemented Screens & Routes

| Step | URL | Description |
| --- | --- | --- |
| 1. Landing Page | `/` | Cream navbar with patrolling pixel characters, floating `89.2` Overall Grade card, `720 XP` pill, 3D milestone tiles, and CTA |
| 2. Sign In | `/Auth/Login` | Split layout with bouncing pixel `G` mascot and MySQL login |
| 3. Sign Up | `/Auth/Register` | Create a new account saved to MySQL `users` table (PBKDF2 hashed password) |
| 4. Class Selection | `/ClassSelection` | Enter nickname + choose from 6 RPG classes (`Fighter`, `Mage`, `Necromancer`, `Archer`, `Rogue`, `Paladin`), saved to MySQL |
| 5. Loading (Auto) | `/Loading` | Alternates non-repeating between Loading Screen 1 and Loading Screen 2 before redirecting to `/Dashboard` |
| 6. Loading Screen 1 | `/Loading/Var1` | Bouncing pixel `G` block mascot + animated progress bar |
| 7. Loading Screen 2 | `/Loading/Var2` | Jumping pixel character mascot + animated progress bar |
| 8. Dashboard Preview | `/Dashboard` | Displays saved user profile, RPG class, grade card, MySQL connection indicator, and quick links to all screens |

---

## Development Workflows

### Editing React or CSS

**Simple workflow (single terminal):**
```bash
npm --prefix ClientApp run build
dotnet run
```

**Live Hot Module Reload (HMR) workflow (two terminals):**
1. Set `"UseDevServer": true` under `"Vite"` in [`appsettings.json`](./appsettings.json).
2. Terminal 1 — start Vite dev server:
   ```bash
   npm --prefix ClientApp run dev
   ```
3. Terminal 2 — start ASP.NET Core MVC:
   ```bash
   dotnet run
   ```
*(Remember to set `"UseDevServer": false` and run `npm --prefix ClientApp run build` when sharing or presenting the project so only `dotnet run` is required.)*

---

## Useful Docker & MySQL Commands

```bash
# View registered users in MySQL
docker exec gradey-mysql mysql -uroot -pgradey_password gradey_db -e "SELECT id, email, nickname, character_class_id, level, xp FROM users;"

# View seeded RPG classes
docker exec gradey-mysql mysql -uroot -pgradey_password gradey_db -e "SELECT id, slug, name FROM character_classes;"

# Stop MySQL container (keeps data)
docker compose stop

# Stop and wipe database volume completely (fresh reset)
docker compose down -v
```

---

## Troubleshooting

- **"MySQL server is not running on localhost:3306. Running in Preview Mode"**
  - Start MySQL with `docker compose up -d` (or `sudo systemctl start mariadb`), then restart `dotnet run`. Even in Preview Mode, you can still view all screens visually.
- **"Frontend bundle not built yet"**
  - Run `npm --prefix ClientApp run build` to generate `wwwroot/dist/`.
- **Port `3306` already in use when running `docker compose up -d`**
  - A local MySQL/MariaDB instance is already using port `3306`. Either stop it (`sudo systemctl stop mariadb`), use Option B above, or map another port in `docker-compose.yml` (e.g., `"3307:3306"`) and update `Port=3307` in `appsettings.json`.
- **Port `5080` already in use**
  - Run on another port: `dotnet run --urls http://localhost:5090`.
