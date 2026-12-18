import { z } from 'zod';

export const PhotoAnalysisResultSchema = z.object({
  caption: z.string(),
  tags: z.array(z.string()).default([]),
  objects: z.array(z.string()).default([]),
  kategori: z.string(),
  is_safe: z.boolean(),
  colors: z.array(z.string()).default([]),
  ocr_text: z.string().nullable().optional().default(''),
  provider: z.string().default('Unknown'),
  image_path: z.string().nullable().optional().default(''),
  timestamp: z.string(),
  processing_time_ms: z.number().nullable().optional().default(0),
  annotated_image_path: z.string().nullable().optional().default(''),
  image_url: z.string().nullable().optional(),
  annotated_image_url: z.string().nullable().optional(),
});
export type PhotoAnalysisResult = z.infer<typeof PhotoAnalysisResultSchema>;

export const ModerationReportSchema = z.object({
  total_photos: z.number().int().nonnegative(),
  safe_count: z.number().int().nonnegative(),
  unsafe_count: z.number().int().nonnegative(),
  safe_rate_percentage: z.number(),
  status: z.string(),
});
export type ModerationReport = z.infer<typeof ModerationReportSchema>;

export const PopularTagSchema = z.object({
  tag: z.string(),
  count: z.number().int().nonnegative(),
});
export type PopularTag = z.infer<typeof PopularTagSchema>;

export const SafetyFilterSchema = z.enum(['all', 'safe', 'unsafe']);
export type SafetyFilter = z.infer<typeof SafetyFilterSchema>;

export const CollectionResponseSchema = z.object({
  items: z.array(PhotoAnalysisResultSchema),
  total: z.number().int().nonnegative(),
  popular_tags: z.array(PopularTagSchema),
  moderation_report: ModerationReportSchema,
});
export type CollectionResponse = z.infer<typeof CollectionResponseSchema>;

export const SystemStatsSchema = z.object({
  total_vehicles: z.number().int().nonnegative(),
  total_violations: z.number().int().nonnegative(),
  violations_by_type: z.record(z.string(), z.number()),
  vehicles_by_type: z.record(z.string(), z.number()),
  compliance_rate: z.number(),
  detector_total_counted: z.number().int().nonnegative(),
  recent_alerts_count: z.number().int().nonnegative(),
  collection_count: z.number().int().nonnegative(),
  moderation_report: ModerationReportSchema,
});
export type SystemStats = z.infer<typeof SystemStatsSchema>;
