# GP43- (Cainiao LMS) — Download, Deployment & Usage Guide

This document describes how to download, deploy, and use the [`leongshukin90-art/GP43-`](https://github.com/leongshukin90-art/GP43-/tree/main) repository (`main` branch), based on the actual codebase under `cainiao-lms/`.

> **Project Status Note**: The application modules under `cainiao-lms/` are fully implemented across **Auth**, **Staff**, **Customer**, and **Admin** routes and views (through PR #19). No `501 Not Implemented` route stubs remain.

---

## 1. Overview & Architecture

- **Project**: Cainiao LMS (Cainiao Post Hong Kong parcel management system — teaching prototype)
- **Tech Stack**:
  - Runtime: Node.js `>= 20`
  - Backend: Express `^5.1.0`
  - View Engine: Express Handlebars (`express-handlebars` `^7.1.3`)
  - Dev Dependency: `nodemon` `^3.1.10`
- **Data & Authentication Design**:
  - All records are stored in local JSON files under `cainiao-lms/data/*.json` (no external database).
  - Authentication state is kept in memory via `global.currentUser` (no cookies, sessions, or JWTs; restarting the server signs everyone out).
- **Repository Structure**:
  ```text
  GP43-/
  ├── .gitignore                  # Ignores node_modules/, cainiao-lms/data/logs.json, etc.
  ├── README.md                   # Repository README
  └── cainiao-lms/                # Main Express application directory
      ├── app.js                  # Express entry point, Handlebars helpers, and route guards
      ├── package.json            # Scripts and dependencies
      ├── data/                   # Seed & runtime JSON data files
      ├── docs/                   # module-map.md, demo-script.md, acceptance.md, ui-guidelines.md
      ├── middlewares/            # requireAuth and requireRole guards
      ├── prototype/              # Standalone browser prototype (cainiao-lms-prototype.html)
      ├── public/                 # Static CSS and client-side JS
      ├── routes/                 # auth.js, staff.js, client.js, admin.js
      ├── utils/                  # JSON I/O, parcel rules, pagination, demo date alignment, etc.
      └── views/                  # Handlebars (.hbs) templates and shared layouts/partials
  ```

---

## 2. How to Download

### Option A: Git Clone (Recommended)

Cloning with Git preserves commit history and allows you to reset demo data easily using `git restore data`:

```powershell
git clone https://github.com/leongshukin90-art/GP43-.git
cd GP43-\cainiao-lms
```

### Option B: Download ZIP from GitHub

1. Open [https://github.com/leongshukin90-art/GP43-/tree/main](https://github.com/leongshukin90-art/GP43-/tree/main).
2. Click the green **`Code`** button -> **`Download ZIP`**.
3. Extract the archive and enter the **`cainiao-lms`** folder (note that `package.json` is inside `cainiao-lms/`, not the repository root).

---

## 3. How to Deploy & Run

### 3.1 Prerequisites

- **Node.js `>= 20`** (`package.json` specifies `"node": ">=20"`)
- **npm** (included with Node.js)

### 3.2 Install Dependencies & Verify

Run inside the `cainiao-lms/` directory:

```powershell
cd cainiao-lms
npm install
```

> **Windows PowerShell Note**: If PowerShell execution policy blocks `npm.ps1` (`running scripts is disabled`), use `npm.cmd` instead or run in Command Prompt (`cmd`):
> ```powershell
> npm.cmd install
> npm.cmd run check
> ```

Run syntax and JSON validation checks before starting:

```powershell
# Verify JavaScript syntax of core entry and route files
npm run check

# Verify all JSON files in data/ parse cleanly
node -e "for (const f of ['config','users','packages','shelves','notifications','tracking','exceptions','logs']) { const p = 'data/' + f + '.json'; if (require('fs').existsSync(p)) { JSON.parse(require('fs').readFileSync(p, 'utf8')); console.log(f + ' valid'); } }"
```

### 3.3 Start the Server

#### Development Mode (Auto-reload)
```powershell
npm run dev
```
Runs `nodemon app.js`. `nodemonConfig` in `package.json` watches code/view files while ignoring `data/**` and `node_modules/**`, so data writes do not restart the server or clear `global.currentUser`.

#### Standard / Production-style Start
```powershell
npm start
```
Runs `node app.js`.

#### Custom Port (Optional)
The server defaults to port **`3000`**. Override it via the `PORT` environment variable:

```powershell
$env:PORT = 8080
npm start
```

Once running, the console prints:
```text
Cainiao LMS running at http://localhost:3000
```
Open **http://localhost:3000** in your browser.

#### Standalone UI Prototype (No Server Required)
To view the original single-file in-memory prototype directly in a browser, open:
`cainiao-lms/prototype/cainiao-lms-prototype.html`

### 3.4 Production Limitations to Know

Per `cainiao-lms/docs/acceptance.md` and `routes/auth.js`, this codebase is a teaching prototype. Before any real-world deployment, address these limitations:
1. **Single-user in-memory auth**: `global.currentUser` holds only one signed-in user per Node process; restarting signs everyone out, and concurrent multi-user sessions are not isolated.
2. **Plain-text passwords**: Credentials in `data/users.json` are stored in plain text.
3. **Passwordless demo route**: `POST /demo/login` and the quick sign-in buttons in `views/auth/login.hbs` bypass password checks for the three demo accounts and must be removed before real use.
4. **No file locking**: Concurrent writes to `data/*.json` have no concurrency control.

---

## 4. How to Use

### 4.1 Demo Accounts & Sign-in

Three demo accounts are seeded (all use password **`123456`**). The `/login` page also provides one-click quick sign-in buttons for each role:

| Role | Username | Password | Name | Landing Page |
| --- | --- | --- | --- | --- |
| Station Staff (`staff`) | `staff01` | `123456` | Wong Ka Ming | `/staff/dashboard` |
| Administrator (`admin`) | `admin01` | `123456` | Lee Mei Ling | `/admin/reports` |
| Customer (`customer`) | `cust01` | `123456` | Chan Tai Man | `/my/packages` |

> **Access Control**: Routes are protected by `requireAuth` and `requireRole`. Unauthenticated requests redirect to `/login`, and accessing another role's route (e.g., a customer opening `/staff/dashboard`) returns **HTTP 403**.

---

### 4.2 Features by Role

#### A. Station Staff (`staff`) — `/staff/*`
1. **Dashboard (`GET /staff/dashboard`)**: View total parcel count, status summary counts, active shelf count, and recent arrivals.
2. **Parcel List & Detail (`GET /staff/packages`, `GET /staff/packages/:id`)**: Search by tracking number, recipient name, phone, or pickup code, and filter by status and type (filters persist across pagination).
3. **Receive Parcels (`GET /staff/packages/create`)**:
   - **Single intake (`POST /staff/packages`)**: Creates a parcel with status `Arrived` (rejects missing required fields or duplicate tracking numbers).
   - **Batch intake (`POST /staff/packages/batch`)**: Select one customer for the batch, then enter one parcel per line using `|` or `,` as the separator across 5 fields:
     ```text
     trackingNo | recipientName | recipientPhone | weight | type
     ```
     Example: `CAINIAO-HK-3001 | Chan Tai Man | +852 9000 0001 | 1.8 | Parcel`
     (Invalid or duplicate rows are skipped and summarized after redirect.)
4. **Parcel Lifecycle Actions**:
   - **Place on shelf (`POST /staff/packages/:id/shelf`)**: Assigns an `Arrived` parcel to an `Active` shelf with free capacity, changes status to `Shelved`, and generates a unique 6-digit pickup code.
   - **Generate notification (`POST /staff/packages/:id/notify`)**: Transitions a `Shelved` parcel to `Notified` and creates a notification using `config.notificationTemplate`.
   - **Confirm pickup (`POST /staff/packages/:id/pickup`)**: Transitions a `Notified` parcel to `Picked Up` and frees the shelf slot.
5. **Shelves (`GET /staff/shelves`)**: Create shelves (code, cabinet, positive capacity) and toggle status between `Active` and `Maintenance` (occupied shelves cannot be set to `Maintenance`).
6. **Exceptions (`GET /staff/exceptions`)**: Report issues on `Arrived`, `Shelved`, or `Notified` parcels (sets status to `Exception` and frees any shelf slot). Resolving (`POST /staff/exceptions/:id/resolve`) restores the previous status if shelf capacity is still available, or falls back to `Arrived` and clears the pickup code.

#### B. Customer (`customer`) — `/my/*`
1. **My Parcels (`GET /my/packages`)**: Lists only parcels belonging to the signed-in customer (`customerId`), with tracking number search and status filtering.
2. **Parcel Detail (`GET /my/packages/:id`)**: Displays the 6-digit pickup code and tracking timeline (newest first). Accessing another customer's parcel returns `403`.
3. **Notifications (`GET /my/notifications`)**: Lists pickup notifications for the signed-in customer with links to the corresponding parcels.

#### C. Administrator (`admin`) — `/admin/*`
1. **Reports (`GET /admin/reports`)**: Displays total parcels, ready-for-pickup count, total weight, status/type breakdowns, and a 7-day Hong Kong calendar (`Asia/Hong_Kong`) inbound bar chart. `alignDemoDates()` automatically shifts seed dates to match the current day so the chart remains populated.
2. **User Management (`GET /admin/users`)**: Search/filter users, create accounts (`POST /admin/users`), and update accounts (`POST /admin/users/:id`; leaving the password field blank keeps the existing password).
3. **Operation Logs (`GET /admin/logs`)**: Search and filter audit entries (`LOGIN`, `LOGOUT`, intake, shelf, exception, etc.) stored locally in `data/logs.json` (git-ignored).
4. **Configuration (`GET /admin/config`)**: Update `siteName` (reflected in the navbar), `siteCode`, `address`, `phone`, `notificationTemplate` (supports `{{name}}`, `{{trackingNo}}`, `{{siteName}}`, `{{pickupCode}}`), and `language`.

---

### 4.3 Parcel Lifecycle & Types Reference

- **Normal Flow**: `Arrived` -> `Shelved` -> `Notified` -> `Picked Up`
- **Exception Flow**: `Arrived` / `Shelved` / `Notified` -> `Exception` -> restored to previous status or `Arrived`
- **Supported Types**: `Parcel`, `Document`, `Fragile`, `Bulky`, `Cold Chain`

---

### 4.4 Resetting Demo Data

To restore the default seed state (3 users, 5 shelves, 10 sample parcels) and clear runtime logs, run inside `cainiao-lms/`:

```powershell
cd cainiao-lms
git restore data
Remove-Item data\logs.json -ErrorAction SilentlyContinue
```

---

### Additional Project Documentation

- Architecture & frozen route contracts: `cainiao-lms/docs/module-map.md`
- 5–8 minute walkthrough script: `cainiao-lms/docs/demo-script.md`
- Full feature acceptance checklist: `cainiao-lms/docs/acceptance.md`
