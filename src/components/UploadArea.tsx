import { useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { AlertCircle, FolderOpen, ShieldCheck, UploadCloud, X } from 'lucide-react';
import { ACCEPTED_INPUT_EXTENSIONS, ACCEPTED_INPUT_MIME_TYPES } from '../services/imageConverter';

interface UploadAreaProps {
  onFilesSelected: (files: FileList | File[]) => void;
  errors: string[];
  onClearErrors: () => void;
  compact?: boolean;
  isLoading?: boolean;
}

const ACCEPT_ATTR = [...ACCEPTED_INPUT_MIME_TYPES, ...ACCEPTED_INPUT_EXTENSIONS].join(',');

export function UploadArea({
  onFilesSelected,
  errors,
  onClearErrors,
  compact = false,
  isLoading = false,
}: UploadAreaProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelected(e.dataTransfer.files);
    }
  };

  const openPicker = () => {
    inputRef.current?.click();
  };

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload photos by clicking or dragging and dropping files"
        onClick={openPicker}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openPicker();
          }
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative rounded-xl border-2 border-dashed transition-all cursor-pointer select-none ${
          compact ? 'px-5 py-6' : 'px-6 py-12 sm:py-14'
        } ${
          isDragging
            ? 'border-[#2563EB] bg-blue-50/80 dark:bg-blue-950/30 scale-[1.005]'
            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 hover:border-[#60A5FA] hover:bg-slate-50/80 dark:hover:bg-slate-800/60'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT_ATTR}
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onFilesSelected(e.target.files);
              e.target.value = '';
            }
          }}
        />

        <div className={`flex flex-col items-center text-center ${compact ? 'gap-2.5' : 'gap-4'}`}>
          <div
            className={`rounded-xl flex items-center justify-center transition-colors ${
              compact ? 'w-11 h-11' : 'w-14 h-14'
            } ${
              isDragging
                ? 'bg-[#2563EB] text-white'
                : 'bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-[#60A5FA]'
            }`}
          >
            <UploadCloud className={compact ? 'w-5 h-5' : 'w-7 h-7'} />
          </div>

          <div className="space-y-1.5">
            <p className={`font-semibold text-slate-900 dark:text-white ${compact ? 'text-sm' : 'text-lg'}`}>
              {isLoading
                ? 'Reading photo dimensions…'
                : isDragging
                  ? 'Drop your photos to add them'
                  : 'Drag and drop photos here'}
            </p>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              JPG · JPEG · PNG · WEBP · BMP · GIF (static first frame) · AVIF (browser dependent)
            </p>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openPicker();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
          >
            <FolderOpen className="w-4 h-4" />
            <span>Browse Files</span>
          </button>

          {!compact && (
            <p className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA] shrink-0" />
              <span>Processed locally in your browser. Photos are never uploaded to any server.</span>
            </p>
          )}
        </div>
      </div>

      {errors.length > 0 && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-xs sm:text-sm text-red-800 dark:text-red-200 flex items-start justify-between gap-3"
        >
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Some files could not be added</span>
            </div>
            <ul className="space-y-0.5 pl-5 list-disc">
              {errors.map((err, idx) => (
                <li key={idx} className="break-words">
                  {err}
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={onClearErrors}
            aria-label="Dismiss upload errors"
            className="p-1 text-red-600 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/40 rounded-md cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
