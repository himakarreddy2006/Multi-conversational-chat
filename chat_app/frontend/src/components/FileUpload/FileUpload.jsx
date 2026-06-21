import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Paperclip, X } from 'lucide-react';

export default function FileUpload({ files, onAdd, onRemove }) {
  const onDrop = useCallback(accepted => {
    onAdd(prev => [...prev, ...accepted].slice(0, 10));
  }, [onAdd]);

  const { getRootProps, getInputProps, open } = useDropzone({
    onDrop, noClick: true, noKeyboard: true,
    maxSize: 10 * 1024 * 1024,
    accept: {
      'image/*': [], 'video/*': [],
      'application/pdf': [],
      'text/*': [],
      'application/zip': [],
    },
  });

  return (
    <div {...getRootProps()} style={{ display: 'contents' }}>
      <input {...getInputProps()} />
      <button type="button" className="input-btn" onClick={open} title="Attach file">
        <Paperclip size={20} />
      </button>
      {files.length > 0 && (
        <div style={{ position: 'absolute', bottom: '100%', left: 0, right: 0,
                      background: 'var(--bg-accent)', borderRadius: '8px 8px 0 0',
                      padding: '.5rem', display: 'flex', flexWrap: 'wrap', gap: '.5rem' }}>
          {files.map((f, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '.35rem',
                                   background: 'var(--bg-secondary)', borderRadius: 6,
                                   padding: '.25rem .5rem', fontSize: '.8rem' }}>
              {f.type.startsWith('image/') && (
                <img src={URL.createObjectURL(f)} alt="" style={{ height: 32, width: 32, objectFit: 'cover', borderRadius: 4 }} />
              )}
              <span style={{ maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {f.name}
              </span>
              <button onClick={() => onRemove(i)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
