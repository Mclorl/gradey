# Gradey

**Make every grade feel like progress.**

Gradey is a gamified student dashboard. Students record their subjects, scores, and attendance, plan tasks, run Pomodoro focus sessions, and turn lessons into a map of study levels. Progress earns EXP, achievements, and costumes, and friends can compare their weekly EXP.

It is an **ASP.NET Core MVC (.NET 10)** app with a **React 19** and **Bootstrap 5** interface, and it stores everything in **SQL Server** through **Entity Framework Core**. The interface is available in English and Tagalog.

> For the architecture, database tables, and API, see [DOCUMENTATION.md](./DOCUMENTATION.md).

## Tech stack

| Layer | Technology |
| --- | --- |
| Backend | ASP.NET Core MVC (.NET 10) |
| Database | SQL Server, with EF Core 10 Code-First migrations |
| Interface | React 19 inside Razor views, built with Vite 6 |
| Styling | Bootstrap 5.3 with a Gradey theme |
| Login | Cookie authentication, hashed passwords, antiforgery tokens, and sessions that can be ended |
| Tests | NUnit 4 |

## Run it

You need the **.NET 10 SDK**, **Node.js 20 or newer**, and either **Docker** or your own **SQL Server**.

### 1. Start SQL Server

**With Docker**

```bash
docker compose up -d
```

This starts SQL Server on `localhost,14333`. The app creates the database by itself.

**With your own SQL Server** (LocalDB, Express, or a full server)

Change `ConnectionStrings:DefaultConnection` in [`appsettings.json`](./appsettings.json). For LocalDB, which comes with Visual Studio:

```json
"DefaultConnection": "Server=(localdb)\\MSSQLLocalDB;Database=GradeyDb;Trusted_Connection=True;TrustServerCertificate=True"
```

### 2. Build the interface

```bash
npm --prefix ClientApp install
npm --prefix ClientApp run build
```

### 3. Start the app

```bash
dotnet run
```

Open **http://localhost:5080**. On the first start the app applies the migrations and creates the tables. If SQL Server is still starting, the app waits for it for up to a minute.

In Visual Studio, open `Gradey.sln`, set `Gradey` as the startup project, and press F5. Run step 2 first.

## Look at the data

Connect with SQL Server Management Studio:

| Field | Value |
| --- | --- |
| Server name | `localhost,14333` |
| Authentication | SQL Server Authentication |
| Login | `sa` |
| Password | the one in `docker-compose.yml` |
| Trust server certificate | on |

The tables are in the `GradeyDb` database. For example, the subjects of every student:

```sql
SELECT u.Username, m.Label AS Semester, s.Code, s.Name, s.Units
FROM Subjects s
JOIN Semesters m ON m.Id = s.SemesterId
JOIN Users u ON u.Id = m.UserId;
```

The password in `docker-compose.yml` and `appsettings.json` is for local development only. Use your own anywhere else.

## Run the tests

```bash
dotnet test
```

Or use **Test Explorer** in Visual Studio. The tests use a database in memory, so they don't need SQL Server.

## Work on it

**Interface with live reload.** Set `"UseDevServer": true` under `"Vite"` in `appsettings.json`, then run `npm --prefix ClientApp run dev` and `dotnet run` in two terminals. Set it back to `false` before you commit.

**Change the database.** Edit the classes in `Models/`, then add a migration. The app applies it on the next start.

```bash
dotnet tool restore
dotnet ef migrations add DescribeYourChange -o Data/Migrations
```

In Visual Studio's Package Manager Console: `Add-Migration DescribeYourChange -OutputDir Data/Migrations`.

**Add a text to the interface.** Write it in English with `tr('…')`, and add its Tagalog translation to [`ClientApp/src/locales/tl.json`](./ClientApp/src/locales/tl.json). Your editor underlines texts that have no translation.

## Stop it

Press `Ctrl + C` to stop the app, and `docker compose stop` to stop SQL Server. Your data stays. `docker compose down -v` also deletes the data.

## Problems

| What you see | What to do |
| --- | --- |
| `Waiting for SQL Server at localhost,14333` | Start SQL Server with `docker compose up -d`, or check the connection string. |
| `Frontend bundle not built yet` | Run `npm --prefix ClientApp run build`. |
| Port 14333 is already in use | Change the port in both `docker-compose.yml` and `appsettings.json`. |
| Port 5080 is already in use | Run `dotnet run --urls http://localhost:5090`. |
