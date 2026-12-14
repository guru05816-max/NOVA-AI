import { useState } from 'react';
import { Check, Copy, Inbox } from 'lucide-react';

export function GlassCard({ hover = true, className = '', children, ...rest }) {
  return (
    <div className={`glass ${hover ? 'glass-hover' : ''} ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, accent = 'purple', to }) {
  const inner = (
    <GlassCard hover className="stat-card">
      <div className={`stat-icon ${accent}`}><Icon size={22} /></div>
      <div>
        <div className="stat-value">{value ?? '—'}</div>
        <div className="stat-label">{label}</div>
      </div>
    </GlassCard>
  );
  return to ? <a href={to} style={{ textDecoration: 'none', color: 'inherit' }}>{inner}</a> : inner;
}

export function EmptyState({ icon: Icon = Inbox, title, hint, action }) {
  return (
    <div className="empty-state">
      <Icon size={40} strokeWidth={1.5} />
      <h3>{title}</h3>
      {hint && <p style={{ fontSize: 13 }}>{hint}</p>}
      {action}
    </div>
  );
}

export function LoadingBlock({ rows = 3 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton" style={{ height: 72, borderRadius: 14 }} />
      ))}
    </div>
  );
}

export function CopyButton({ text, label = 'Copy' }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="btn btn-ghost btn-sm"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
      {copied ? 'Copied' : label}
    </button>
  );
}
