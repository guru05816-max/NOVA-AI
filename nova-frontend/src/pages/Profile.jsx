import { useEffect, useState } from 'react';
import { User as UserIcon, Mail, Calendar, Save } from 'lucide-react';
import { api } from '../api/client';
import { GlassCard, PageHeader } from '../components/ui';

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.profile()
      .then((p) => { setProfile(p); setBio(p.bio || ''); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      const updated = await api.updateProfile({ bio });
      setProfile(updated);
      setMsg('Profile saved.');
    } catch (err) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="fade-in"><div className="skeleton" style={{ height: 300, borderRadius: 20 }} /></div>;

  return (
    <div className="fade-in">
      <PageHeader title="Profile" subtitle="Your NOVA AI account details." />

      <div className="profile-head">
        <div className="avatar">{(profile?.username || '?')[0].toUpperCase()}</div>
        <div>
          <h1>{profile?.username || 'User'}</h1>
          <p>{profile?.email || 'No email set'}</p>
        </div>
      </div>

      <div className="profile-grid">
        <GlassCard>
          <div className="card-title"><UserIcon size={17} style={{ color: 'var(--purple-soft)' }} /> Account</div>
          <div className="form-row">
            <label className="field-label">Username</label>
            <input className="input" value={profile?.username || ''} disabled />
          </div>
          <div className="form-row">
            <label className="field-label">Email</label>
            <input className="input" value={profile?.email || ''} disabled />
          </div>
          <div className="form-row" style={{ marginBottom: 0 }}>
            <label className="field-label"><Calendar size={12} style={{ verticalAlign: -1 }} /> Member since</label>
            <input className="input" value={profile?.created_at ? new Date(profile.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : ''} disabled />
          </div>
        </GlassCard>

        <GlassCard>
          <form onSubmit={handleSave}>
            <div className="card-title"><Mail size={17} style={{ color: 'var(--cyan)' }} /> Bio</div>
            <div className="form-row">
              <label className="field-label">About you</label>
              <textarea
                className="textarea"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell NOVA a bit about yourself…"
                maxLength={500}
              />
              <span className="small dim">{bio.length}/500</span>
            </div>
            {msg && <div className={`notice ${msg.includes('saved') ? 'info' : 'warn'} mb-16`}>{msg}</div>}
            <button className="btn btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? 'Saving…' : 'Save profile'}
            </button>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}
