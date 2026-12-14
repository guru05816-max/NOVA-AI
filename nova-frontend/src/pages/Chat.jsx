import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus, Send, Trash2, Copy, Check, Eraser, MessageSquare, Bot, User,
  Pencil, RefreshCw,
} from 'lucide-react';
import { api } from '../api/client';
import { toast } from '../components/Toast';
import { GlassCard, EmptyState } from '../components/ui';
import Markdown from '../components/Markdown';

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'now';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

function MessageActions({ content }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="msg-actions">
      <button
        className="btn btn-ghost btn-sm"
        onClick={async () => {
          await navigator.clipboard.writeText(content);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? <Check size={13} /> : <Copy size={13} />}
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  );
}

export default function Chat() {
  const [params, setParams] = useSearchParams();
  const activeId = params.get('c') ? Number(params.get('c')) : null;

  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [title, setTitle] = useState('New conversation');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);
  const taRef = useRef(null);

  const refreshList = useCallback(() => {
    api.conversations().then((data) => {
      const list = data.results || data;
      setConversations(list);
    }).catch(() => {});
  }, []);

  useEffect(() => { refreshList(); }, [refreshList]);

  useEffect(() => {
    if (!activeId) { setMessages([]); setTitle('New conversation'); return; }
    api.conversation(activeId).then((c) => {
      setMessages(c.messages || []);
      setTitle(c.title);
    }).catch(() => setMessages([]));
  }, [activeId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  function select(id) { setParams(id ? { c: id } : {}); }

  async function handleNew() {
    const c = await api.createConversation('New conversation');
    refreshList();
    select(c.id);
  }

  async function handleDelete(id) {
    await api.deleteConversation(id);
    if (activeId === id) select(null);
    refreshList();
  }

  async function handleRename() {
    if (!activeId) return;
    const next = window.prompt('Rename conversation', title);
    if (!next || next === title) return;
    try {
      await api.updateConversation(activeId, { title: next.trim() || title });
      setTitle(next.trim());
      refreshList();
      toast('success', 'Conversation renamed');
    } catch (e) {
      toast('error', e.message);
    }
  }

  async function handleRegenerate() {
    if (!activeId || regenerating) return;
    const lastIdx = messages.map((m) => m.role).lastIndexOf('assistant');
    if (lastIdx === -1) return;
    setRegenerating(true);
    try {
      const res = await api.regenerate(activeId);
      setMessages((m) => {
        const copy = [...m];
        // remove old assistant reply and any trailing messages after it
        copy.splice(lastIdx);
        copy.push({ role: 'assistant', content: res.message.content });
        return copy;
      });
    } catch (e) {
      toast('error', e.message);
    } finally {
      setRegenerating(false);
    }
  }

  async function handleClear() {
    if (!activeId || !window.confirm('Clear all messages in this conversation?')) return;
    const fresh = await api.clearConversation(activeId);
    setParams({ c: fresh.id });
    setMessages([]);
    setTitle(fresh.title);
    refreshList();
  }

  async function handleSend(e) {
    e?.preventDefault();
    const prompt = input.trim();
    if (!prompt || loading) return;

    setInput('');
    setError('');
    setLoading(true);
    setMessages((m) => [...m, { role: 'user', content: prompt }]);
    if (taRef.current) taRef.current.style.height = 'auto';

    try {
      // Streaming requires an existing conversation — create one if needed
      let convId = activeId;
      if (!convId) {
        const c = await api.createConversation(prompt.slice(0, 60));
        convId = c.id;
        setParams({ c: convId });
        refreshList();
      }

      // Placeholder assistant bubble that fills in token-by-token
      setMessages((m) => [...m, { role: 'assistant', content: '' }]);
      let receivedToken = false;

      try {
        await api.streamChat(convId, prompt, (chunk) => {
          receivedToken = true;
          setMessages((m) => {
            const copy = [...m];
            const last = copy[copy.length - 1];
            copy[copy.length - 1] = { ...last, content: last.content + chunk };
            return copy;
          });
        });
      } catch (streamErr) {
        if (receivedToken) throw streamErr; // partial reply — don't duplicate
        // No provider / HTTP error → fall back to the regular endpoint
        const res = await api.chat(prompt, convId);
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: 'assistant', content: res.message.content };
          return copy;
        });
      }
      refreshList();
    } catch (err) {
      setError(err.message);
      setMessages((m) => m.slice(0, -1)); // remove the optimistic user msg
    } finally {
      setLoading(false);
    }
  }

  function autoGrow(e) {
    const ta = e.target;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 160) + 'px';
    setInput(ta.value);
  }

  return (
    <div className="chat-layout">
      {/* Conversation history sidebar */}
      <div className="chat-sidebar">
        <button className="btn btn-primary" onClick={handleNew}>
          <Plus size={16} /> New conversation
        </button>
        <div className="chat-history-list">
          {conversations.map((c) => (
            <div
              key={c.id}
              className={`chat-history-item ${c.id === activeId ? 'active' : ''}`}
              onClick={() => select(c.id)}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.title}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                <span className="chi-date">{timeAgo(c.updated_at)}</span>
                <button
                  className="icon-btn danger"
                  style={{ padding: 4 }}
                  onClick={(e) => { e.stopPropagation(); handleDelete(c.id); }}
                  title="Delete"
                >
                  <Trash2 size={13} />
                </button>
              </span>
            </div>
          ))}
          {conversations.length === 0 && (
            <p className="small dim" style={{ padding: '10px 12px' }}>No conversations yet</p>
          )}
        </div>
      </div>

      {/* Chat main */}
      <GlassCard className="chat-main" hover={false}>
        <div className="chat-header">
          <div className="ch-title">
            <MessageSquare size={16} style={{ color: 'var(--purple-soft)' }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</span>
            {activeId && (
              <button className="icon-btn" style={{ padding: 4 }} onClick={handleRename} title="Rename">
                <Pencil size={13} />
              </button>
            )}
          </div>
          <div className="ch-actions">
            <button
              className="btn btn-ghost btn-sm"
              onClick={handleRegenerate}
              disabled={!activeId || regenerating || messages.every((m) => m.role !== 'assistant')}
              title="Regenerate last response"
            >
              <RefreshCw size={14} className={regenerating ? 'spin' : ''} /> Regenerate
            </button>
            <button className="btn btn-ghost btn-sm" onClick={handleClear} disabled={!activeId || messages.length === 0}>
              <Eraser size={14} /> Clear
            </button>
          </div>
        </div>

        <div className="chat-messages">
          {messages.length === 0 && !loading && (
            <EmptyState
              icon={MessageSquare}
              title="Start a conversation"
              hint="Ask NOVA anything — it remembers context within this chat."
            />
          )}

          {messages.map((m, i) => (
            <div key={i} className={`msg ${m.role}`}>
              <div className="msg-avatar">{m.role === 'user' ? <User size={15} /> : <Bot size={15} />}</div>
              <div className="msg-body">
                <div className="msg-name">{m.role === 'user' ? 'You' : 'NOVA'}</div>
                <div className="msg-content">
                  {m.role === 'user' ? (
                    m.content
                  ) : m.content === '' ? (
                    <span className="typing-dots"><span /><span /><span /></span>
                  ) : (
                    <Markdown content={m.content} />
                  )}
                </div>
                {m.role === 'assistant' && <MessageActions content={m.content} />}
              </div>
            </div>
          ))}

          {loading && (
            <div className="msg ai">
              <div className="msg-avatar"><Bot size={15} /></div>
              <div className="msg-body">
                <div className="msg-name">NOVA</div>
                <div className="msg-content"><span className="typing-dots"><span /><span /><span /></span></div>
              </div>
            </div>
          )}
          {error && <div className="notice warn">{error}</div>}
          <div ref={bottomRef} />
        </div>

        <form className="chat-composer" onSubmit={handleSend}>
          <div className="composer-box">
            <textarea
              ref={taRef}
              rows={1}
              value={input}
              onChange={autoGrow}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(e); }
              }}
              placeholder="Message NOVA… (Enter to send, Shift+Enter for newline)"
              disabled={loading}
            />
            <button type="submit" className="send-btn" disabled={loading || !input.trim()}>
              <Send size={17} />
            </button>
          </div>
        </form>
      </GlassCard>
    </div>
  );
}
