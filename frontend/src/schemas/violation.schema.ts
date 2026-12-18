import { z } from 'zod';

export const ViolationRecordSchema = z.object({
  id: z.number(),
  timestamp: z.string(),
  track_id: z.number().nullable(),
  vehicle_type: z.string(),
  license_plate: z.string(),
  violation_type: z.string(),
  helmet_status: z.string(),
  gemini_confidence: z.number(),
  severity: z.string(),
  status_tilang: z.string(),
  rider_image_url: z.string().nullable().optional(),
  plate_image_url: z.string().nullable().optional(),
  gemini_safety_validation: z.record(z.string(), z.unknown()).default({}),
});
export type ViolationRecord = z.infer<typeof ViolationRecordSchema>;

export const ViolationsResponseSchema = z.object({
  items: z.array(ViolationRecordSchema),
  total: z.number().int().nonnegative(),
});
export type ViolationsResponse = z.infer<typeof ViolationsResponseSchema>;
