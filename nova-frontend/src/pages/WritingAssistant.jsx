import { useState } from 'react';
import {
  Mail, FileText, Camera, MessageSquareText, Sparkles, Copy, Check,
} from 'lucide-react';
import { api } from '../api/client';
import { GlassCard, PageHeader } from '../components/ui';
import Markdown from '../components/Markdown';

const MODES = [
  {
    id: 'email', icon: Mail, label: 'Email Writer', desc: 'Professional emails',
    fields: [
      { key: 'purpose', label: 'Purpose', placeholder: 'e.g. Request a deadline extension' },
      { key: 'recipient', label: 'Recipient', placeholder: 'e.g. My manager' },
      { key: 'tone', label: 'Tone', type: 'select', options: ['Professional', 'Friendly', 'Formal', 'Apologetic'] },
    ],
  },
  {
    id: 'content', icon: FileText, label: 'Content Writer', desc: 'Articles & posts',
    fields: [
      { key: 'topic', label: 'Topic', placeholder: 'e.g. Benefits of remote work' },
      { key: 'audience', label: 'Audience', placeholder: 'e.g. Startup founders' },
      { key: 'length', label: 'Length', type: 'select', options: ['Short (300 words)', 'Medium (800 words)', 'Long (1500 words)'] },
    ],
  },
  {
    id: 'caption', icon: Camera, label: 'Caption Generator', desc: 'Social captions',
    fields: [
      { key: 'topic', label: 'Post topic', placeholder: 'e.g. New product launch' },
      { key: 'platform', label: 'Platform', type: 'select', options: ['Instagram', 'Twitter/X', 'LinkedIn', 'TikTok'] },
      { key: 'vibe', label: 'Vibe', type: 'select', options: ['Playful', 'Professional', 'Inspiring', 'Bold'] },
    ],
  },
  {
    id: 'message', icon: MessageSquareText, label: 'Message Writer', desc: 'Texts & DMs',
    fields: [
      { key: 'situation', label: 'Situation', placeholder: 'e.g. Rescheduling a meetup' },
      { key: 'relationship', label: 'Relationship', type: 'select', options: ['Friend', 'Colleague', 'Family', 'Client', 'Stranger'] },
      { key: 'mood', label: 'Mood', type: 'select', options: ['Casual', 'Apologetic', 'Excited', 'Serious'] },
    ],
  },
];

export default function WritingAssistant() {
  const [modeId, setModeId] = useState('email');
  const [fields, setFields] = useState({});
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const mode = MODES.find((m) => m.id === modeId);

  function switchMode(id) {
    setModeId(id);
    setFields({});
    setOutput('');
    setError('');
  }

  async function handleGenerate() {
    setLoading(true);
    setError('');
    try {
      const res = await api.write(modeId, fields);
      setOutput(res.text);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fade-in">
      <PageHeader
        title="AI Writing Assistant"
        subtitle="Generate polished emails, content, captions, and messages."
      />

      <div className="write-modes">
        {MODES.map((m) => (
          <button
            key={m.id}
            className={`write-mode ${modeId === m.id ? 'active' : ''}`}
            onClick={() => switchMode(m.id)}
          >
            <m.icon size={22} />
            <span>{m.label}</span>
            <small>{m.desc}</small>
          </button>
        ))}
      </div>

      <div className="tools-grid single">
        <GlassCard>
          <div className="card-title"><mode.icon size={17} style={{ color: 'var(--purple-soft)' }} /> {mode.label} inputs</div>
          {mode.fields.map((f) => (
            <div className="form-row" key={f.key}>
              <label className="field-label">{f.label}</label>
              {f.type === 'select' ? (
                <select className="input" value={fields[f.key] || ''} onChange={(e) => setFields((s) => ({ ...s, [f.key]: e.target.value }))}>
                  <option value="">Select…</option>
                  {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              ) : (
                <input className="input" value={fields[f.key] || ''} onChange={(e) => setFields((s) => ({ ...s, [f.key]: e.target.value }))} placeholder={f.placeholder} />
              )}
            </div>
          ))}
          <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleGenerate} disabled={loading}>
            <Sparkles size={16} /> {loading ? 'Generating…' : 'Generate'}
          </button>
          {error && <div className="notice warn mt-16">{error}</div>}
        </GlassCard>

        <GlassCard>
          <div className="flex-between mb-16">
            <div className="card-title" style={{ marginBottom: 0 }}>
              <Sparkles size={17} style={{ color: 'var(--cyan)' }} /> Output
            </div>
            {output && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={async () => {
                  await navigator.clipboard.writeText(output);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            )}
          </div>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[85, 60, 90, 70].map((w, i) => (
                <div key={i} className="skeleton" style={{ height: 16, width: `${w}%` }} />
              ))}
            </div>
          ) : output ? (
            <div className="output-area"><Markdown content={output} /></div>
          ) : (
            <div className="empty-state" style={{ padding: '60px 20px' }}>
              <mode.icon size={40} strokeWidth={1.5} />
              <h3>Your generated content appears here</h3>
              <p className="small">Fill in the fields and click Generate.</p>
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
