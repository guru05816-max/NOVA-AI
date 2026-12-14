import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Sparkles, UserPlus } from 'lucide-react';
import { GlassCard } from '../components/ui';
import { api, login } from '../api/client';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  function set(k) {
    return (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await api.register({ username: form.username, email: form.email, password: form.password });
      setSuccess('Account created! Signing you in…');
      login(form.username, form.password);
      await api.verifyLogin();
      setTimeout(() => navigate('/dashboard'), 900);
    } catch (err) {
      setError(err.message);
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
          {success && <div className="auth-success">{success}</div>}
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label className="field-label">Username</label>
            <input className="input" value={form.username} onChange={set('username')} placeholder="Choose a username" autoFocus required />
          </div>
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label className="field-label">Email</label>
            <input className="input" type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" />
          </div>
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label className="field-label">Password</label>
            <input className="input" type="password" value={form.password} onChange={set('password')} placeholder="Min. 6 characters" required />
          </div>
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label className="field-label">Confirm password</label>
            <input className="input" type="password" value={form.confirm} onChange={set('confirm')} placeholder="Repeat password" required />
          </div>
          <button className="btn btn-primary" disabled={loading}>
            <UserPlus size={16} /> {loading ? 'Creating…' : 'Create account'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </GlassCard>
    </div>
  );
}
