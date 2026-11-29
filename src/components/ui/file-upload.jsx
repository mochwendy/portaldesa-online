import React from 'react';
import { Button } from './button';
import { Upload, X, FileText, ImageIcon, Loader2 } from 'lucide-react';

export function FileUpload({
  label,
  accept = '*/*',
  onChange,
  value,
  disabled = false,
  uploading = false,
  preview,
  onRemove,
  variant = 'default',
  buttonText,
  showFileName = true,
  multiple = false,
}) {
  const fileInputRef = React.useRef(null);

  const handleClick = () => {
    if (!disabled && !uploading) {
      fileInputRef.current?.click();
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onChange(file);
    }
    e.target.value = '';
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  };

  const fileName = value?.name || (typeof value === 'string' ? value.split('/').pop() : '');

  return (
    <div className="space-y-1.5">
      {label && <label className="text-sm font-medium">{label}</label>}
      
      {preview && !uploading ? (
        <div className="relative group">
          {preview === 'existing' ? (
            <div className="flex items-center gap-2 p-3 rounded-lg border border-border bg-muted/30">
              <FileText className="w-5 h-5 text-primary flex-shrink-0" />
              <span className="text-sm text-muted-foreground flex-1 truncate">Dokumen sudah terlampir</span>
            </div>
          ) : preview.startsWith('data:') || preview.startsWith('blob:') || preview.startsWith('http') ? (
            preview.match(/\.(jpe?g|png|gif|webp|svg)$/i) ? (
              <img src={preview} alt={label} className="w-full max-h-32 object-cover rounded-lg border border-border" />
            ) : (
              <div className="flex items-center gap-2 p-3 rounded-lg border border-border bg-muted/30">
                <FileText className="w-5 h-5 text-primary flex-shrink-0" />
                <span className="text-sm text-muted-foreground flex-1 truncate">{fileName || 'File terlampir'}</span>
              </div>
            )
          ) : (
            <div className="flex items-center gap-2 p-3 rounded-lg border border-border bg-muted/30">
              <FileText className="w-5 h-5 text-primary flex-shrink-0" />
              <span className="text-sm text-muted-foreground flex-1 truncate">{fileName || 'File terlampir'}</span>
            </div>
          )}
          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              disabled={disabled || uploading}
              className="absolute top-1.5 right-1.5 bg-destructive text-destructive-foreground rounded-full p-1 shadow-md hover:bg-destructive/90 transition-colors"
              aria-label="Hapus file"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ) : (
        <Button
          type="button"
          variant={variant === 'default' ? 'outline' : variant}
          onClick={handleClick}
          onKeyDown={handleKeyDown}
          disabled={disabled || uploading}
          className="w-full justify-center gap-2"
          aria-label={buttonText || `Pilih file ${accept}`}
        >
          {uploading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : accept.startsWith('image/') ? (
            <ImageIcon className="w-4 h-4" />
          ) : (
            <Upload className="w-4 h-4" />
          )}
          <span>
            {uploading ? 'Mengunggah...' : buttonText || `Pilih File ${accept === '*/*' ? '' : accept.replace('*/*', '').replace(/\./g, ' ').toUpperCase()}`}
          </span>
        </Button>
      )}

      {showFileName && fileName && !preview && !uploading && (
        <p className="text-xs text-muted-foreground flex items-center gap-1">
          <FileText className="w-3 h-3" />
          {fileName}
        </p>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled || uploading}
        aria-hidden="true"
      />
    </div>
  );
}