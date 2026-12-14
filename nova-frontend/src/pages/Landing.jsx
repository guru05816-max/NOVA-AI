import { Link } from 'react-router-dom';
import {
  Sparkles, ArrowRight, MessageSquare, FileSearch, PenLine,
  BarChart3, Zap, Shield,
} from 'lucide-react';
import { GlassCard } from '../components/ui';

const FEATURES = [
  { icon: MessageSquare, title: 'AI Chat Workspace', desc: 'Conversational AI with full history, markdown rendering, and copy-to-clipboard.' },
  { icon: FileSearch, title: 'Document Intelligence', desc: 'Upload PDFs and text files, then get AI-powered summaries and insights.' },
  { icon: PenLine, title: 'Writing Studio', desc: 'Emails, content, captions, and professional messages — generated in seconds.' },
  { icon: BarChart3, title: 'Analytics Dashboard', desc: 'Track conversations, documents, and AI usage with live charts.' },
  { icon: Zap, title: 'Prompt Library', desc: 'Hundreds of curated prompts across productivity, coding, business, and creative work.' },
  { icon: Shield, title: 'Private by Design', desc: 'Your conversations and documents stay yours. Clean, secure architecture.' },
];

export default function Landing() {
  return (
    <div className="landing">
      <nav className="landing-nav">
        <div className="brand">
          <div className="brand-dot"><Sparkles size={18} /></div>
          NOVA<span className="brand-ai">AI</span>
        </div>
        <div className="landing-nav-links">
          <a href="#features">Features</a>
          <Link to="/login" className="btn btn-ghost btn-sm">Sign in</Link>
          <Link to="/register" className="btn btn-primary btn-sm">Get started</Link>
        </div>
      </nav>

      <header className="hero">
        <div className="badge badge cyan hero-badge">New · AI Document Tools</div>
        <h1>
          THINK SMARTER.<br />
          <span className="grad-text">CREATE FASTER.</span>
        </h1>
        <p className="hero-sub">
          NOVA AI is your intelligent workspace — chat with AI, summarize documents,
          analyze resumes, and write better content, all in one premium studio.
        </p>
        <div className="hero-cta">
          <Link to="/register" className="btn btn-primary">
            Start creating free <ArrowRight size={18} />
          </Link>
          <Link to="/login" className="btn btn-ghost">Sign in</Link>
        </div>

        <div className="hero-preview">
          <div className="preview-card">
            <div className="preview-bar">
              <span className="preview-dot" style={{ background: '#F87171' }} />
              <span className="preview-dot" style={{ background: '#FBBF24' }} />
              <span className="preview-dot" style={{ background: '#34D399' }} />
            </div>
            <div className="preview-body">
              <div className="preview-side">
                <div className="preview-line" />
                <div className="preview-line short" />
                <div className="preview-line" />
                <div className="preview-line short" />
              </div>
              <div className="preview-main">
                <div className="preview-msg ai">Can you summarize this report for me?</div>
                <div className="preview-msg user">Here is the key finding…</div>
                <div className="preview-msg ai">## Summary
• Revenue grew **12%** quarter over quarter
• Top driver: enterprise segment
• Risk: churn in SMB tier</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <section className="features" id="features">
        <h2>Everything you need to <span className="grad-text">work smarter</span></h2>
        <p className="sub">One workspace. Six powerful AI tools. Zero friction.</p>
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <GlassCard key={f.title} className="feature-card">
              <div className="f-icon"><f.icon size={22} /></div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </GlassCard>
          ))}
        </div>
      </section>

      <section className="cta-band">
        <h2>Ready to think smarter?</h2>
        <p>Create your free account and start building in minutes.</p>
        <Link to="/register" className="btn btn-primary" style={{ padding: '15px 36px', fontSize: 15 }}>
          Get started now <ArrowRight size={18} />
        </Link>
      </section>

      <footer className="landing-footer">
        NOVA AI — THINK SMARTER. CREATE FASTER. · Built with React & Django
      </footer>
    </div>
  );
}
