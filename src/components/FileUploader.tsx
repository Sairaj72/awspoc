import React, { useRef, useState } from 'react';
import { FileText, Image as ImageIcon, Trash2, UploadCloud } from 'lucide-react';
import { APP_CONFIG } from '../config';
import { formatFileSize } from '../utils/formatting';

export interface SelectedFileItem {
  id: string;
  file: File;
  previewUrl?: string;
}

interface FileUploaderProps {
  files: SelectedFileItem[];
  onChange: (files: SelectedFileItem[]) => void;
  disabled?: boolean;
  progress?: number | null;
  error?: string | null;
  modeLabel?: string;
}

export function FileUploader({
  files,
  onChange,
  disabled = false,
  progress = null,
  error = null,
  modeLabel,
}: FileUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || disabled) return;
    setLocalError(null);
    const additions: SelectedFileItem[] = [];

    for (const file of Array.from(fileList)) {
      if (file.size > APP_CONFIG.maxAttachmentBytes) {
        setLocalError(
          `${file.name} exceeds the ${formatFileSize(APP_CONFIG.maxAttachmentBytes)} limit.`
        );
        continue;
      }
      const isAllowed =
        APP_CONFIG.allowedAttachmentTypes.includes(file.type) ||
        /\.(png|jpe?g|webp|gif|pdf|txt|csv)$/i.test(file.name);
      if (!isAllowed) {
        setLocalError(`Unsupported file type for ${file.name}. Use PNG, JPG, GIF, WebP, PDF, TXT, or CSV.`);
        continue;
      }
      const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined;
      additions.push({
        id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        file,
        previewUrl,
      });
    }

    if (additions.length > 0) {
      onChange([...files, ...additions]);
    }
  };

  const removeFile = (id: string) => {
    const target = files.find((f) => f.id === id);
    if (target?.previewUrl) {
      URL.revokeObjectURL(target.previewUrl);
    }
    onChange(files.filter((f) => f.id !== id));
  };

  const shownError = error || localError;

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-[4px] border-[2.5px] border-dashed border-[var(--td-border)] p-6 text-center transition-colors ${
          dragging ? 'bg-[#FFE14D] text-[#111111]' : 'bg-[var(--td-surface-muted)]'
        } ${disabled ? 'opacity-60' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          disabled={disabled}
          accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,.csv"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
          className="sr-only"
          id="ticket-file-input"
        />
        <UploadCloud className="h-7 w-7 mx-auto text-[var(--td-ink)]" aria-hidden="true" />
        <p className="mt-2 font-display font-bold text-sm text-[var(--td-ink)]">
          Drag and drop screenshots or documents here
        </p>
        <p className="mt-1 text-xs text-[var(--td-ink-muted)]">
          PNG, JPG, WebP, GIF, PDF, TXT, or CSV up to 10 MB
          {modeLabel ? ` · ${modeLabel}` : ''}
        </p>
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="nb-btn nb-btn-secondary nb-btn-sm mt-4"
        >
          <span>Choose Files</span>
        </button>
      </div>

      {progress !== null && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs font-mono font-bold">
            <span>Uploading attachment</span>
            <span>{progress}%</span>
          </div>
          <div className="h-3.5 w-full bg-[var(--td-surface-muted)] border-2 border-[var(--td-border)] rounded-[3px] overflow-hidden">
            <div
              className="h-full bg-[#2563EB] transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {shownError && (
        <p className="text-xs font-bold text-[var(--td-danger)]" role="alert">
          {shownError}
        </p>
      )}

      {files.length > 0 && (
        <ul className="space-y-2">
          {files.map((item) => (
            <li
              key={item.id}
              className="nb-card-flat p-2.5 flex items-center gap-3 bg-[var(--td-surface)]"
            >
              {item.previewUrl ? (
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="h-11 w-11 object-cover rounded-[3px] border-2 border-[var(--td-border)] shrink-0"
                />
              ) : (
                <span
                  className="h-11 w-11 rounded-[3px] border-2 border-[var(--td-border)] bg-[#FFE14D] text-[#111111] flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  {item.file.type.startsWith('image/') ? (
                    <ImageIcon className="h-5 w-5" />
                  ) : (
                    <FileText className="h-5 w-5" />
                  )}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[var(--td-ink)] truncate">{item.file.name}</p>
                <p className="font-mono text-xs text-[var(--td-ink-muted)]">
                  {formatFileSize(item.file.size)} · {item.file.type || 'document'}
                </p>
              </div>
              <button
                type="button"
                disabled={disabled}
                onClick={() => removeFile(item.id)}
                aria-label={`Remove ${item.file.name}`}
                className="nb-btn nb-btn-secondary nb-btn-sm nb-btn-icon"
              >
                <Trash2 className="h-4 w-4 text-[var(--td-danger)]" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
