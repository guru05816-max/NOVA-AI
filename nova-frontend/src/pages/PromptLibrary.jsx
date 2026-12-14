import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Zap, PenLine, Code2, GraduationCap, Briefcase, Palette,
  Search, MessageSquarePlus, Heart, Star,
} from 'lucide-react';
import { PROMPT_CATEGORIES } from '../data/prompts';
import { GlassCard, PageHeader, CopyButton, EmptyState } from '../components/ui';
import { api } from '../api/client';
import { toast } from '../components/Toast';

const ICONS = { Zap, PenLine, Code2, GraduationCap, Briefcase, Palette };

export default function PromptLibrary() {
  const [query, setQuery] = useState('');
  const [favorites, setFavorites] = useState([]);
  const [showFavs, setShowFavs] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api.favorites().then((data) => setFavorites(data.results || data)).catch(() => {});
  }, []);

  const q = query.toLowerCase();
  const filtered = PROMPT_CATEGORIES.map((cat) => ({
    ...cat,
    prompts: cat.prompts.filter(
      (p) => p.title.toLowerCase().includes(q) || p.prompt.toLowerCase().includes(q)
    ),
  })).filter((cat) => cat.prompts.length > 0);

  const favSet = new Set(favorites.map((f) => f.prompt));
  const favPrompts = favorites.filter(
    (f) => !q || f.title.toLowerCase().includes(q) || f.prompt.toLowerCase().includes(q)
  );

  async function toggleFavorite(p, catName) {
    const existing = favorites.find((f) => f.prompt === p.prompt);
    try {
      if (existing) {
        await api.deleteFavorite(existing.id);
        setFavorites((list) => list.filter((f) => f.id !== existing.id));
        toast('info', 'Removed from favorites');
      } else {
        const created = await api.addFavorite({
          title: p.title, prompt: p.prompt, category: catName,
        });
        setFavorites((list) => [created, ...list]);
        toast('success', 'Saved to favorites');
      }
    } catch (e) {
      toast('error', e.message);
    }
  }

  async function openInChat(promptText, title) {
    try {
      const c = await api.createConversation(title.slice(0, 60));
      await api.addMessage(c.id, 'user', promptText);
      navigate(`/chat?c=${c.id}`);
    } catch {
      navigate('/chat');
    }
  }

  function PromptCard({ p, catName }) {
    const isFav = favSet.has(p.prompt);
    return (
      <div className="prompt-item" onClick={() => openInChat(p.prompt, p.title)} title="Open in chat">
        <div className="flex-between">
          <strong>{p.title}</strong>
          <button
            className="icon-btn"
            style={{ padding: 4, color: isFav ? 'var(--pink)' : undefined }}
            onClick={(e) => { e.stopPropagation(); toggleFavorite(p, catName); }}
            title={isFav ? 'Remove favorite' : 'Save favorite'}
          >
            <Heart size={15} fill={isFav ? 'currentColor' : 'none'} />
          </button>
        </div>
        <span>{p.prompt}</span>
        <div style={{ display: 'flex', gap: 6, marginTop: 8 }} onClick={(e) => e.stopPropagation()}>
          <CopyButton text={p.prompt} label="Copy" />
          <button className="btn btn-ghost btn-sm" onClick={() => openInChat(p.prompt, p.title)}>
            <MessageSquarePlus size={13} /> Chat
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <PageHeader
        title="Prompt Library"
        subtitle="Curated prompts to supercharge your workflow. Save favorites for quick access."
        actions={
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button
              className={`btn btn-sm ${showFavs ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setShowFavs(!showFavs)}
            >
              <Star size={14} /> Favorites ({favorites.length})
            </button>
            <div style={{ position: 'relative', minWidth: 240 }}>
              <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
              <input
                className="input"
                style={{ paddingLeft: 38 }}
                placeholder="Search prompts…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
        }
      />

      {showFavs ? (
        <GlassCard>
          <div className="card-title"><Star size={17} style={{ color: 'var(--amber)' }} /> Your favorites</div>
          {favPrompts.length === 0 ? (
            <EmptyState icon={Heart} title="No favorites yet" hint="Tap the heart on any prompt to save it here." />
          ) : (
            <div>
              {favPrompts.map((f) => (
                <div key={f.id} className="prompt-item" onClick={() => openInChat(f.prompt, f.title)}>
                  <div className="flex-between">
                    <strong>{f.title}</strong>
                    <span className="badge cyan">{f.category || 'Saved'}</span>
                  </div>
                  <span>{f.prompt}</span>
                  <div style={{ display: 'flex', gap: 6, marginTop: 8 }} onClick={(e) => e.stopPropagation()}>
                    <CopyButton text={f.prompt} label="Copy" />
                    <button className="btn btn-ghost btn-sm" onClick={() => toggleFavorite({ prompt: f.prompt, title: f.title }, f.category)}>
                      <Heart size={13} /> Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      ) : (
        <>
          {filtered.length === 0 && (
            <GlassCard><EmptyState icon={Search} title="No prompts found" hint="Try a different search term." /></GlassCard>
          )}
          <div className="prompt-grid">
            {filtered.map((cat) => {
              const Icon = ICONS[cat.icon] || Zap;
              return (
                <GlassCard key={cat.id} className="prompt-cat">
                  <div className="pc-icon"><Icon size={19} /></div>
                  <h3>{cat.name}</h3>
                  {cat.prompts.map((p, i) => (
                    <PromptCard key={i} p={p} catName={cat.name} />
                  ))}
                </GlassCard>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
