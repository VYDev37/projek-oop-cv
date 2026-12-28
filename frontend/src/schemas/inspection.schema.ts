import { z } from 'zod';
import { PhotoAnalysisResultSchema } from './collection.schema';

export const VehicleInspectionSchema = z.object({
  id: z.number(),
  track_id: z.number(),
  vehicle_type: z.string(),
  bbox: z.array(z.number()).nullable().optional(),
  plate_bbox: z.array(z.number()).nullable().optional(),
  rider_bbox: z.array(z.number()).nullable().optional(),
  license_plate: z.string(),
  violation_detected: z.boolean(),
  violation_type: z.string(),
  severity: z.string(),
  helmet_status: z.string(),
  recommended_action: z.string(),
  officer_notes: z.string(),
  timestamp: z.string(),
  analysis_source: z.string(),
  rider_role_description: z.string().default(''),
  violation_reasons: z.array(z.string()).default([]),
  is_simulated: z.boolean().default(false),
});
export type VehicleInspection = z.infer<typeof VehicleInspectionSchema>;

export const InspectionSummarySchema = z.object({
  total_vehicles: z.number().int().nonnegative(),
  total_violations: z.number().int().nonnegative(),
  compliance_rate: z.number(),
  analysis_mode: z.string(),
  scene_summary: z.string().default(''),
});
export type InspectionSummary = z.infer<typeof InspectionSummarySchema>;

export const StaticInspectionResponseSchema = z.object({
  annotated_image_url: z.string().nullable(),
  inspections: z.array(VehicleInspectionSchema),
  summary: InspectionSummarySchema,
  oop_result: PhotoAnalysisResultSchema.nullable().optional(),
  oop_warning: z.string().nullable().optional(),
});
export type StaticInspectionResponse = z.infer<typeof StaticInspectionResponseSchema>;

export const ViolationAlertSchema = z.object({
  id: z.number(),
  timestamp: z.string(),
  track_id: z.number(),
  vehicle_type: z.string(),
  license_plate: z.string(),
  violation_type: z.string(),
  severity: z.string(),
  helmet_status: z.string(),
  recommended_action: z.string(),
  officer_notes: z.string(),
  rider_image_url: z.string().nullable().optional(),
  plate_image_url: z.string().nullable().optional(),
});
export type ViolationAlert = z.infer<typeof ViolationAlertSchema>;

export const StreamFrameResponseSchema = z.object({
  annotated_frame_data_url: z.string(),
  alerts: z.array(ViolationAlertSchema),
  total_counted: z.number().int().nonnegative(),
  fps: z.number().nonnegative(),
});
export type StreamFrameResponse = z.infer<typeof StreamFrameResponseSchema>;

export const LiveAlertsEventSchema = z.object({
  fps: z.number().nonnegative(),
  total_counted: z.number().int().nonnegative(),
  ai_queue_size: z.number().int().nonnegative().default(0),
  stream_paused: z.boolean().default(false),
  vehicle_counts: z.record(z.string(), z.number()).default({}),
  alerts: z.array(ViolationAlertSchema),
});
export type LiveAlertsEvent = z.infer<typeof LiveAlertsEventSchema>;

export const UploadVideoResponseSchema = z.object({
  video_id: z.string(),
  filename: z.string(),
});
export type UploadVideoResponse = z.infer<typeof UploadVideoResponseSchema>;

export const RegisterStreamUrlRequestSchema = z.object({
  url: z
    .string()
    .trim()
    .min(7, 'URL stream terlalu pendek')
    .max(500, 'URL stream maksimal 500 karakter')
    .refine(
      (val) => /^(rtsp|rtsps|http|https):\/\/\S+$/i.test(val),
      'Gunakan skema rtsp://, rtsps://, http://, atau https://'
    ),
});
export type RegisterStreamUrlRequest = z.infer<typeof RegisterStreamUrlRequestSchema>;

export const RegisterStreamUrlResponseSchema = z.object({
  stream_id: z.string(),
  masked_url: z.string(),
});
export type RegisterStreamUrlResponse = z.infer<typeof RegisterStreamUrlResponseSchema>;

export const StreamControlResponseSchema = z.object({
  stream_paused: z.boolean(),
});
export type StreamControlResponse = z.infer<typeof StreamControlResponseSchema>;
