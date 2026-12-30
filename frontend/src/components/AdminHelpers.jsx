import { useState } from 'react';
import { Upload, CheckCircle2, AlertCircle } from 'lucide-react';
import { uploadFile } from '../lib/api';

export function ImageUploadField({ label, value, onChange, accept = 'image/*', hint }) {
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErr('');
    try {
      const res = await uploadFile(file);
      onChange(res.url);
    } catch (error) {
      setErr(error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-1.5">
      {label && <label className="block text-xs font-bold text-slate-700">{label}</label>}
      <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/uploads/... atau URL gambar"
          className="flex-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
        />
        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer shrink-0 transition">
          <Upload className="w-3.5 h-3.5" />
          {uploading ? 'Mengunggah...' : 'Upload File'}
          <input type="file" accept={accept} onChange={handleFile} className="hidden" />
        </label>
      </div>
      {hint && <p className="text-[11px] text-slate-400">{hint}</p>}
      {err && <p className="text-xs text-rose-600">{err}</p>}
      {value && accept.startsWith('image') && (
        <img src={value} alt="Preview" className="h-16 w-auto rounded-lg border border-slate-200 object-cover bg-slate-50 mt-1" />
      )}
    </div>
  );
}

export function StatusToast({ message, error, onClose }) {
  if (!message && !error) return null;
  return (
    <div
      className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-sm font-medium ${
        error ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
      }`}
    >
      <div className="flex items-center gap-2">
        {error ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
        <span>{error || message}</span>
      </div>
      {onClose && (
        <button type="button" onClick={onClose} className="text-xs underline">
          Tutup
        </button>
      )}
    </div>
  );
}
