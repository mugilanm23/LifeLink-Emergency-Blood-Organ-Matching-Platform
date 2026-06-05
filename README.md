🩸 LifeLink Network – Emergency Blood & Organ Matching Platform
📌 Overview

LifeLink Network is a real-time healthcare coordination platform that connects hospitals, blood donors, and patients during medical emergencies. It intelligently matches donors based on blood group compatibility, location, availability, and urgency to ensure fast response in critical situations.

🚀 Features

🔐 User Authentication (Login/Register with JWT)
🏥 Hospital dashboard to create emergency blood requests
🧑 Donor dashboard with availability control
🧠 Intelligent donor matching system (blood group + location + availability)
⚡ Real-time notifications using Socket.IO
📊 Request tracking and match history
👥 Role-based access control (Donor / Hospital / Admin)
📡 Live status updates without page refresh

🛠️ Tech Stack

Frontend: React (Vite), CSS
Backend: Node.js, Express.js
Database: MySQL
Real-time: Socket.IO
Auth: JWT, bcrypt

⚙️ Installation & Setup
1. Clone the repository
git clone https://github.com/your-username/lifelink-network.git
2. Navigate to project folder
cd lifelink-network
3. Install dependencies

Frontend:

cd client
npm install

Backend:

cd server
npm install
4. Create .env file (Backend)
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=lifelink

JWT_SECRET=your_secret_key
PORT=5000
5. Run the project

Backend:

npm start

Frontend:

npm run dev
📊 Project Workflow

Hospital creates emergency request
⬇
Backend runs matching engine
⬇
System filters donors (blood group + city + availability)
⬇
Real-time notification sent via Socket.IO
⬇
Donor accepts/rejects request
⬇
Hospital gets live status update

🔐 Security Measures
JWT authentication for secure login
Password hashing using bcrypt
Role-based access control
Environment variables for sensitive data (.env)
Protected API routes
🚧 Challenges Faced
Designing real-time donor matching system
Handling Socket.IO event synchronization
Managing role-based dashboards
Ensuring fast response during emergency requests
✅ Future Improvements
Add GPS-based donor location tracking
AI-based donor prioritization scoring
Mobile app version (React Native)
SMS + WhatsApp notifications
Advanced analytics dashboard
👨‍💻 Author

Mugilan