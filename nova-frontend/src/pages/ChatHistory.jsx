import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Search, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { GlassCard, PageHeader, EmptyState, LoadingBlock } from '../components/ui';

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export default function ChatHistory() {
  const [conversations, setConversations] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function refresh(term = '') {
    try {
      const data = await api.conversations(term);
      setConversations(data.results || data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => refresh(query.trim()), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  useEffect(() => { refresh(); }, []); // initial load

  async function handleDelete(id, e) {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm('Delete this conversation?')) return;
    await api.deleteConversation(id);
    refresh(query.trim());
  }

  const filtered = conversations; // server-side search already applied

  return (
    <div className="fade-in">
      <PageHeader
        title="Chat History"
        subtitle={`${conversations.length} conversation${conversations.length === 1 ? '' : 's'} stored`}
        actions={
          <div style={{ position: 'relative', minWidth: 260 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input className="input" style={{ paddingLeft: 38 }} placeholder="Search conversations…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        }
      />

      {error && <div className="notice warn mb-16">{error}</div>}

      {loading ? (
        <LoadingBlock rows={5} />
      ) : filtered.length === 0 ? (
        <GlassCard><EmptyState icon={MessageSquare} title="No conversations" hint={query ? 'Try a different search.' : 'Start chatting in AI Chat to build your history.'} /></GlassCard>
      ) : (
        <div className="prompt-grid" style={{ gridTemplateColumns: '1fr' }}>
          <GlassCard style={{ padding: '8px 20px' }}>
            {filtered.map((c) => (
              <Link
                key={c.id}
                to={`/chat?c=${c.id}`}
                className="recent-item"
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                <div className="ri-icon"><MessageSquare size={16} /></div>
                <div className="ri-body">
                  <strong>{c.title}</strong>
                  <span>Created {new Date(c.created_at).toLocaleDateString()} · Updated {timeAgo(c.updated_at)}</span>
                </div>
                <button className="icon-btn danger" onClick={(e) => handleDelete(c.id, e)} title="Delete">
                  <Trash2 size={15} />
                </button>
              </Link>
            ))}
          </GlassCard>
        </div>
      )}
    </div>
  );
}
