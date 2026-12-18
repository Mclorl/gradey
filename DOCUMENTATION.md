# Gradey technical documentation

How Gradey is built: its architecture, database, API, and files. To run it, see [README.md](./README.md).

## 1. How a page works

Gradey is an MVC app whose views start a React app.

```text
Browser: GET /Grades
   │
   ▼
PagesController            needs a login, otherwise redirects to /Auth/Login
   └─ PageModelFactory     loads the student's account and progress through the services
   │
   ▼
Views/Pages/Index.cshtml   Razor view, inside Views/Shared/_Layout.cshtml
   └─ _ReactIsland.cshtml  writes the model into the page as JSON
   │
   ▼
ClientApp/src/main.jsx     React starts with that JSON and shows the Grades page
   │
   ▼
Student edits a score      React updates the screen at once
   └─ PUT /api/state       WorkspaceController → WorkspaceService → SQL Server
```

- **Models** are the EF Core entities, the DTOs the API accepts (with Data Annotations), and the view model of a page.
- **Views** are Razor files. They use Tag Helpers for partials, links, and file versions.
- **Controllers** only read the request, check `ModelState`, call a service, and return a view or JSON.
- **Services** hold the logic. Controllers get them through their interfaces with dependency injection.

### Saving

React keeps the student's progress in memory and changes it immediately. Half a second after the last change it sends the progress to `PUT /api/state`. `WorkspaceService` compares it with the database and inserts, updates, or deletes only the rows that differ, in one transaction.

Until the server confirms a save, the change is also kept in the browser's local storage. If the server can't be reached, the app says so and tries again. Once the save is confirmed, the local copy is removed.

## 2. Security

| Topic | What Gradey does |
| --- | --- |
| Access | Every page and endpoint needs a login, through a fallback policy. Only actions marked `[AllowAnonymous]` are open, and a test lists them. |
| Own data only | The student's id always comes from the login cookie, never from the request. |
| What classmates see | `StudentCardDto`: name, username, class, avatar, level, EXP, streak, and when they were last active. No email, grades, or tasks. |
| Passwords | Hashed with ASP.NET Core's `PasswordHasher`. Five wrong passwords lock the account for 15 minutes, on every form that asks for it. |
| Sessions | Each login is a row in `UserSessions`, checked on every request. Deleting the row signs that browser out. |
| Forged requests | Every POST, PUT, and DELETE has `[ValidateAntiForgeryToken]`. The token is in the page and sent as the `X-CSRF-TOKEN` header. |

## 3. Database

Code-First with EF Core. The context is `Data/ApplicationDbContext.cs`, and the migrations are in `Data/Migrations/`. The app applies them when it starts.

```text
CharacterClasses 1 ── * Users
Users 1 ── 1 UserSettings
Users 1 ── * UserSessions
Users 1 ── * Semesters 1 ── * Subjects 1 ── * GradeParts 1 ── * GradeCategories 1 ── * ScoreEntries
                              Subjects 1 ── * AttendanceRecords
Users 1 ── * TodoTasks      (* ── 0..1 Subjects)
Users 1 ── * JourneyTracks  (* ── 0..1 Subjects)      JourneyTracks 1 ── * JourneyLevels
Users 1 ── * ExpEntries, ActivityEntries, StudyDays, QuestCompletions, UserAchievements
Users 1 ── * Friendships * ── 1 Users                 (requester and addressee)
```

| Table | Holds |
| --- | --- |
| `Users` | Account, profile, avatar, EXP, level, and the average of the current semester |
| `CharacterClasses` | The six classes a student can choose. Filled by the migration |
| `UserSettings` | Preferences from the Settings page, as JSON |
| `UserSessions` | Browsers that are signed in, with device, address, and last use |
| `Semesters` | The current semester and the archived ones |
| `Subjects` | Name, course code, units, grading formula, and target grade |
| `GradeParts` | Parts of a formula, such as Class Standing at 70% |
| `GradeCategories` | Requirements in a part, such as Quiz at 35% |
| `ScoreEntries` | Scores. `Score` is empty until the item is graded |
| `AttendanceRecords` | One row per class: Present, Late, or Absent |
| `TodoTasks` | Tasks with a deadline, an intensity, and optionally a subject |
| `JourneyTracks`, `JourneyLevels` | Study tracks, their levels, and what was submitted for each |
| `ExpEntries` | Every time a student earned EXP, and why |
| `ActivityEntries` | The activity log on the profile |
| `StudyDays` | Activities per day, for the heatmap and the streak |
| `QuestCompletions` | Daily Quests that were finished |
| `UserAchievements` | Achievements that were seen, claimed, or pinned |
| `Friendships` | Friend requests and friends |

Rows that students create in the browser have a `PublicId`, the id the browser gave them, next to the database's own `Id`. Attached files stay on the student's device; only their details are saved.

### How a grade is computed

`Services/GradeCalculator.cs` and `ClientApp/src/lib/game.ts` use the same rules:

1. A score counts as `score ÷ total × 50 + 50`, so 40/50 is 90%.
2. Scores in a requirement count equally. Attendance is the average of the logged classes.
3. Requirements add up by weight inside a part, and parts by weight inside the subject.
4. Whatever is not graded yet is left out instead of counting as zero.
5. The semester average weighs subjects by their units.

## 4. API

Everything is JSON. Errors answer with `{ "message": "…" }`, and the interface translates the message.

| Endpoint | Does |
| --- | --- |
| `POST /api/auth/register` | Creates an account and signs in. 409 when the username or email is taken |
| `POST /api/auth/login` | Signs in with a username or email. 401 when wrong, 429 while locked |
| `POST /api/auth/logout` | Ends this session |
| `GET /api/auth/me` | The signed-in account and a fresh antiforgery token |
| `GET /api/state` | The student's progress |
| `PUT /api/state` | Saves the student's progress. 400 with the reason when something in it is invalid |
| `GET /api/friends` | Friends, received requests, and sent requests |
| `GET /api/friends/search?q=` | Up to five classmates by username or display name |
| `GET /api/friends/leaderboard?everyone=` | Ranking by EXP of the last seven days |
| `POST /api/friends/{id}` | Sends a request, or accepts the one they sent |
| `PUT /api/friends/{id}` | Accepts a request |
| `DELETE /api/friends/{id}` | Unfriends, declines, or takes back a request |
| `PUT /api/settings/account` | Changes the username and email |
| `POST /api/settings/password` | Changes the password and signs out other devices |
| `DELETE /api/settings/account` | Deletes the account and everything in it. Needs the password |
| `GET /api/settings/sessions` | Devices that are signed in |
| `DELETE /api/settings/sessions/{id}` | Signs one device out |
| `DELETE /api/settings/sessions` | Signs out every other device |
| `GET /api/settings/export/csv` | Subjects, scores, attendance, tasks, and EXP history as a CSV file |

## 5. Files

| Path | Holds |
| --- | --- |
| `Program.cs` | Services, security, and the request pipeline |
| `Controllers/` | `Home` (start and error page), `Auth`, `Pages` (pages behind the login), `Workspace`, `Friends`, `Settings`, `Loading` |
| `Data/` | `ApplicationDbContext`, the migrations, and the startup code that applies them |
| `Models/` | Entities, with DTOs in `Dtos/` and the page model in `ViewModels/` |
| `Services/WorkspaceService.cs` | Creates, reads, updates, and deletes progress. `WorkspaceMapper.cs` copies the values |
| `Services/AccountService.cs`, `PasswordService.cs`, `SignInService.cs` | Accounts, password checks, and signing in and out |
| `Services/SessionService.cs`, `SessionCookieEvents.cs` | Active sessions, and checking them on each request |
| `Services/FriendService.cs`, `CsvExportService.cs`, `GradeCalculator.cs`, `GameRules.cs` | Friends and leaderboard, export, grades, levels and streaks |
| `Services/LoginAttemptLimiter.cs` | Locks an account after too many wrong passwords |
| `Views/` | Razor views. `Shared/_Layout.cshtml` is the page around them, `Shared/_ReactIsland.cshtml` starts React |
| `ClientApp/src/pages/`, `modals/`, `components/` | The React interface |
| `ClientApp/src/lib/AppContext.tsx` | The signed-in student's progress, and saving it |
| `ClientApp/src/lib/api.ts` | Calls to the API, with the antiforgery token |
| `ClientApp/src/lib/game.ts`, `subjects.ts`, `semesters.ts` | Grades, suggestions, quests, journeys, achievements, formulas, semesters |
| `ClientApp/src/lib/algorithms.ts` | Merge sort for the to-do list and the friends list, binary search for the PH grading scale |
| `ClientApp/src/lib/reminders.ts`, `dates.ts`, `i18n.ts` | Reminders, dates in the student's time zone, languages |
| `ClientApp/src/locales/tl.json` | Every text of the interface in Tagalog |
| `ClientApp/src/styles/` | Bootstrap with the Gradey theme |
| `Gradey.Tests/` | NUnit tests: `Services/` for the logic, `Api/` for requests through the whole app |
| `wwwroot/` | Images and fonts. `dist/` is generated by the frontend build |

## 6. Add a page

1. Create `ClientApp/src/pages/NewPage.tsx`.
2. Add it to `Page` in `lib/types.ts`, to `lib/routes.ts`, and to `pages` in `App.tsx`.
3. Add its route to `Controllers/PagesController.cs`.
4. Run `npm --prefix ClientApp run build` and `dotnet run`.
