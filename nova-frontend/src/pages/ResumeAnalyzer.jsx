import { useState } from 'react';
import { FileText, Sparkles, UploadCloud, TrendingUp, Lightbulb, CheckCircle2, XCircle } from 'lucide-react';
import { api } from '../api/client';
import { GlassCard, PageHeader } from '../components/ui';
import FileUpload from '../components/FileUpload';
import ScoreRing from '../components/ScoreRing';
import SkillBar from '../components/SkillBar';

export default function ResumeAnalyzer() {
  const [file, setFile] = useState(null);
  const [uploaded, setUploaded] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  async function handleFile(f) {
    setFile(f);
    setUploaded(null);
    setAnalysis(null);
    setError('');
    try {
      const doc = await api.uploadDocument(f, `resume-${f.name}`);
      setUploaded(doc);
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleAnalyze() {
    if (!uploaded) return;
    setAnalyzing(true);
    setError('');
    try {
      const res = await api.analyzeDocument(uploaded.id);
      setAnalysis(res.analysis);
      setUploaded((u) => ({ ...u, status: 'completed' }));
    } catch (e) {
      setError(e.message);
    } finally {
      setAnalyzing(false);
    }
  }

  const skills = analysis?.skills?.length
    ? analysis.skills
    : [
        { name: 'Technical Skills', level: 0 },
        { name: 'Communication', level: 0 },
        { name: 'Leadership', level: 0 },
        { name: 'Problem Solving', level: 0 },
      ];

  return (
    <div className="fade-in">
      <PageHeader
        title="Resume Analyzer"
        subtitle="Upload your resume for an explainable AI review — skills, strengths, and improvements."
      />

      <div className="resume-layout">
        <GlassCard>
          <div className="card-title"><UploadCloud size={17} style={{ color: 'var(--pink)' }} /> Upload resume</div>
          <FileUpload
            accept=".pdf,.txt"
            file={file}
            onFile={handleFile}
            onClear={() => { setFile(null); setUploaded(null); setAnalysis(null); }}
            hint="PDF or TXT"
          />
          {uploaded && (
            <>
              <div className="notice info mt-16">
                <FileText size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div><strong>{uploaded.title}</strong> is ready for analysis.</div>
              </div>
              <button
                className="btn btn-primary mt-16"
                style={{ width: '100%' }}
                onClick={handleAnalyze}
                disabled={analyzing}
              >
                <Sparkles size={16} /> {analyzing ? 'Analyzing…' : analysis ? 'Re-analyze' : 'Analyze resume'}
              </button>
            </>
          )}
          {error && <div className="notice warn mt-16">{error}</div>}
        </GlassCard>

        <GlassCard>
          <div className="flex-between mb-16">
            <div className="card-title" style={{ marginBottom: 0 }}>
              <TrendingUp size={17} style={{ color: 'var(--green)' }} /> Analysis
            </div>
            {analysis && <span className="badge green">Complete</span>}
            {!analysis && <span className="badge amber">Awaiting analysis</span>}
          </div>

          {analyzing ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
              <div className="spinner" style={{ width: 40, height: 40 }} />
              <p className="small dim">Reading your resume and scoring…</p>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'center', margin: '10px 0 24px' }}>
                <ScoreRing score={analysis?.score ?? null} label="Resume strength" />
              </div>

              {analysis?.summary && (
                <p className="small dim" style={{ marginBottom: 20, lineHeight: 1.6 }}>{analysis.summary}</p>
              )}

              <div className="skill-bar-head" style={{ marginBottom: 8 }}>
                <span className="small dim">Skills breakdown</span>
              </div>
              {skills.map((s) => <SkillBar key={s.name} name={s.name} level={s.level} />)}

              <div className="analysis-cols mt-24">
                <div className="analysis-col strengths">
                  <h4><CheckCircle2 size={15} /> Strengths</h4>
                  <ul>
                    {(analysis?.strengths?.length ? analysis.strengths : ['Upload a resume to see strengths.']).map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div className="analysis-col weaknesses">
                  <h4><XCircle size={15} /> Areas to improve</h4>
                  <ul>
                    {(analysis?.weaknesses?.length ? analysis.weaknesses : ['Upload a resume to see improvement areas.']).map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div className="analysis-col suggestions">
                  <h4><Lightbulb size={15} /> Suggestions</h4>
                  <ul>
                    {(analysis?.suggestions?.length ? analysis.suggestions : [
                      'Scores estimate resume clarity and completeness — they are not hiring predictions.',
                      'Quantify achievements with numbers (%, $, time saved) for stronger results.',
                    ]).map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              </div>
            </>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
