import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import {
  MessageSquare, FileText, Zap, ArrowRight, FileSearch, PenLine,
  Sparkles, Activity,
} from 'lucide-react';
import { api } from '../api/client';
import { GlassCard, StatCard, PageHeader, EmptyState, LoadingBlock } from '../components/ui';

const QUICK_TOOLS = [
  { to: '/chat', icon: MessageSquare, color: 'purple', title: 'AI Chat', desc: 'Ask anything, get smart answers.' },
  { to: '/summarizer', icon: FileSearch, color: 'cyan', title: 'Summarize', desc: 'Turn long docs into key points.' },
  { to: '/resume', icon: FileText, color: 'pink', title: 'Resume Check', desc: 'Score and improve your resume.' },
  { to: '/writing', icon: PenLine, color: 'green', title: 'Write', desc: 'Emails, captions & content fast.' },
];

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// '2026-12-05' → '5 Dec'
function shortDate(iso) {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

// '2026-12-05' → '5 Dec 2026'
function fullDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [provider, setProvider] = useState(null);
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.stats(), api.conversations(), api.provider(), api.profile()])
      .then(([s, convos, prov, prof]) => {
        setStats(s);
        setRecent((convos.results || convos).slice(0, 6));
        setProvider(prov.provider);
        setUser(prof);
      })
      .catch((e) => setError(e.message));
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="fade-in">
      <div className="dash-welcome">
        <PageHeader
          title={`${greeting}${user?.username ? `, ${user.username}` : ''}`}
          subtitle="Here's what's happening in your AI workspace today."
        />
      </div>

      {provider !== null && (
        <div className="mb-16 flex gap-8" style={{ flexWrap: 'wrap' }}>
          <span className={`badge ${provider === 'none' ? 'amber' : 'green'}`}>
            <span className={`provider-dot ${provider === 'none' ? 'off' : ''}`} />
            AI provider: {provider === 'none' ? 'not configured' : provider}
          </span>
          {stats?.usage && (
            <span className="badge cyan">
              <Zap size={12} /> AI requests today: {stats.usage.ai_requests_today}
              {stats.usage.daily_limit > 0 ? ` / ${stats.usage.daily_limit}` : ''}
            </span>
          )}
        </div>
      )}

      {error && <div className="notice warn mb-16">{error}</div>}

      {!stats ? (
        <LoadingBlock rows={4} />
      ) : (
        <>
          <div className="grid grid-4">
            <StatCard icon={MessageSquare} label="Conversations" value={stats.totals.conversations} accent="purple" to="/history" />
            <StatCard icon={FileText} label="Documents analyzed" value={stats.totals.documents} accent="cyan" to="/summarizer" />
            <StatCard icon={Zap} label="Total messages" value={stats.totals.messages} accent="pink" to="/chat" />
            <StatCard icon={Activity} label="This month" value={stats.usage?.messages_this_month ?? stats.activity.reduce((a, b) => a + b.messages, 0)} accent="green" />
          </div>

          <h3 className="section-title">Quick AI tools</h3>
          <div className="quick-tools">
            {QUICK_TOOLS.map((t) => (
              <Link key={t.to} to={t.to} style={{ textDecoration: 'none', color: 'inherit' }}>
                <GlassCard className="quick-tool">
                  <div className={`qt-icon ${t.color}`}><t.icon size={20} /></div>
                  <h3>{t.title}</h3>
                  <p>{t.desc}</p>
                  <span className="qt-link">Open <ArrowRight size={14} /></span>
                </GlassCard>
              </Link>
            ))}
          </div>

          <div className="dash-grid">
            <GlassCard>
              <div className="card-title"><Activity size={17} style={{ color: 'var(--cyan)' }} /> Activity — last 30 days</div>
              {stats.activity.length === 0 ? (
                <EmptyState icon={Activity} title="No activity yet" hint="Send a message in AI Chat to see your activity chart." />
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <AreaChart data={stats.activity}>
                    <defs>
                      <linearGradient id="actGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.5} />
                        <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis
                      dataKey="date"
                      stroke="#6B7488"
                      fontSize={11}
                      tickFormatter={shortDate}
                      interval="preserveStartEnd"
                      minTickGap={40}
                    />
                    <YAxis stroke="#6B7488" fontSize={11} allowDecimals={false} width={30} />
                    <Tooltip
                      labelFormatter={(d) => fullDate(d)}
                      formatter={(v) => [v, 'Messages']}
                      contentStyle={{ background: '#141828', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 13 }}
                      labelStyle={{ color: '#9AA3B5' }}
                    />
                    <Area type="monotone" dataKey="messages" stroke="#8B5CF6" strokeWidth={2} fill="url(#actGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </GlassCard>

            <GlassCard>
              <div className="card-title"><Sparkles size={17} style={{ color: 'var(--purple-soft)' }} /> Recent conversations</div>
              {recent.length === 0 ? (
                <EmptyState icon={MessageSquare} title="Nothing yet" hint="Your recent chats will appear here." />
              ) : (
                <div className="recent-list">
                  {recent.map((c) => (
                    <Link key={c.id} to={`/chat?c=${c.id}`} className="recent-item" style={{ textDecoration: 'none', color: 'inherit' }}>
                      <div className="ri-icon"><MessageSquare size={17} /></div>
                      <div className="ri-body">
                        <strong>{c.title}</strong>
                        <span>Updated {timeAgo(c.updated_at)}</span>
                      </div>
                      <span className="ri-count">Open</span>
                    </Link>
                  ))}
                </div>
              )}
            </GlassCard>
          </div>
        </>
      )}
    </div>
  );
}
