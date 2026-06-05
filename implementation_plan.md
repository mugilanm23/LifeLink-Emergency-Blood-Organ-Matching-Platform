# Implementation Plan - LifeLink Network (Emergency Blood & Organ Matching Platform)

We will build a full-stack, real-time application called **LifeLink Network** designed for matching blood donors with hospitals in real-time during emergency situations.

## User Review Required

> [!IMPORTANT]
> **Database Pre-requisites:**
> The application will connect to MySQL. The user will need to run the SQL schema file (provided in `backend/database.sql`) or we can automate database creation if their MySQL server allows it. We'll set default credentials to root/empty or standard local credentials in `.env` and instruct the user how to override them.
>
> **Socket.IO Context:**
> Real-time communication requires storing mapping of `userId` -> `socketId` in memory to send direct targeted notifications. We will implement a simple socket manager for this.

## Proposed Changes

We will create a clean modular structure divided into a backend (Express + Socket.IO + MySQL) and a frontend (React + CSS).

### Backend (Node.js & Express & Socket.IO)

#### [NEW] [database.sql](file:///c:/Users/mugil/Desktop/LifeLink/backend/database.sql)
Contains standard DDL for creating the MySQL tables: `users`, `emergency_requests`, and `matches`.
- Tables:
  - `users`: ID, username, email, password (hashed), role (donor, hospital, admin), blood_group, city, availability (boolean), and timestamps.
  - `emergency_requests`: ID, hospital_id, blood_group, city, urgency (low, medium, high, critical), status (active, resolved), and timestamps.
  - `matches`: ID, request_id, donor_id, status (pending, accepted, rejected), and timestamps.

#### [NEW] [.env](file:///c:/Users/mugil/Desktop/LifeLink/backend/.env)
Contains database connection configuration (`DB_HOST`, `DB_USER`, `DB_PASS`, `DB_NAME`, `DB_PORT`), JWT secret key (`JWT_SECRET`), and Server Port (`PORT=5000`).

#### [NEW] [db.js](file:///c:/Users/mugil/Desktop/LifeLink/backend/config/db.js)
Sets up a promise-based connection pool using `mysql2`. Includes helper functions to initialize tables automatically if they don't exist.

#### [NEW] [auth.js](file:///c:/Users/mugil/Desktop/LifeLink/backend/middleware/auth.js)
Authentication and Authorization middleware:
- `authenticateToken`: Validates JWT token and appends user payload to request.
- `requireRole(roles)`: Ensures the user's role matches one of the allowed roles (e.g. `hospital`, `donor`, `admin`).

#### [NEW] [matching.js](file:///c:/Users/mugil/Desktop/LifeLink/backend/utils/matching.js)
Blood group compatibility check logic (e.g., standard red blood cell compatibility, not just exact match, which creates a more functional and realistic application).
- Compatible groups defined as:
  - Recipient **O-** can receive from **O-**
  - Recipient **O+** can receive from **O-**, **O+**
  - Recipient **A-** can receive from **O-**, **A-**
  - Recipient **A+** can receive from **O-**, **O+**, **A-**, **A+**
  - Recipient **B-** can receive from **O-**, **B-**
  - Recipient **B+** can receive from **O-**, **O+**, **B-**, **B+**
  - Recipient **AB-** can receive from **O-**, **A-**, **B-**, **AB-**
  - Recipient **AB+** can receive from **O-**, **O+**, **A-**, **A+**, **B-**, **B+**, **AB-**, **AB+**

#### [NEW] [auth.js](file:///c:/Users/mugil/Desktop/LifeLink/backend/routes/auth.js)
- `POST /api/auth/register`: Hashes passwords with `bcryptjs`, saves user into database.
- `POST /api/auth/login`: Verifies password and generates JWT token containing user details.
- `GET /api/auth/me`: Retrieves current authenticated user context.

#### [NEW] [donors.js](file:///c:/Users/mugil/Desktop/LifeLink/backend/routes/donors.js)
- `GET /api/donors/profile`: Retrieves donor profile detail.
- `PUT /api/donors/availability`: Toggles availability status.
- `PUT /api/donors/profile`: Updates blood group or city.

#### [NEW] [requests.js](file:///c:/Users/mugil/Desktop/LifeLink/backend/routes/requests.js)
- `POST /api/requests`: (Hospital) creates a blood request. Triggers matching engine, creates matches in DB, and triggers real-time socket events.
- `GET /api/requests/hospital`: Retrieves all requests made by the logged-in hospital along with matching donors and their status.
- `GET /api/requests/donor`: Retrieves all matched emergency requests for the logged-in donor (pending or historical).
- `POST /api/requests/match/:matchId/respond`: (Donor) accepts or rejects a request. Triggers status update and notifies the hospital in real-time.

#### [NEW] [server.js](file:///c:/Users/mugil/Desktop/LifeLink/backend/server.js)
Bootstraps Node.js Express server, maps routers, establishes Socket.IO connection. Manages map of active sockets (user ID -> socket connection) to dispatch notifications.

---

### Frontend (React + CSS)

#### [NEW] [App.jsx](file:///c:/Users/mugil/Desktop/LifeLink/frontend/src/App.jsx)
Main Router and Layout controller using `react-router-dom`. Manages authentication guards and global real-time notifications.

#### [NEW] [AuthContext.jsx](file:///c:/Users/mugil/Desktop/LifeLink/frontend/src/context/AuthContext.jsx)
React Context providing `login`, `logout`, current `user` details, and managing storage of JWT.

#### [NEW] [index.css](file:///c:/Users/mugil/Desktop/LifeLink/frontend/src/index.css)
Core styling. Implements dark-theme-first palette with crimson red and slate/charcoal tones for a sleek premium emergency theme.
- CSS Variables for color scheme (`--primary-red`, `--background`, `--card`, `--text-main`, etc.)
- Smooth scale transformations for hover interactions, glassmorphism for containers, and keyframe animations for pulses/alerts.

#### [NEW] [Navbar.jsx](file:///c:/Users/mugil/Desktop/LifeLink/frontend/src/components/Navbar.jsx)
Header component displaying brand name, current user status (e.g. availability toggle if donor), and Logout option.

#### [NEW] [DashboardDonor.jsx](file:///c:/Users/mugil/Desktop/LifeLink/frontend/src/components/DashboardDonor.jsx)
Dashboard view for Donor:
- Profile card displaying name, blood type, location, and large availability switch.
- Pending Requests Card: Receives real-time alarms via Socket.IO. Lists active request info (hospital, blood type, urgency, time elapsed) with "Accept" and "Reject" buttons.
- History Table of past matches.

#### [NEW] [DashboardHospital.jsx](file:///c:/Users/mugil/Desktop/LifeLink/frontend/src/components/DashboardHospital.jsx)
Dashboard view for Hospital:
- Create Request Card: Form for blood group, city, and urgency (Low, Medium, High, Critical).
- Active Requests section showing current matches in real-time. Displays matched donors with colors indicating status (yellow = pending, green = accepted, red = rejected).
- Request History table.

#### [NEW] [DashboardAdmin.jsx](file:///c:/Users/mugil/Desktop/LifeLink/frontend/src/components/DashboardAdmin.jsx)
A basic dashboard for Admin displaying platform stats: total users (donors/hospitals), active requests, matched rate, and complete system activity log.

---

## Verification Plan

### Automated/Local Build Checks
- Start backend server and check MySQL table initialization.
- Launch frontend server via Vite and verify UI compilation.

### Manual Verification
1. Open two browser windows: one as a Hospital user, and one as a Donor (in the same city, compatible blood group, and set to available).
2. As a Hospital, submit an emergency blood request.
3. Verify the Donor window immediately displays a real-time notification/modal about the emergency request without page reload.
4. As the Donor, click "Accept".
5. Verify the Hospital window immediately updates the donor status to "Accepted" in real-time, accompanied by contact info or confirmation details.
6. Verify database records are correctly updated in `users`, `emergency_requests`, and `matches` tables.


Part 1: Functionality Added
1. Real-Time Emergency Matching Engine
Rule-Based Biological Compatibility: Instead of simple exact matches, the platform follows biological compatibility rules for Red Blood Cells:
Universal Donor (O-) matches requests for all blood types.
Universal Recipient (AB+) receives matches from all compatible donor types.
Specific groups (e.g., A+, B-) match according to standard recipient/donor rules.
Location & Availability Filters: Automatically filters donors in the exact same city whose toggle is set to available (Active).
2. Real-Time WebSockets (Socket.IO)
Targeted Broadcasts: When a hospital makes a request, Socket.IO routes a new_emergency_request event only to matched online donors in that city.
Instant Response Sync: When a donor clicks Accept or Decline, a donor_match_response event instantly updates the hospital's dashboard in real-time, showing contact details.
3. Secure Role-Based Auth
Passwords are encrypted using bcryptjs.
User sessions and roles (donor, hospital, admin) are verified on both the frontend and backend using JSON Web Tokens (JWT).
4. UI Dashboards (Vite React + Plain CSS)
Donor Dashboard: Toggle availability, edit location/blood group, view pending matched requests, accept/decline requests, and view response history.
Hospital Dashboard: Create emergency requests, view active broadcasts, see matched donors with status codes (yellow = pending, green = accepted, red = declined), retrieve donor emails upon acceptance, and mark requests as "Resolved".
Admin Dashboard: View system stats (total users, active/resolved broadcasts, match acceptance rates) and audit system activity logs.
Part 2: How to Test All Functionality (Step-by-Step)
To test the real-time websocket flows, you should open two different browser windows (e.g., Chrome standard and Chrome Incognito, or Firefox).

Scenario A: Real-Time Matching & Acceptance
Log in as Hospital (Window A):
Navigate to http://localhost:5173/login
Enter: hospital@lifelink.com / password123
Log in as Donor (Window B - Incognito):
Navigate to http://localhost:5173/login
Enter: donor2@lifelink.com / password123 (This is Bob Jones, an O- donor in New York)
Verify the header switch says Active Donor.
Broadcast a Request (Window A):
On the Hospital dashboard, select O- from the required blood group dropdown.
Leave location as New York.
Select Critical urgency and click Broadcast Request.
Receive Real-Time Alert (Window B):
Look at the Donor window. A sliding crimson emergency notification will appear at the bottom-right.
The request card will instantly append to the Active Emergency Matches panel in the dashboard.
Respond to Request (Window B):
On the Donor card, click Accept request.
Verify Hospital Update (Window A):
Look at the Hospital window. Without reloading, the donor card status for Bob Jones will turn green (accepted) and display his email (donor2@lifelink.com).
Scenario B: Testing Biological Compatibility Rules
Create a incompatible request:
Log out of Window B, and log in as donor@lifelink.com / password123 (This is Alice Smith, an O+ donor in New York).
In Window A (Hospital), broadcast a request for O- blood in New York.
Result: Alice (O+) will not receive the notification because O+ blood cannot be given to an O- recipient.
Create a compatible request:
In Window A (Hospital), broadcast a request for AB+ blood in New York.
Result: Alice (O+) will instantly receive the notification since AB+ is a universal recipient and can receive O+ blood.
Scenario C: Testing the Donor Availability Toggle
In Window B (Donor - Alice Smith), click the Active Donor toggle in the navbar to turn it off (Invisible status).
In Window A (Hospital), broadcast a request for O+ blood in New York.
Result: Alice will not receive the request because she toggled off her availability, removing her from the matching engine index.
Scenario D: Testing the Admin Dashboard
Log out of any window, and log in as admin@lifelink.com / password123.
Review the statistics counters:
Platform Engagement (Total users, donors vs. hospitals)
Emergency Broadcasts (Active vs. resolved counts)
Donor Acceptance Rate
Recent Platform Activities logs (every match transaction).