import { useRef, useState } from 'react';
import { FileUp, FileText, X } from 'lucide-react';

export default function FileUpload({ accept = '.pdf,.txt', onFile, file, onClear, hint }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  function handleFiles(files) {
    const f = files?.[0];
    if (f) onFile(f);
  }

  return (
    <div
      className={`dropzone ${dragOver ? 'drag-over' : ''}`}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => handleFiles(e.target.files)}
      />
      {file ? (
        <div className="dropzone-file" onClick={(e) => e.stopPropagation()}>
          <FileText size={28} className="grad-text" />
          <div>
            <strong>{file.name}</strong>
            <span>{(file.size / 1024).toFixed(1)} KB</span>
          </div>
          {onClear && (
            <button className="icon-btn" onClick={onClear} title="Remove">
              <X size={16} />
            </button>
          )}
        </div>
      ) : (
        <div className="dropzone-empty">
          <FileUp size={34} strokeWidth={1.5} className="grad-text" />
          <p><strong>Drop your file here</strong> or click to browse</p>
          <span>{hint || 'PDF and TXT supported'}</span>
        </div>
      )}
    </div>
  );
}
