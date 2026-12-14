import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cpu, Bell, Palette, ShieldCheck, LogOut, CheckCircle2 } from 'lucide-react';
import { api, logout } from '../api/client';
import { applyTheme, getTheme } from '../utils/theme';
import { GlassCard, PageHeader } from '../components/ui';

function Toggle({ on, onChange }) {
  return <button className={`toggle ${on ? 'on' : ''}`} onClick={() => onChange(!on)} aria-label="toggle" />;
}

export default function Settings() {
  const navigate = useNavigate();
  const [provider, setProvider] = useState('…');
  const [theme, setTheme] = useState(getTheme());
  const [toggles, setToggles] = useState({
    notifications: true,
    compactMode: false,
    markdownPreview: true,
  });

  useEffect(() => {
    api.provider().then((p) => setProvider(p.provider)).catch(() => setProvider('unknown'));
  }, []);

  function setToggle(key) {
    return (v) => {
      setToggles((t) => ({ ...t, [key]: v }));
      try { localStorage.setItem(`nova_setting_${key}`, JSON.stringify(v)); } catch {}
    };
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="fade-in">
      <PageHeader title="Settings" subtitle="Workspace preferences and account controls." />

      <div style={{ maxWidth: 860 }}>
        <GlassCard>
          <div className="card-title"><Cpu size={17} style={{ color: 'var(--cyan)' }} /> AI Provider</div>
          <div className="settings-row">
            <div>
              <h4>Active provider</h4>
              <p>
                {provider === 'none'
                  ? 'No API key configured — chat returns placeholder responses.'
                  : `Connected to ${provider}.`}
              </p>
            </div>
            <span className={`badge ${provider === 'none' ? 'amber' : 'green'}`}>
              {provider === '…' ? 'checking…' : provider}
            </span>
          </div>
          <div className="settings-row">
            <div>
              <h4>API keys</h4>
              <p>Set GEMINI_API_KEY or ANTHROPIC_API_KEY on the backend environment. Keys are never stored in the frontend.</p>
            </div>
            <CheckCircle2 size={18} style={{ color: 'var(--text-faint)' }} />
          </div>
        </GlassCard>

        <GlassCard className="mt-16">
          <div className="card-title"><Bell size={17} style={{ color: 'var(--purple-soft)' }} /> Preferences</div>
          <div className="settings-row">
            <div><h4>Notifications</h4><p>Get notified about new AI responses</p></div>
            <Toggle on={toggles.notifications} onChange={setToggle('notifications')} />
          </div>
          <div className="settings-row">
            <div><h4>Markdown preview</h4><p>Render formatted responses in chat</p></div>
            <Toggle on={toggles.markdownPreview} onChange={setToggle('markdownPreview')} />
          </div>
          <div className="settings-row">
            <div><h4>Compact mode</h4><p>Denser lists and cards</p></div>
            <Toggle on={toggles.compactMode} onChange={setToggle('compactMode')} />
          </div>
        </GlassCard>

        <GlassCard className="mt-16">
          <div className="card-title"><Palette size={17} style={{ color: 'var(--pink)' }} /> Appearance</div>
          <div className="settings-row">
            <div><h4>Theme</h4><p>Switch between dark and light mode</p></div>
            <button
              className={`toggle ${theme === 'light' ? 'on' : ''}`}
              onClick={() => {
                const next = theme === 'dark' ? 'light' : 'dark';
                applyTheme(next);
                setTheme(next);
              }}
              aria-label="Toggle theme"
            />
          </div>
        </GlassCard>

        <GlassCard className="mt-16">
          <div className="card-title"><ShieldCheck size={17} style={{ color: 'var(--green)' }} /> Account</div>
          <div className="settings-row">
            <div><h4>Sign out</h4><p>End your session on this device</p></div>
            <button className="btn btn-danger btn-sm" onClick={handleLogout}>
              <LogOut size={14} /> Sign out
            </button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
