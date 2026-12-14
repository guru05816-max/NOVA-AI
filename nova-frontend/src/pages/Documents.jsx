import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText, Trash2, FileSearch, ChevronDown, ChevronUp, UploadCloud,
} from 'lucide-react';
import { api } from '../api/client';
import { toast } from '../components/Toast';
import { GlassCard, PageHeader, EmptyState, LoadingBlock } from '../components/ui';

const STATUS_BADGE = {
  pending: 'badge amber',
  processing: 'badge cyan',
  completed: 'badge green',
  failed: 'badge',
};

function fmtSize(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Documents() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);

  async function refresh() {
    try {
      const data = await api.documents();
      setDocs(data.results || data);
    } catch (e) {
      toast('error', e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, []);

  async function handleDelete(doc) {
    if (!window.confirm(`Delete "${doc.title}"?`)) return;
    try {
      await api.deleteDocument(doc.id);
      setDocs((d) => d.filter((x) => x.id !== doc.id));
      toast('success', 'Document deleted');
    } catch (e) {
      toast('error', e.message);
    }
  }

  async function handleSummarize(doc) {
    try {
      const updated = await api.summarizeDocument(doc.id);
      setDocs((d) => d.map((x) => (x.id === doc.id ? updated : x)));
      setExpanded(doc.id);
      toast('success', 'Summary generated');
    } catch (e) {
      toast('error', e.message);
    }
  }

  return (
    <div className="fade-in">
      <PageHeader
        title="Document Workspace"
        subtitle="All your uploaded files, summaries, and processing status."
        actions={
          <Link to="/summarizer" className="btn btn-primary btn-sm">
            <UploadCloud size={15} /> Upload new
          </Link>
        }
      />

      {loading ? (
        <LoadingBlock rows={4} />
      ) : docs.length === 0 ? (
        <GlassCard>
          <EmptyState
            icon={FileText}
            title="No documents yet"
            hint="Upload a PDF or TXT file to get AI summaries."
            action={<Link to="/summarizer" className="btn btn-primary btn-sm mt-16">Go to Summarizer</Link>}
          />
        </GlassCard>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {docs.map((doc) => (
            <GlassCard key={doc.id} style={{ padding: '18px 22px' }}>
              <div className="flex-between" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
                  <div className="ri-icon" style={{ width: 40, height: 40 }}>
                    <FileText size={18} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ display: 'block', fontSize: 14 }}>{doc.title}</strong>
                    <span className="small dim">
                      {fmtSize(doc.file_size)} · {doc.file_type || 'file'} · {new Date(doc.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className={STATUS_BADGE[doc.status] || 'badge'}>{doc.status}</span>
                  {doc.summary && (
                    <button className="icon-btn" onClick={() => setExpanded(expanded === doc.id ? null : doc.id)} title="View summary">
                      {expanded === doc.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                  )}
                  {!doc.summary && doc.status !== 'processing' && (
                    <button className="btn btn-ghost btn-sm" onClick={() => handleSummarize(doc)}>
                      <FileSearch size={14} /> Summarize
                    </button>
                  )}
                  <button className="icon-btn danger" onClick={() => handleDelete(doc)} title="Delete">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              {expanded === doc.id && doc.summary && (
                <div className="mt-16" style={{ borderTop: '1px solid var(--border)', paddingTop: 14, fontSize: 14, lineHeight: 1.7, color: 'var(--text-dim)', whiteSpace: 'pre-wrap' }}>
                  {doc.summary}
                </div>
              )}
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
