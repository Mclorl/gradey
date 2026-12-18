# Gradey — Project Documentation

This document explains the architecture, every folder and file in the repository, the MySQL database schema, the HTTP/JSON API contract, and how to add new pages.

For quick setup commands, see [README.md](./README.md).

---

## 1. Architecture Overview (React Islands in ASP.NET Core MVC)

Gradey uses **Option 1 ("React Islands inside Razor `.cshtml` Views")**:

```text
Browser Request (e.g. GET /ClassSelection)
        │
        ▼
ASP.NET Core MVC Controller (ClassSelectionController.cs)
  ├─ Queries MySQL via Entity Framework Core (GradeyDbContext)
  ├─ Reads Auth Cookie / Session state
  └─ Serializes initial props into ReactPageViewModel
        │
        ▼
Razor View (Views/ClassSelection/Index.cshtml)
  ├─ Uses Views/Shared/_Layout.cshtml
  │    └─ ViteAssetService reads wwwroot/dist/.vite/manifest.json
  │       and injects hashed CSS + JS bundles
  └─ Renders Views/Shared/_ReactIsland.cshtml
       ├─ <div id="react-root" data-page="class-selection"></div>
       └─ <script id="gradey-props" type="application/json">{...}</script>
        │
        ▼
React Entry Point (ClientApp/src/main.jsx)
  ├─ Reads data-page and parses #gradey-props JSON
  └─ Mounts the matching React component (<ClassSelectionPage />)
        │
        ▼
User Interactions (Login, Sign Up, Save Class)
  └─ fetch() calls JSON API endpoints on MVC Controllers → persists to MySQL
```

### Why this architecture?
- **True ASP.NET Core MVC**: Controllers own routing, authentication cookies, sessions, database queries, and Razor views.
- **Modern React + Bootstrap UI**: Complex layouts, state, and animations live in clean React components built on the Bootstrap 5 grid and components.
- **Single-command run**: Once Vite builds into `wwwroot/dist/`, `dotnet run` serves both the backend and frontend on one port (`http://localhost:5080`).

---

## 2. Folder & File Reference

### Root Project Files

| File | Purpose |
| --- | --- |
| `Gradey.csproj` | .NET 10 Web SDK project file. References `Microsoft.EntityFrameworkCore` (9.0.0), `Pomelo.EntityFrameworkCore.MySql` (9.0.0), and `MySqlConnector` (2.6.1). Excludes `ClientApp/` from C# compilation/publishing. |
| `Program.cs` | Application entry point and middleware pipeline. Registers MVC controllers, `GradeyDbContext` (MySQL), `ViteAssetService`, `PasswordHasher<User>`, Cookie Authentication (`Gradey.Auth`), and Session (`Gradey.Session`). On startup, checks if MySQL is listening on `localhost:3306` and runs `EnsureCreatedAsync()` automatically (or falls back cleanly to Preview Mode with a single warning line). |
| `appsettings.json` | Default runtime configuration: MySQL `ConnectionStrings:DefaultConnection` and `Vite` settings (`UseDevServer`, `DevServerUrl`). |
| `appsettings.Development.json` | Development-only logging overrides (enables EF Core SQL command logging). |
| `Properties/launchSettings.json` | Defines `dotnet run` profiles (`http://localhost:5080` and `https://localhost:7080`). |
| `docker-compose.yml` | Spins up a `mysql:8.4` container (`gradey-mysql`) on port `3306`, mounts persistent volume `gradey_mysql_data`, and auto-runs `Database/schema.sql` on first boot. |
| `.gitignore` | Ignores build outputs and caches (`bin/`, `obj/`, `ClientApp/node_modules/`, `wwwroot/dist/`). |
| `README.md` | Step-by-step installation, MySQL setup, run commands, and troubleshooting guide. |
| `DOCUMENTATION.md` | This file — full architecture, folder/file guide, DB schema, and API reference. |

---

### `Database/` & `Data/` — MySQL & Entity Framework Core

| File | Purpose |
| --- | --- |
| `Database/schema.sql` | Standalone MySQL DDL & seed script. Creates `gradey_db`, tables `character_classes` and `users`, foreign key `fk_users_character_class`, and seeds the 6 RPG classes (`Fighter`, `Mage`, `Necromancer`, `Archer`, `Rogue`, `Paladin`). Used automatically by Docker or manually in MySQL Workbench / phpMyAdmin. |
| `Data/GradeyDbContext.cs` | EF Core `DbContext` mapping `Users` and `CharacterClasses` to MySQL tables. Defines unique indexes on `users.email` and `character_classes.slug`, configures `ON DELETE SET NULL`, seeds `DefaultClasses` via `HasData`, and exposes `DefaultClasses` as a safe fallback if MySQL is offline. |

---

### `Models/` — Entities, DTOs, and ViewModels

| File | Purpose |
| --- | --- |
| `Models/User.cs` | EF Core entity mapped to `users` (`id`, `email`, `password_hash`, `nickname`, `character_class_id`, `xp`, `level`, `overall_grade`, `created_at`, `updated_at`, plus navigation property `CharacterClass`). |
| `Models/CharacterClass.cs` | EF Core entity mapped to `character_classes` (`id`, `slug`, `name`, `tagline`, `icon_path`, `accent_color`, `display_order`). |
| `Models/Dtos/AuthDtos.cs` | Validated request payloads (`RegisterRequest`, `LoginRequest`, `ClassSelectionRequest`) with DataAnnotations (`[Required]`, `[EmailAddress]`, `[MinLength]`, `[MaxLength]`). |
| `Models/ViewModels/ReactPageViewModel.cs` | Strongly typed Razor ViewModel carrying `Title`, `PageName` (which React island to mount), and `PropsJson` (server-serialized camelCase JSON passed to React). |

---

### `Services/` — Helper Services

| File | Purpose |
| --- | --- |
| `Services/ViteAssetService.cs` | Bridges ASP.NET Core MVC and Vite. Reads `wwwroot/dist/.vite/manifest.json` (freshly reloaded in Development, cached in Production) so `_Layout.cshtml` always renders the correct hashed `.css` and `.js` bundle URLs, or switches to the Vite HMR dev server when `Vite:UseDevServer` is `true`. |

---

### `Controllers/` — MVC Routes & JSON API Endpoints

| File | Routes & Responsibilities |
| --- | --- |
| `Controllers/HomeController.cs` | `GET /` → returns `Views/Home/Index.cshtml` mounting the `landing` React island with current authentication state and navigation URLs. Also handles `/Home/Error`. |
| `Controllers/AuthController.cs` | **Views:** `GET /Auth/Login` (`initialMode: "login"`) and `GET /Auth/Register` (`initialMode: "register"`).<br>**APIs:**<br>• `POST /api/auth/register` — validates email/password, hashes password with `PasswordHasher<User>`, saves to MySQL `users`, signs auth cookie, redirects to `/ClassSelection`.<br>• `POST /api/auth/login` — verifies password hash against MySQL, signs auth cookie, redirects to `/ClassSelection` (if no class selected yet) or `/Loading?to=/Dashboard`.<br>• `POST /api/auth/logout` — signs out auth cookie and clears session.<br>• `GET /api/auth/me` — returns the authenticated user and joined `characterClass` from MySQL. |
| `Controllers/ClassSelectionController.cs` | **View:** `GET /ClassSelection` → loads all 6 RPG classes from MySQL (with fallback if offline) and pre-fills the user's current nickname/class.<br>**API:** `POST /api/class-selection` — validates nickname & class slug, saves `nickname` and `character_class_id` to MySQL `users` (and refreshes cookie/session), returns redirect to `/Loading?to=/Dashboard`. |
| `Controllers/LoadingController.cs` | `GET /Loading` (auto alternating variant), `GET /Loading/Var1` (forces Variant 1), `GET /Loading/Var2` (forces Variant 2). Accepts safe local `?to=` redirect target and optional `?durationMs=` query parameters. |
| `Controllers/DashboardController.cs` | `GET /Dashboard` → checks live MySQL connectivity, loads the signed-in user's saved nickname, RPG class, XP, level, and overall grade, and mounts the `dashboard` React island. |

---

### `Views/` — ASP.NET Core Razor `.cshtml` Views

| File | Purpose |
| --- | --- |
| `Views/_ViewImports.cshtml` | Shared Razor `@using` directives (`Gradey`, `Gradey.Models`, `Gradey.Models.ViewModels`, `Gradey.Services`) and ASP.NET Core TagHelpers. |
| `Views/_ViewStart.cshtml` | Sets `_Layout` as the default layout for all views. |
| `Views/Shared/_Layout.cshtml` | Master HTML document shell. Loads the Google `Inter` font, Gradey favicon, and injects Vite CSS/JS assets via `@inject ViteAssetService` (supports both production `wwwroot/dist/` bundles and live Vite HMR). |
| `Views/Shared/_ReactIsland.cshtml` | Reusable partial view that emits `<div id="react-root" data-page="...">` and an XSS-safe `<script id="gradey-props" type="application/json">` tag containing server props. |
| `Views/Home/Index.cshtml` | Razor view for `/` (`landing` island). |
| `Views/Auth/Index.cshtml` | Razor view for `/Auth/Login` and `/Auth/Register` (`auth` island). |
| `Views/ClassSelection/Index.cshtml` | Razor view for `/ClassSelection` (`class-selection` island). |
| `Views/Loading/Index.cshtml` | Razor view for `/Loading`, `/Loading/Var1`, and `/Loading/Var2` (`loading` island). |
| `Views/Dashboard/Index.cshtml` | Razor view for `/Dashboard` (`dashboard` island). |

---

### `ClientApp/` — React 19 + Vite 6 + Bootstrap 5 Frontend

#### Configuration & Entry
| File | Purpose |
| --- | --- |
| `ClientApp/package.json` | Frontend dependencies (`react`, `react-dom`, `bootstrap`) and dev tools (`vite`, `@vitejs/plugin-react`), plus `dev`, `build`, and `preview` scripts. |
| `ClientApp/package-lock.json` | Exact npm dependency lockfile for reproducible builds. |
| `ClientApp/vite.config.js` | Configures Vite with the React plugin, `base: '/dist/'`, `manifest: true`, and output directory `../wwwroot/dist`. |
| `ClientApp/src/main.jsx` | React island bootstrapper. Looks up `document.getElementById('react-root').dataset.page` in a page registry (`landing`, `auth`, `class-selection`, `loading`, `dashboard`), parses `#gradey-props` JSON, and mounts the corresponding React page. |
| `ClientApp/src/styles/app.css` | Stylesheet entry point. Imports Bootstrap and the three files below, then defines the keyframe animations (page and card entrances, map ambience, amber backdrop drift, patrolling characters, EXP bursts) and the reduced-motion rules. |
| `ClientApp/src/styles/theme.css` | Gradey's Bootstrap theme: sets Bootstrap's CSS variables for the cream, amber, and ink palette, the type scale, and the look of buttons, forms, cards, modals, and menus. |
| `ClientApp/src/styles/components.css` | Shared pieces Bootstrap has no component for: navbar details, amber backdrop, pixel sprites, class emblems, drop zones, and the loading screen. |
| `ClientApp/src/styles/pages.css` | Page-specific styles: landing hero, pixel road, activity heatmap, Pomodoro dial, and the Gradey Journey map. |

#### Reusable Components (`ClientApp/src/components/`)
| File | Purpose |
| --- | --- |
| `AmbientBackdrop.jsx` | Renders Gradey's signature warm golden-amber linear gradient canvas with four slowly drifting radial light orbs. |
| `GradeCard.jsx` | Renders the tilted `OVERALL GRADE 89.2` showcase card with the Gradey G-star badge, 8 animated ascending bars, `+2.4%` momentum footer, and revolving orbit highlight ring. Used on Landing, Auth, and Dashboard. |
| `XpPill.jsx` | Renders the rounded cream `720 XP / Level 7` badge with dark sparkle icon. Used on Landing, Auth, and Dashboard. |
| `LoadingScreenVar1.jsx` | Loading Screen Variant 1 UI: centered Gradey wordmark header, bouncing pixel `G` block GIF (`/images/loading/gradey-bounce.gif`), `"Getting things ready…"`, animated progress bar, and footer. |
| `LoadingScreenVar2.jsx` | Loading Screen Variant 2 UI: identical clean layout using the jumping pixel character GIF (`/images/loading/character-jump.gif`). |

#### Page Islands (`ClientApp/src/pages/`)
| File | Purpose |
| --- | --- |
| `LandingPage.jsx` | Implements the Landing Page: `#FFF2D1` header with both pixel characters walking across the navbar, `Sign in` / `Sign up` actions, curved animated dotted quest path, floating `GradeCard`, `XpPill`, 3D milestone hex tiles, headline (`Make every grade feel like progress.`), and `Start Leveling UP!` button. |
| `AuthPage.jsx` | Implements Login & Sign Up: split golden/cream layout, showcase card + overlapping XP pill + lightbulb hex on the left, and the `#FEF9F2` form panel on the right with the bouncing pixel `G` GIF, inline Login ↔ Create Account toggle, password visibility toggle, Google button placeholder, error/MySQL status notices, and `fetch()` calls to `/api/auth/login` and `/api/auth/register`. |
| `ClassSelectionPage.jsx` | Implements Class Selection: double-framed `Enter nickname` input, 3×2 grid of dark `#433A51` RPG class cards with circular `#2B293E` pixel icon medallions, tagline preview, tactile pixel-bordered orange `Start` button, and `POST /api/class-selection` submission. |
| `LoadingPage.jsx` | Orchestrates Loading Screen 1 & 2. Uses `sessionStorage` to alternate non-repeating between Var 1 and Var 2 (or respects forced `/Loading/Var1` and `/Loading/Var2`), animates the progress bar smoothly via `requestAnimationFrame`, provides `Var 1 | Var 2 | Pause` demo controls, and redirects to `redirectTo` on completion. |
| `DashboardPage.jsx` | Post-loading summary page showing the saved MySQL profile (nickname, RPG class icon, XP, level, overall grade), live MySQL status pill, Sign Out button, and quick links to jump back to every implemented screen. |

---

### `wwwroot/` — Static Web Root (Served Directly by ASP.NET Core)

| Path | Contents |
| --- | --- |
| `wwwroot/images/brand/` | `gradey-wordmark.png` (header logo), `gradey-icon.png` (tilted G-star icon & favicon). |
| `wwwroot/images/landing/` | `walker-boy.gif`, `walker-girl.gif` (navbar patrolling characters), `milestone-medal.svg`, `milestone-lightbulb.svg`, `milestone-quiz.svg`, `xp-sparkle.svg`, `orbit-dot.svg`. |
| `wwwroot/images/loading/` | `gradey-bounce.gif` (Auth & Loading Screen 1 bouncing pixel `G`), `character-jump.gif` (Loading Screen 2 jumping pixel character, extracted from `Jump.gif`). |
| `wwwroot/images/classes/` | Pixel-art class icons (`fighter.png`, `mage.png`, `necromancer.png`, `archer.png`, `rogue.png`, `paladin.png`). |
| `wwwroot/dist/` | **Auto-generated** by `npm --prefix ClientApp run build`. Contains `.vite/manifest.json` and hashed production JS/CSS bundles. Do not edit manually. |

---

## 3. MySQL Database Schema (`gradey_db`)

### `character_classes`
| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| `id` | `INT` | Primary Key, Auto Increment | Class ID (`1`–`6`) |
| `slug` | `VARCHAR(40)` | Unique, Not Null | URL-safe identifier (`fighter`, `mage`, `necromancer`, `archer`, `rogue`, `paladin`) |
| `name` | `VARCHAR(60)` | Not Null | Display name |
| `tagline` | `VARCHAR(160)` | Not Null | Short class description shown on selection |
| `icon_path` | `VARCHAR(255)` | Not Null | Public path under `/images/classes/...` |
| `accent_color` | `VARCHAR(20)` | Not Null | Hex accent color |
| `display_order` | `INT` | Not Null | Grid ordering (`1`–`6`) |

### `users`
| Column | Type | Constraints | Description |
| --- | --- | --- | --- |
| `id` | `INT` | Primary Key, Auto Increment | User ID |
| `email` | `VARCHAR(180)` | Unique, Not Null | Normalized lowercase email |
| `password_hash` | `VARCHAR(255)` | Not Null | Salted PBKDF2 hash (`PasswordHasher<User>`) |
| `nickname` | `VARCHAR(60)` | Nullable | Student display nickname from Class Selection |
| `character_class_id` | `INT` | Nullable, FK → `character_classes(id)` (`ON DELETE SET NULL`) | Chosen RPG class |
| `xp` | `INT` | Not Null, Default `0` | Experience points |
| `level` | `INT` | Not Null, Default `1` | Current level |
| `overall_grade` | `DECIMAL(5,2)` | Not Null, Default `89.20` | Overall grade metric |
| `created_at` | `DATETIME` | Not Null | UTC creation timestamp |
| `updated_at` | `DATETIME` | Not Null | UTC last update timestamp |

---

## 4. JSON API Reference

| Method & Endpoint | Request JSON | Success Response (`200 OK`) | Error Statuses |
| --- | --- | --- | --- |
| `POST /api/auth/register` | `{ "email", "password", "confirmPassword" }` | `{ "success": true, "redirectUrl": "/ClassSelection", "user": {...} }` | `400` validation, `409` duplicate email, `503` MySQL unreachable |
| `POST /api/auth/login` | `{ "email", "password" }` | `{ "success": true, "redirectUrl": "/ClassSelection" \| "/Loading?to=/Dashboard", "user": {...} }` | `400` validation, `401` invalid credentials, `503` MySQL unreachable |
| `POST /api/auth/logout` | `{}` | `{ "success": true, "redirectUrl": "/" }` | — |
| `GET /api/auth/me` | — | `{ "authenticated": true, "user": { ..., "characterClass": {...} } }` | `200` with `{ "authenticated": false }` when signed out |
| `POST /api/class-selection` | `{ "nickname", "classSlug" }` | `{ "success": true, "persistedToMySql": true, "redirectUrl": "/Loading?to=/Dashboard" }` | `400` invalid nickname or class slug |

---

## 5. How to Add a New Screen (e.g., Quest Map / Home Page)

1. **Create the React Page**: Add `ClientApp/src/pages/QuestMapPage.jsx`.
2. **Register the Island**: Import and add `'quest-map': QuestMapPage` to the `PAGES` map in `ClientApp/src/main.jsx`.
3. **Add a Razor View**: Create `Views/QuestMap/Index.cshtml` rendering `<partial name="_ReactIsland" model="Model" />`.
4. **Add an MVC Controller**: Create `Controllers/QuestMapController.cs` that queries MySQL via `GradeyDbContext` and returns `View(new ReactPageViewModel { Title = "...", PageName = "quest-map", PropsJson = ... })`.
5. **Rebuild & Run**:
   ```bash
   npm --prefix ClientApp run build
   dotnet run
   ```
