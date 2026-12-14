import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Sparkles, LogIn } from 'lucide-react';
import { GlassCard } from '../components/ui';
import { api, login, isLoggedIn } from '../api/client';

export default function Login() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isLoggedIn()) navigate('/dashboard', { replace: true });

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    login(username, password);
    try {
      await api.verifyLogin();
      navigate('/dashboard');
    } catch {
      setError('Invalid username or password.');
      sessionStorage.removeItem('nova_auth');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-screen">
      <Link to="/" className="auth-back"><ArrowLeft size={16} /> Back</Link>
      <GlassCard className="auth-card" hover={false}>
        <div className="auth-logo">
          <div className="brand-dot"><Sparkles size={19} /></div>
          NOVA<span className="ai">AI</span>
        </div>
        <p className="auth-tagline">THINK SMARTER. CREATE FASTER.</p>

        <form onSubmit={handleSubmit}>
          {error && <div className="auth-error">{error}</div>}
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label className="field-label">Username</label>
            <input className="input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Enter your username" autoFocus required />
          </div>
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label className="field-label">Password</label>
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required />
          </div>
          <button className="btn btn-primary" disabled={loading}>
            <LogIn size={16} /> {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="auth-switch">
          New to NOVA? <Link to="/register">Create an account</Link>
        </p>
      </GlassCard>
    </div>
  );
}
