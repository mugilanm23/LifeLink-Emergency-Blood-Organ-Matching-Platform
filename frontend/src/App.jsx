import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Login from './components/Login';
import Register from './components/Register';
import DashboardDonor from './components/DashboardDonor';
import DashboardHospital from './components/DashboardHospital';
import DashboardAdmin from './components/DashboardAdmin';

// Guard for routes requiring login
const ProtectedRoute = ({ children }) => {
  const { token, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="app-loading-screen">
        <div className="spinner"></div>
        <p>Verifying secure session...</p>
        <style>{`
          .app-loading-screen {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: calc(100vh - 80px);
            gap: 1rem;
            color: var(--text-muted);
          }
          .spinner {
            border: 3px solid rgba(255,255,255,0.05);
            width: 40px;
            height: 40px;
            border-radius: 50%;
            border-left-color: var(--primary-red);
            animation: spin 1s linear infinite;
          }
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }
  
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
};

// Guard for login/register pages (redirect to dashboard if already authenticated)
const PublicRoute = ({ children }) => {
  const { token, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="app-loading-screen">
        <div className="spinner"></div>
      </div>
    );
  }
  
  if (token) {
    return <Navigate to="/" replace />;
  }
  
  return children;
};

// Route component to dispatch users to correct dashboard
const DashboardDispatcher = () => {
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="app-loading-screen">
        <div className="spinner"></div>
        <p>Retrieving user context...</p>
      </div>
    );
  }

  if (user.role === 'donor') {
    return <DashboardDonor />;
  }
  
  if (user.role === 'hospital') {
    return <DashboardHospital />;
  }
  
  if (user.role === 'admin') {
    return <DashboardAdmin />;
  }

  return (
    <div className="glass-card error-alert">
      <h4>System Access Error</h4>
      <p>Your user profile contains an unrecognized role structure: "{user.role}". Please register a new user profile.</p>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="app-container">
          <Navbar />
          <main className="main-content">
            <Routes>
              {/* Home - Dispatches Dashboard depending on user role */}
              <Route 
                path="/" 
                element={
                  <ProtectedRoute>
                    <DashboardDispatcher />
                  </ProtectedRoute>
                } 
              />
              
              {/* Authentication Routes */}
              <Route 
                path="/login" 
                element={
                  <PublicRoute>
                    <Login />
                  </PublicRoute>
                } 
              />
              
              <Route 
                path="/register" 
                element={
                  <PublicRoute>
                    <Register />
                  </PublicRoute>
                } 
              />
              
              {/* Fallback to home */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
