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
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="space-y-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Pilih Sampel atau Unggah Sendiri
        </span>
        <div className="flex flex-wrap gap-2">
          {SOURCE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setValue('source', opt.id, { shouldValidate: true });
                setFileError(null);
              }}
              className={cn(
                'rounded-lg border px-3 py-2 text-xs font-semibold transition',
                activeSource === opt.id
                  ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
          Nomor Plat Kendaraan Hasil Tangkapan Kamera
        </label>
        <input
          type="text"
          {...register('target_plate')}
          placeholder="Contoh: B 1234 ABC"
          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
        {errors.target_plate && (
          <p className="text-xs text-rose-600 dark:text-rose-400">
            {errors.target_plate.message}
          </p>
        )}
      </div>

      {activeSource === 'upload' && (
        <div className="space-y-2">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-center transition hover:border-blue-500 dark:border-slate-700 dark:bg-slate-800/50">
            <UploadCloud className="mb-1.5 h-6 w-6 text-blue-600 dark:text-blue-400" />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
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
          {fileError && <p className="text-xs text-rose-600 dark:text-rose-400">{fileError}</p>}
        </div>
      )}

      {previewImageSrc && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-950">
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
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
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
