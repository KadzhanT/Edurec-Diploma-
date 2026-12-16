# EduRec frontend

React single-page application for the EduRec course recommendation platform. It talks to the Spring Boot API in the repository root.

| | |
|---|---|
| Stack | React 19, TypeScript, Vite 8 |
| State | Redux Toolkit (`createSlice`, `createAsyncThunk`, `createSelector`) |
| Routing | React Router 7 (`createBrowserRouter`, nested routes, `React.lazy`) |
| Large lists | react-window 2 |
| Charts | Recharts 3 |
| Styles | CSS Modules, light and dark theme |
| Tests | Vitest, Testing Library, jsdom |

## Running

Requirements: Node.js 20 or newer, JDK 21, Docker.

```bash
# 1. backend (repository root)
docker compose up -d
MONGODB_URI=mongodb://localhost:27017/edurec_fe ./gradlew bootRun --args='--app.seed.students=3000'

# 2. frontend
cd frontend
npm install
npm run dev            # http://localhost:5173, /api is proxied to :8080
```

`app.seed.students=3000` fills an **empty** database with 3,000 synthetic students and about 100k interactions, which the students table needs (2,000+ records). The seed only runs on an empty database, which is why the command uses a separate one (`edurec_fe`). Demo accounts are added at startup, even to an existing database.

| Account | Password | Role |
|---|---|---|
| `student@demo.kz` | `student123` | STUDENT |
| `manager@demo.kz` | `manager123` | MANAGER |
| `admin@demo.kz` | `admin123` | ADMIN |

The login page has a button for each demo account.

| Command | Purpose |
|---|---|
| `npm run dev` | dev server with HMR |
| `npm test` | unit and routing tests (no backend needed) |
| `npm run build` | type check and production build into `dist/` |
| `npm run analyze` | production build plus `dist/stats.html`, a treemap of the bundle |
| `npm run preview` | serve the production build |

## Architecture

The code is organized by features. Each layer may only import from the layers below it:

```
app/       store, router, guards, layouts           -> features, shared
features/  one folder per business feature          -> shared, other features' index.ts only
shared/    api client, ui kit, hooks, types, roles  -> nothing app-specific
```

```
src/
  app/
    store.ts           combineReducers; logout resets user data; connectStore() injects the token into the HTTP client and persists to localStorage
    routes.tsx         route tree; every page is React.lazy
    guards.tsx         RequireAuth, RequireRole, PublicOnly
    layouts/           AppLayout (header, navigation by permission), SectionLayout (tabs for /manage and /admin)
  features/
    auth/              login, register, profile, current user
    catalog/           search with filters in the URL, /courses/:courseId
    recommendations/   personal recommendations, activity history, recording interactions
    dashboard/         KPIs and charts (memoized selectors)
    management/        course CRUD, students table (baseline and optimized), users and roles, model rebuild
    notifications/     notification center and toasts fed by other features' actions
    settings/          theme, page size, number of recommendations
  shared/
    api/               httpClient.ts (fetch, errors, abort), endpoints.ts (one typed function per endpoint)
    ui/                presentational components
    charts/            BarChartCard (kept out of ui/ so Recharts stays out of the main bundle)
    hooks/             useDebounce, useQueryParams
    lib/               DTO types, roles.ts (permission matrix), formatters
```

- **Separation of concerns.** Components never call `fetch`. Pages are containers: they read the store and dispatch thunks. Components such as `CourseFilters`, `CourseCard` and `StudentDetails` are presenters that only receive props. Thunks call the typed functions in `shared/api`.
- **Dependency injection.** `shared/api/httpClient.ts` does not know about Redux. `app/store.ts` gives it the token source and the 401 handler (`configureHttp`).
- **Asynchronous state.** Each slice keeps `status: idle | loading | succeeded | failed` and `error`, and the UI shows a spinner, an error with Retry, an empty state or the data.
- **Communication between features.** `notificationsSlice` reacts to other features' thunks, for example an enrollment, a course save or a model rebuild. Those features do not know that notifications exist.

## Routing

```
/login, /register                       PublicOnly
/                                       RequireAuth -> AppLayout
  recommendations, history, profile, settings
  courses?q=&category=&difficulty=&page=
  courses/:courseId
  manage                                RequireRole(MANAGER, ADMIN) -> SectionLayout
    dashboard
    courses, courses/new, courses/:courseId/edit
    students?q=&faculty=&year=&sort=&dir=
    students/naive
  admin                                 RequireRole(ADMIN) -> SectionLayout
    users, model
  403
*                                       404
```

- **Filters in the URL.** Catalog, history and students filters live in the query string, so reload, Back/Forward and shared links restore them. Returning from a course page to the catalog shows the same filters without a new request, because the result is cached in the store.
- **Async races.** Search is debounced (400 ms). When the query changes, the page aborts the previous thunk (`promise.abort()`). The reducer ignores responses whose `requestId` is not the latest. The thunk's `condition` skips a request whose result is already in the store.
- **Expired sessions.** A 401 with a token logs the user out, and `RequireAuth` then redirects to `/login` and returns to the requested page after sign-in.

## Roles and permissions

| Permission | STUDENT | MANAGER | ADMIN |
|---|:-:|:-:|:-:|
| Catalog, course page, recommendations, history, profile, settings | ✓ | ✓ | ✓ |
| Dashboard, students table (`/manage`) | | ✓ | ✓ |
| Create, edit and delete courses | | ✓ | ✓ |
| Users and roles, model rebuild (`/admin`) | | | ✓ |

The matrix is defined in `src/shared/lib/roles.ts`. The backend enforces the same rules in `SecurityConfig.kt` (`/api/manage/**` for MANAGER and ADMIN, `/api/admin/**` for ADMIN only). The UI guards routes and hides controls, but the API remains the actual security boundary.

## Performance: students table (3,000 rows)

There are two versions of the same screen:

| | `/manage/students/naive` (baseline) | `/manage/students` (optimized) |
|---|---|---|
| Derived data | filter, O(n²) ranking, sort and summary run on every render | `useMemo` per step, O(n log n) ranking |
| DOM | every row (~3,000) | visible rows only (react-window) |
| Rows | not memoized, inline callbacks | `React.memo` with a comparator, `useCallback` |
| Search | filters on every keystroke | debounced, stored in the URL |
| Clock | page state, re-renders everything each second | isolated component |
| Chart | static import | `React.lazy` |

A dev-only badge above the table shows how many times the row component rendered and how long the last React commit of the table took (React `<Profiler>`).

Loading: in the commit tagged `a2-before-lazy` all pages are imported eagerly. After it, every page is a lazy chunk and vendors are split (`build.rolldownOptions.output.codeSplitting`). Compare `npm run build` output on both commits, or open `dist/stats.html` after `npm run analyze`.

## Tests

`npm test` runs 34 tests:

- `app/guards.test.tsx`: a guest is redirected to `/login`; STUDENT gets 403 on `/manage` and `/admin`; MANAGER gets 403 on `/admin`; allowed roles reach their pages; the navigation matches the role; 404.
- `features/catalog/catalogSlice.test.ts`: loading, success and error states; a stale response arriving last is ignored; repeated queries are not re-sent; abort.
- `features/auth/authSlice.test.ts`: login, wrong password, expired token, logout reset.
- `features/notifications/notificationsSlice.test.ts`: notifications are produced from other features' actions.
- `features/management/students/studentsData.test.ts`: the fast ranking matches the naive one; filtering, sorting, summary.
- `shared/lib/roles.test.ts`, `shared/hooks/useDebounce.test.ts`.

Backend access rules for the three roles are tested in `src/test/kotlin/kz/diploma/edurec/ApiFlowIT.kt` (`./gradlew test`).
