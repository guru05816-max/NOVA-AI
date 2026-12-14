import { useState } from 'react';
import { FileSearch, Sparkles, ListChecks, UploadCloud } from 'lucide-react';
import { api } from '../api/client';
import { GlassCard, PageHeader } from '../components/ui';
import FileUpload from '../components/FileUpload';
import Markdown from '../components/Markdown';

export default function Summarizer() {
  const [file, setFile] = useState(null);
  const [uploaded, setUploaded] = useState(null);
  const [result, setResult] = useState('');
  const [status, setStatus] = useState('idle'); // idle | uploading | analyzing | done | error
  const [error, setError] = useState('');

  async function handleFile(f) {
    setFile(f);
    setResult('');
    setStatus('uploading');
    setError('');
    try {
      const doc = await api.uploadDocument(f);
      setUploaded(doc);
      setStatus('idle');
    } catch (e) {
      setError(e.message);
      setStatus('error');
    }
  }

  async function handleSummarize() {
    if (!uploaded) return;
    setStatus('analyzing');
    setError('');
    try {
      const doc = await api.summarizeDocument(uploaded.id);
      setUploaded(doc);
      setResult(doc.summary || '');
      setStatus('done');
    } catch (e) {
      setError(e.message);
      setStatus('error');
    }
  }

  return (
    <div className="fade-in">
      <PageHeader
        title="Document Summarizer"
        subtitle="Upload a PDF or text file and get an AI-powered summary."
      />

      <div className="tools-grid">
        <GlassCard>
          <div className="card-title"><UploadCloud size={17} style={{ color: 'var(--cyan)' }} /> Upload document</div>
          <FileUpload
            file={file}
            onFile={handleFile}
            onClear={() => { setFile(null); setUploaded(null); setResult(''); setStatus('idle'); }}
          />
          {uploaded && (
            <div className="mt-16">
              <div className="notice info">
                <FileSearch size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>{uploaded.title}</strong> uploaded — text extraction & AI summary ready.
                </div>
              </div>
              <button
                className="btn btn-primary mt-16"
                style={{ width: '100%' }}
                onClick={handleSummarize}
                disabled={status === 'analyzing' || status === 'uploading'}
              >
                <Sparkles size={16} />
                {status === 'analyzing' ? 'Analyzing…' : 'Summarize document'}
              </button>
            </div>
          )}
          {error && <div className="notice warn mt-16">{error}</div>}
        </GlassCard>

        <GlassCard>
          <div className="card-title"><ListChecks size={17} style={{ color: 'var(--purple-soft)' }} /> Summary</div>
          {status === 'analyzing' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[90, 75, 85, 60].map((w, i) => (
                <div key={i} className="skeleton" style={{ height: 18, width: `${w}%` }} />
              ))}
            </div>
          ) : result ? (
            <div className="result-panel" style={{ padding: 0 }}>
              <div style={{ padding: '0 24px 20px' }}>
                <Markdown content={result} />
              </div>
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '60px 20px' }}>
              <FileSearch size={40} strokeWidth={1.5} />
              <h3>Summary will appear here</h3>
              <p className="small">Upload a document and click "Summarize".</p>
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
