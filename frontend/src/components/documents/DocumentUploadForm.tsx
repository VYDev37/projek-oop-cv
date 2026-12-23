import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { FileSearch, Loader2, UploadCloud } from 'lucide-react';
import { cn } from '../../lib/cn';
import {
  DocumentVerifyFormSchema,
  type DocumentSource,
  type DocumentVerifyFormValues,
} from '../../schemas';
import { useDocumentStore } from '../../store';

const SOURCE_OPTIONS: Array<{ id: DocumentSource; label: string }> = [
  { id: 'sample_match', label: 'Sampel STNK Sesuai (Match)' },
  { id: 'sample_expired', label: 'Sampel STNK Kedaluwarsa (Expired)' },
  { id: 'upload', label: 'Unggah Gambar Dokumen' },
];

export function DocumentUploadForm() {
  const isVerifying = useDocumentStore((s) => s.isVerifying);
  const verifyDocument = useDocumentStore((s) => s.verifyDocument);
  const setDocSource = useDocumentStore((s) => s.setDocSource);

  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<DocumentVerifyFormValues>({
    resolver: zodResolver(DocumentVerifyFormSchema),
    defaultValues: {
      source: 'sample_match',
      target_plate: 'B 1234 ABC',
    },
  });

  const activeSource = useWatch({ control, name: 'source' });

  useEffect(() => {
    setDocSource(activeSource);
  }, [activeSource, setDocSource]);

  useEffect(() => {
    return () => {
      if (uploadPreviewUrl) URL.revokeObjectURL(uploadPreviewUrl);
    };
  }, [uploadPreviewUrl]);

  const previewImageSrc =
    activeSource === 'sample_match'
      ? '/media/samples/sample_stnk_cocok.jpg'
      : activeSource === 'sample_expired'
        ? '/media/samples/sample_stnk_expired.jpg'
        : uploadPreviewUrl;

  const onSubmit = async (values: DocumentVerifyFormValues) => {
    if (values.source === 'upload' && !uploadedFile) {
      setFileError('Silakan unggah foto SIM atau STNK terlebih dahulu.');
      return;
    }
    setFileError(null);
    await verifyDocument({
      source: values.source,
      target_plate: values.target_plate,
      file: uploadedFile,
    });
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-4 rounded-xl border border-line bg-card p-5"
    >
      <div className="space-y-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted">
          Pilih Sampel atau Unggah Sendiri
        </span>
        <div className="flex flex-wrap gap-2">
          {SOURCE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={activeSource === opt.id}
              onClick={() => {
                setValue('source', opt.id, { shouldValidate: true });
                setFileError(null);
              }}
              className={cn(
                'rounded-lg border px-3 py-2 text-xs font-semibold transition-colors',
                activeSource === opt.id
                  ? 'border-accent bg-accent text-on-accent'
                  : 'border-line bg-card text-ink hover:bg-subtle'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-ink">
          Nomor Plat Kendaraan Hasil Tangkapan Kamera
        </label>
        <input
          type="text"
          {...register('target_plate')}
          placeholder="Contoh: B 1234 ABC"
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
        />
        {errors.target_plate && (
          <p className="text-xs text-danger">
            {errors.target_plate.message}
          </p>
        )}
      </div>

      {activeSource === 'upload' && (
        <div className="space-y-2">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-canvas p-5 text-center transition-colors hover:border-accent hover:bg-accent-soft">
            <UploadCloud className="mb-1.5 h-6 w-6 text-accent" />
            <span className="text-xs font-semibold text-ink">
              {uploadedFile ? uploadedFile.name : 'Unggah Foto SIM atau STNK (JPG/PNG)'}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (uploadPreviewUrl) URL.revokeObjectURL(uploadPreviewUrl);
                setUploadedFile(file);
                setUploadPreviewUrl(URL.createObjectURL(file));
                setFileError(null);
              }}
            />
          </label>
          {fileError && <p className="text-xs text-danger">{fileError}</p>}
        </div>
      )}

      {previewImageSrc && (
        <div className="overflow-hidden rounded-xl border border-line bg-canvas p-2">
          <img
            src={previewImageSrc}
            alt="Pratinjau Dokumen"
            className="mx-auto max-h-64 rounded-lg object-contain"
          />
        </div>
      )}

      <button
        type="submit"
        disabled={isVerifying}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-50"
      >
        {isVerifying ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Memproses Analisis Dokumen...
          </>
        ) : (
          <>
            <FileSearch className="h-4 w-4" />
            Verifikasi Keabsahan Dokumen
          </>
        )}
      </button>
    </form>
  );
}
