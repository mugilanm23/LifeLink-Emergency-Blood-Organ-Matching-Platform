# LifeLink Network – Emergency Blood & Organ Matching Platform
## Complete System Documentation

Welcome to the comprehensive documentation for the **LifeLink Network** platform. This document serves as a technical manual, testing guide, and architectural reference.

---

## Table of Contents
1. **Architecture & Technical Stack**
2. **Database Schema & Seeding Details**
3. **Core Matching Engine Logic**
4. **Real-time Event Architecture (Socket.IO)**
5. **REST API Endpoint Reference**
6. **Detailed Functional Testing Guide**
7. **Technical Interview Questions & Design Explanations**

---

## 1. Architecture & Technical Stack

LifeLink Network is designed around a decoupled Client-Server architecture optimized for real-time messaging, security, and lightweight execution.

```mermaid
graph TD
    Client1[React Vite Client: Donor] <-->|Socket.IO & JWT HTTP| Server[Express Server & Socket.IO]
    Client2[React Vite Client: Hospital] <-->|Socket.IO & JWT HTTP| Server
    Client3[React Vite Client: Admin] <-->|JWT HTTP| Server
    Server <-->|mysql2/promise Pool| DB[(MySQL Database)]
    Server -->|Nodemailer| Ethereal[Ethereal Mail Test Preview]
```

### Technology Breakdown
*   **Frontend**: React (Vite) + Plain CSS.
    *   No UI frameworks (Tailwind/Bootstrap) were used; components are styled using a custom CSS variable-based dark theme (`index.css`) emphasizing high-contrast red accents (emergency alert colors) and responsive grids.
    *   Global state is managed via React Context (`AuthContext.jsx`), handles local authentication caching (`localStorage`), and encapsulates the Socket.IO client lifecycle.
    *   Icons are served via `lucide-react`.
*   **Backend**: Node.js + Express.js.
    *   Features a modular routing model divided into authentication, donors, requests, and administrator dashboards.
    *   Uses authentication and role-checking middlewares (`middleware/auth.js`) validating JWT signatures.
*   **Real-time Subsystem**: Socket.IO.
    *   Maintains an active in-memory map of `userId -> socketId`.
    *   Synchronizes event triggers from database transactions directly to connected clients.
*   **Database**: MySQL (`mysql2` driver).
    *   Executes transactions using connection pooling for thread safety.
    *   Database tables are automatically created on boot if they don't exist.
*   **Email Notifications**: Nodemailer.
    *   Features auto-transporter fallback which generates temporary Ethereal mock test mailboxes for local development.

---

## 2. Database Schema & Seeding Details

The database is built on three central tables containing relational constraints to preserve data integrity.

### Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS {
        int id PK
        string username
        string email UK
        string password
        enum role
        string blood_group
        string city
        boolean availability
        timestamp created_at
    }
    EMERGENCY_REQUESTS {
        int id PK
        int hospital_id FK
        string blood_group
        string city
        enum urgency
        enum status
        timestamp created_at
    }
    MATCHES {
        int id PK
        int request_id FK
        int donor_id FK
        enum status
        timestamp created_at
        timestamp updated_at
    }
    USERS ||--o{ EMERGENCY_REQUESTS : "creates requests"
    EMERGENCY_REQUESTS ||--o{ MATCHES : "generates matches"
    USERS ||--o{ MATCHES : "matched to"
```

### Table Definitions

#### 1. `users` Table
Stores details of Donors, Hospitals, and Admins.
| Column | Type | Nullable | Description |
| :--- | :--- | :--- | :--- |
| `id` | INT AUTO_INCREMENT | NO (PK) | Unique User Identifier |
| `username` | VARCHAR(255) | NO | Profile name / Hospital title |
| `email` | VARCHAR(255) | NO (Unique) | User login email |
| `password` | VARCHAR(255) | NO | Hashed password (Bcrypt) |
| `role` | ENUM('donor', 'hospital', 'admin') | NO | Access control level |
| `blood_group` | VARCHAR(10) | YES | Donor blood group (e.g. O+, AB-) |
| `city` | VARCHAR(100) | YES | Operating city location |
| `availability` | BOOLEAN | YES (Default: TRUE) | Switch to toggle donor search indexes |
| `created_at` | TIMESTAMP | NO (Default: NOW) | Registration timestamp |

#### 2. `emergency_requests` Table
Stores details of requests created by Hospitals.
| Column | Type | Nullable | Description |
| :--- | :--- | :--- | :--- |
| `id` | INT AUTO_INCREMENT | NO (PK) | Request Identifier |
| `hospital_id` | INT | NO (FK) | Links to `users.id` (ON DELETE CASCADE) |
| `blood_group` | VARCHAR(10) | NO | Needed blood type |
| `city` | VARCHAR(100) | NO | Patient location |
| `urgency` | ENUM('low', 'medium', 'high', 'critical') | NO | Emergency severity level |
| `status` | ENUM('active', 'resolved') | NO (Default: 'active') | Broadcast lifecycle state |
| `created_at` | TIMESTAMP | NO (Default: NOW) | Creation timestamp |

#### 3. `matches` Table
Binds emergency requests to eligible donors.
| Column | Type | Nullable | Description |
| :--- | :--- | :--- | :--- |
| `id` | INT AUTO_INCREMENT | NO (PK) | Match Identifier |
| `request_id` | INT | NO (FK) | Links to `emergency_requests.id` (ON DELETE CASCADE) |
| `donor_id` | INT | NO (FK) | Links to `users.id` (ON DELETE CASCADE) |
| `status` | ENUM('pending', 'accepted', 'rejected') | NO (Default: 'pending') | Donor's choice state |
| `created_at` | TIMESTAMP | NO (Default: NOW) | Match record creation date |
| `updated_at` | TIMESTAMP | NO (Default: NOW) | Auto-updated on response selection |

---

## 3. Core Matching Engine Logic

When a hospital broadcasts a request, the matching engine searches for suitable donors based on three rule layers:

```
[Request Input: City + Blood Group]
               │
               ▼
   1. Location Filtering: city = donor_city (case-insensitive)
               │
               ▼
   2. Availability Check: donor_availability = TRUE
               │
               ▼
   3. Compatibility Table Matrix (Universal vs. Exact Matches)
               │
               ▼
     [Eligible Matches Result]
```

### Blood Compatibility Rules (Red Blood Cells)
The engine translates biological compatibility mappings inside `backend/utils/matching.js` using the following recipient-to-donor matrix:

*   **O-** (Universal Donor): Can donate to **any** recipient group.
*   **AB+** (Universal Recipient): Can receive from **any** donor group.
*   **Full Map**:
    *   Recipient `O-` receives from `O-`
    *   Recipient `O+` receives from `O-`, `O+`
    *   Recipient `A-` receives from `O-`, `A-`
    *   Recipient `A+` receives from `O-`, `O+`, `A-`, `A+`
    *   Recipient `B-` receives from `O-`, `B-`
    *   Recipient `B+` receives from `O-`, `O+`, `B-`, `B+`
    *   Recipient `AB-` receives from `O-`, `A-`, `B-`, `AB-`
    *   Recipient `AB+` receives from `O-`, `O+`, `A-`, `A+`, `B-`, `B+`, `AB-`, `AB+`

---

## 4. Real-time Event Architecture (Socket.IO)

Real-time sync bypasses standard API polling delays. The workflow below maps out user and server interactions:

### Sequence Flow

```mermaid
sequenceDiagram
    autonumber
    actor H as Hospital Client
    actor D as Donor Client
    participant S as Express & Socket.IO Server
    participant DB as MySQL DB

    D->>S: Socket 'register' (userId)
    Note over S: Maps userId to socket.id
    
    H->>S: HTTP POST /api/requests
    activate S
    S->>DB: INSERT into emergency_requests
    S->>DB: Query compatible available donors in same city
    S->>DB: INSERT pending matches into matches
    S->>H: HTTP 201 Created (Success & Matches)
    deactivate S

    rect rgba(229, 9, 20, 0.05)
        S->>D: Socket emit 'new_emergency_request'
        Note over D: Shows sliding red banner notification
    end

    D->>S: HTTP POST /api/requests/match/:id/respond (status: 'accepted')
    activate S
    S->>DB: UPDATE matches SET status = 'accepted'
    S->>S: Get hospital_id from match record
    S->>D: HTTP 200 OK
    deactivate S

    rect rgba(16, 185, 129, 0.05)
        S->>H: Socket emit 'donor_match_response' (accepted)
        Note over H: Updates status card in dashboard in real-time
    end
```

---

## 5. REST API Endpoint Reference

All endpoints (except register/login) require authentication headers: `Authorization: Bearer <JWT_TOKEN>`.

### Authentication Router (`/api/auth`)
*   `POST /register`
    *   *Body*: `{ username, email, password, role, blood_group, city }`
    *   *Response (201)*: `{ message, token, user }`
*   `POST /login`
    *   *Body*: `{ email, password }`
    *   *Response (200)*: `{ message, token, user }`
*   `GET /me`
    *   *Headers*: Bearer token
    *   *Response (200)*: `{ user }`

### Donor Router (`/api/donors`)
*   `PUT /availability`
    *   *Body*: `{ availability: true/false }`
    *   *Response (200)*: `{ message, availability }`
*   `PUT /profile`
    *   *Body*: `{ blood_group, city }`
    *   *Response (200)*: `{ message, blood_group, city }`

### Requests & Matches Router (`/api/requests`)
*   `POST /`
    *   *Body*: `{ blood_group, city, urgency }`
    *   *Role*: `hospital`
    *   *Response (201)*: `{ message, request, matches, matched_count }`
*   `GET /hospital`
    *   *Role*: `hospital`
    *   *Response (200)*: `{ requests: [ { id, blood_group, matches: [ ... ] } ] }`
*   `GET /donor`
    *   *Role*: `donor`
    *   *Response (200)*: `{ matches: [ { match_id, requested_blood, hospital_name } ] }`
*   `POST /match/:matchId/respond`
    *   *Body*: `{ status: 'accepted' | 'rejected' }`
    *   *Role*: `donor`
    *   *Response (200)*: `{ message, match_id, status }`
*   `PUT/:requestId/resolve`
    *   *Role*: `hospital`
    *   *Response (200)*: `{ message, request_id }`

### Admin Router (`/api/admin`)
*   `GET /stats`
    *   *Role*: `admin`
    *   *Response (200)*: `{ stats: { donors, hospitals, active_requests... }, activities: [ ... ] }`

---

## 6. Detailed Functional Testing Guide

To test the complete real-time loops on a local computer, open a standard browser window (Window A) and an incognito window (Window B) to simulate two separate users.

### Preparation: Confirm Demo Profiles
The platform includes auto-seeding. If the database is empty, it seeds the following accounts (all have password: `password123`):
*   Donor 1 (O+): `donor@lifelink.com`
*   Donor 2 (O-): `donor2@lifelink.com`
*   Hospital (New York): `hospital@lifelink.com`
*   Admin: `admin@lifelink.com`

### Scenario A: Matching Alert & Donor Accept
1.  In **Window A**, log in as **`hospital@lifelink.com`**.
2.  In **Window B**, log in as **`donor2@lifelink.com`** (O- donor in New York). Make sure the header toggle shows **Active Donor** (green).
3.  In **Window A**, create a request: Blood Group = `O-`, City = `New York`, Urgency = `High`. Click **Broadcast Request**.
4.  **Observe Window B**: Instantly, a red alarm toast pops up saying `"Real-time Emergency Alert"`. A card appears under *Active Emergency Matches* with the hospital name and required blood group.
5.  In **Window B**, click **Accept request**.
6.  **Observe Window A**: The match card instantly shifts state to **accepted** with a green border, revealing the donor's name and contact email (`donor2@lifelink.com`).

### Scenario B: Ethereal Mail Inspection
1.  Submit an emergency broadcast from the Hospital dashboard.
2.  Open your **backend node terminal console**.
3.  Observe the printed preview links:
    ```
    ✉️ [Test Email Preview URL]: https://ethereal.email/message/xxxx-xxxx-xxxx
    ```
4.  Copy and paste the URL into your browser to review the HTML template sent to the donor.

### Scenario C: Blood Group Mismatch
1.  Log in as **`donor@lifelink.com`** (O+ donor in New York) in Window B.
2.  Broadcast a request for **O-** blood in Window A.
3.  **Observe**: No alerts are sent to the donor because O+ donors cannot donate to O- patients.
4.  Broadcast a request for **AB+** blood in Window A.
5.  **Observe**: Alice (O+) receives the alert instantly because AB+ patients can receive O+ blood.

---

## 7. Technical Interview Questions & Design Explanations

### Q1: Why do we write matching logs into a `matches` table instead of managing matches in-memory on the socket server?
*   **Auditability & History**: Real-time notifications must be persistent. If a donor loses internet connection or closes their browser, an in-memory alert list would be lost. Storing the match records in MySQL ensures state is retained, allowing the donor to see and accept requests upon re-logging.
*   **Distributed Scalability**: If the backend is scaled horizontally (multiple node instances behind a load balancer), sockets are distributed across different processes. A database-centric state allows any node to retrieve match histories consistently.

### Q2: How is Node.js designed to handle sending dozens of emails without blocking the client's HTTP response?
*   **Asynchronous Event Loop**: The backend triggers email dispatch without using `await` on the route resolver:
    ```javascript
    sendEmergencyEmail(...).catch(err => console.error(err));
    ```
    Nodemailer's transporter runs operations on Node’s internal thread pool asynchronously. Express responds immediately with `201 Created` to the hospital client, while the mail dispatch handles SMTP handshakes concurrently in the background.

### Q3: How do we prevent SQL Injection when queries involve dynamic inputs like blood groups or city names?
*   **Prepared Statements**: The application utilizes parameter placeholders (`?`) inside `mysql2/promise` calls:
    ```javascript
    await db.query('SELECT * FROM users WHERE city = ?', [city]);
    ```
    This separates the SQL query logic from user-provided values. The database engine pre-compiles the SQL query template and treats the input parameters strictly as data literals, not executable commands.

### Q4: If millions of users register, how would you optimize the matching engine query?
*   **Database Indexing**: Add composite indices to columns involved in matching queries:
    ```sql
    CREATE INDEX idx_matching ON users(role, availability, city, blood_group);
    ```
*   **Geospatial Matching**: Instead of matching by exact city strings, store coordinates (latitude/longitude) in the database and run spatial queries using spatial indices (e.g. `ST_Distance_Sphere` or bounding boxes) to locate donors within a 5-10 mile radius.

### Q5: What security measures prevent one donor from altering another donor's match status?
*   **Token Verification & User Matching**: In `POST /api/requests/match/:matchId/respond`, the endpoint validates the JWT token and appends `req.user.id` to the SQL query:
    ```sql
    UPDATE matches SET status = ? WHERE id = ? AND donor_id = ?
    ```
    This ensures that even if a donor alters the request parameters (passing a different `matchId`), the database update will fail if the match row does not belong to the authenticated user ID extracted from the signature.
