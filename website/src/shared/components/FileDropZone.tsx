import { Upload } from 'lucide-react';
import { useId, useRef, useState, type DragEvent } from 'react';
import { ACCEPTED_FILE_INPUT_ATTR } from '../../core/processing/imageCodec';
import { formatBytes } from '../../core/processing/processingPipeline';

interface FileDropZoneProps {
  readonly multiple?: boolean;
  readonly maxBytes: number;
  readonly maxFiles?: number;
  readonly label?: string;
  readonly helperText?: string;
  readonly disabled?: boolean;
  readonly onFilesSelected: (files: File[]) => void;
}

export function FileDropZone({
  multiple = false,
  maxBytes,
  maxFiles,
  label,
  helperText,
  disabled = false,
  onFilesSelected,
}: FileDropZoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const resolvedLabel = label ?? (multiple ? 'Choose images or drag them here' : 'Choose an image or drag it here');
  const resolvedHelper =
    helperText ??
    `JPG, PNG, WEBP, BMP, GIF, AVIF (browser-dependent) · Up to ${formatBytes(maxBytes)} per file${
      multiple && maxFiles ? ` · Max ${maxFiles} files` : ''
    }`;

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || disabled) return;
    const files = Array.from(fileList);
    onFilesSelected(multiple ? files : files.slice(0, 1));
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!disabled) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    handleFiles(event.dataTransfer.files);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`rounded-2xl border border-dashed transition-colors p-6 sm:p-8 text-center ${
        isDragging
          ? 'border-[#2563EB] bg-blue-50/70 dark:bg-blue-950/30'
          : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 hover:border-[#60A5FA]'
      } ${disabled ? 'opacity-60 pointer-events-none' : ''}`}
    >
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={ACCEPTED_FILE_INPUT_ATTR}
        multiple={multiple}
        disabled={disabled}
        onChange={(e) => handleFiles(e.target.files)}
        className="sr-only"
      />
      <label
        htmlFor={inputId}
        className="flex flex-col items-center justify-center gap-3 cursor-pointer"
      >
        <span className="w-11 h-11 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[#2563EB] dark:text-[#60A5FA]">
          <Upload className="w-5 h-5" />
        </span>
        <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
          {resolvedLabel}
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400 max-w-md leading-relaxed">
          {resolvedHelper}
        </span>
      </label>
    </div>
  );
}
