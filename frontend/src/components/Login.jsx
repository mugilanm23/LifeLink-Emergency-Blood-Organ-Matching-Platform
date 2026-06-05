import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Activity, AlertCircle } from 'lucide-react';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!formData.email || !formData.password) {
      setError('Please fill in all fields.');
      setLoading(false);
      return;
    }

    try {
      await login(formData.email, formData.password);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card glass-card">
        <div className="auth-header">
          <div className="auth-logo">
            <Activity className="auth-logo-icon" size={32} />
          </div>
          <h2>Welcome Back</h2>
          <p className="auth-subtitle">Log in to check matches or request emergency assistance.</p>
        </div>

        {error && (
          <div className="error-alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              className="form-control"
              placeholder="name@example.com"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              className="form-control"
              placeholder="••••••••"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Log In'}
          </button>
        </form>

        <div className="auth-wrapper-demo-credentials">
          <p>Demo Logins (Create your own, or test standard patterns):</p>
          <ul>
            <li>Donor: <code>donor@lifelink.com</code> / <code>password123</code></li>
            <li>Hospital: <code>hospital@lifelink.com</code> / <code>password123</code></li>
          </ul>
        </div>

        <div className="auth-footer">
          <span>Don't have an account yet? </span>
          <Link to="/register" className="auth-link">
            Register here
          </Link>
        </div>
      </div>

      <style>{`
        .auth-wrapper {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: calc(100vh - 120px);
          padding: 2rem 1rem;
        }
        .auth-card {
          width: 100%;
          max-width: 450px;
          padding: 2.5rem;
          border-radius: 20px;
        }
        .auth-header {
          text-align: center;
          margin-bottom: 2rem;
        }
        .auth-logo {
          background: var(--primary-red-dim);
          border: 1px solid var(--primary-red-glow);
          width: 60px;
          height: 60px;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 1.25rem;
        }
        .auth-logo-icon {
          color: var(--primary-red);
          animation: pulse-glow-logo 2s infinite;
        }
        .auth-subtitle {
          color: var(--text-muted);
          font-size: 0.9rem;
          margin-top: 0.5rem;
        }
        .auth-form {
          margin-top: 1.5rem;
        }
        .error-alert {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          background-color: var(--color-error-dim);
          color: var(--color-error);
          border: 1px solid rgba(239, 68, 68, 0.2);
          padding: 0.75rem 1rem;
          border-radius: 8px;
          font-size: 0.85rem;
          margin-bottom: 1.5rem;
        }
        .btn-block {
          width: 100%;
          margin-top: 1.5rem;
          padding: 0.85rem;
        }
        .auth-wrapper-demo-credentials {
          margin-top: 1.5rem;
          background: rgba(255, 255, 255, 0.02);
          border: 1px dashed var(--border-light);
          padding: 0.75rem 1rem;
          border-radius: 8px;
          font-size: 0.75rem;
          color: var(--text-muted);
        }
        .auth-wrapper-demo-credentials p {
          font-weight: 600;
          margin-bottom: 0.25rem;
        }
        .auth-wrapper-demo-credentials ul {
          padding-left: 1rem;
        }
        .auth-wrapper-demo-credentials code {
          color: var(--primary-red-hover);
        }
        .auth-footer {
          text-align: center;
          margin-top: 1.5rem;
          font-size: 0.875rem;
          color: var(--text-muted);
        }
        .auth-link {
          color: var(--primary-red);
          font-weight: 600;
        }
        .auth-link:hover {
          color: var(--primary-red-hover);
          text-decoration: underline;
        }
        @keyframes pulse-glow-logo {
          0% { filter: drop-shadow(0 0 0 rgba(229, 9, 20, 0)); }
          50% { filter: drop-shadow(0 0 8px rgba(229, 9, 20, 0.7)); }
          100% { filter: drop-shadow(0 0 0 rgba(229, 9, 20, 0)); }
        }
      `}</style>
    </div>
  );
};

export default Login;
