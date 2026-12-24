import { useRef, useState, type ChangeEvent } from 'react';
import { ImagePlus, Link2, Trash2 } from 'lucide-react';

interface MediaInputFieldProps {
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  helperText?: string;
  previewHeightClass?: string;
}

const MAX_UPLOAD_BYTES = 1.8 * 1024 * 1024; // ~1.8 MB safe limit for localStorage DataURL

export function MediaInputField({
  label,
  value,
  onChange,
  placeholder = 'Dán link ảnh / ảnh động (.gif, .webp, .png...) hoặc tải lên từ máy',
  helperText,
  previewHeightClass = 'max-h-36',
}: MediaInputFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState('');

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError('');
    if (!file.type.startsWith('image/')) {
      setUploadError('Vui lòng chọn tệp hình ảnh hoặc ảnh động (GIF, WebP, PNG, JPG, SVG).');
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError(
        `Ảnh có dung lượng ${(file.size / (1024 * 1024)).toFixed(2)} MB vượt giới hạn lưu trình duyệt (~1.8 MB). Hãy nén ảnh hoặc dán đường dẫn URL.`
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result);
      }
    };
    reader.onerror = () => {
      setUploadError('Không thể đọc tệp ảnh vừa chọn.');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-slate-600">
        {label}
      </label>

      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-52 flex-1">
          <Link2 className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={value}
            onChange={(e) => {
              setUploadError('');
              onChange(e.target.value);
            }}
            placeholder={placeholder}
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.gif,.webp,.png,.jpg,.jpeg,.svg,.avif"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
        >
          <ImagePlus className="h-4 w-4" />
          <span>Tải ảnh / GIF</span>
        </button>

        {value && (
          <button
            type="button"
            onClick={() => {
              setUploadError('');
              onChange('');
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-4 w-4" />
            <span>Bỏ ảnh</span>
          </button>
        )}
      </div>

      {helperText && (
        <p className="text-[11px] text-slate-500">{helperText}</p>
      )}

      {uploadError && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700">
          {uploadError}
        </p>
      )}

      {value && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100/70 p-2">
          <img
            src={value}
            alt="Xem trước"
            className={`mx-auto w-auto rounded-lg object-contain ${previewHeightClass}`}
          />
        </div>
      )}
    </div>
  );
}
