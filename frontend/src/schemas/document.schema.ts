import { z } from 'zod';

export const DocumentSourceSchema = z.enum(['sample_match', 'sample_expired', 'upload']);
export type DocumentSource = z.infer<typeof DocumentSourceSchema>;

export const DocumentVerifyFormSchema = z.object({
  source: DocumentSourceSchema,
  target_plate: z
    .string()
    .trim()
    .min(3, 'Nomor plat minimal 3 karakter')
    .max(20, 'Nomor plat maksimal 20 karakter'),
});
export type DocumentVerifyFormValues = z.infer<typeof DocumentVerifyFormSchema>;

export const DocumentValidationSchema = z.object({
  document_type: z.string(),
  document_number: z.string(),
  holder_name: z.string(),
  registered_plate_number: z.string(),
  vehicle_type_stated: z.string(),
  issue_date: z.string(),
  expiry_date: z.string(),
  is_document_valid: z.boolean(),
  is_expired: z.boolean(),
  confidence_score: z.number(),
  notes: z.string(),
});
export type DocumentValidation = z.infer<typeof DocumentValidationSchema>;

export const DocumentVerifyResponseSchema = z.object({
  row_id: z.number(),
  match_status: z.string(),
  document: DocumentValidationSchema,
  sample_image_url: z.string().nullable().optional(),
});
export type DocumentVerifyResponse = z.infer<typeof DocumentVerifyResponseSchema>;
