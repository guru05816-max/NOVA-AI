import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Sparkles, LayoutDashboard, MessageSquare, FileSearch, FileText,
  PenLine, BookOpen, History, FolderOpen, User, Settings, LogOut, Menu, X,
} from 'lucide-react';
import { api, logout } from '../api/client';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/chat', label: 'AI Chat', icon: MessageSquare },
  { to: '/summarizer', label: 'Doc Summarizer', icon: FileSearch },
  { to: '/documents', label: 'Documents', icon: FolderOpen },
  { to: '/resume', label: 'Resume Analyzer', icon: FileText },
  { to: '/writing', label: 'Writing Assistant', icon: PenLine },
  { to: '/prompts', label: 'Prompt Library', icon: BookOpen },
  { to: '/history', label: 'Chat History', icon: History },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function SidebarContent({ user, onNavigate, onLogout }) {
  return (
    <>
      <div className="brand">
        <div className="brand-dot"><Sparkles size={18} /></div>
        NOVA<span className="brand-ai">AI</span>
      </div>

      <nav className="nav">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <Icon size={18} /> {label}
          </NavLink>
        ))}
      </nav>

      <div
        className="sidebar-footer"
        onClick={() => { onLogout(); }}
        title="Sign out"
        style={{ cursor: 'pointer' }}
      >
        <div className="avatar">{(user?.username || '?')[0].toUpperCase()}</div>
        <div className="who">
          <strong>{user?.username || 'User'}</strong>
          <span>Sign out</span>
        </div>
        <LogOut size={16} />
      </div>
    </>
  );
}

export default function AppShell() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    api.profile().then((p) => setUser(p)).catch(() => navigate('/login'));
  }, [navigate]);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="app-shell">
      {/* Desktop sidebar */}
      <aside className="sidebar">
        <SidebarContent user={user} onLogout={handleLogout} />
      </aside>

      {/* Mobile drawer */}
      <div
        className={`drawer-overlay ${drawerOpen ? 'open' : ''}`}
        onClick={() => setDrawerOpen(false)}
      />
      <aside className={`drawer ${drawerOpen ? 'open' : ''}`}>
        <div style={{ padding: '16px', display: 'flex', justifyContent: 'flex-end' }}>
          <button className="icon-btn" onClick={() => setDrawerOpen(false)}><X size={20} /></button>
        </div>
        <SidebarContent
          user={user}
          onNavigate={() => setDrawerOpen(false)}
          onLogout={handleLogout}
        />
      </aside>

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <div className="mobile-bar">
          <div className="brand" style={{ fontSize: 18 }}>
            <div className="brand-dot" style={{ width: 28, height: 28 }}><Sparkles size={15} /></div>
            NOVA<span className="brand-ai">AI</span>
          </div>
          <button className="icon-btn" onClick={() => setDrawerOpen(true)}>
            <Menu size={22} />
          </button>
        </div>
        <main className="main fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
