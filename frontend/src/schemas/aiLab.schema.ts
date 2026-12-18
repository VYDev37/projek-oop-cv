import { z } from 'zod';
import { ModerationReportSchema, PhotoAnalysisResultSchema } from './collection.schema';

export const BatchAnalyzeResponseSchema = z.object({
  processed_count: z.number().int().nonnegative(),
  requested_count: z.number().int().nonnegative(),
  strategy_class: z.string(),
  items: z.array(PhotoAnalysisResultSchema),
  moderation_report: ModerationReportSchema,
});
export type BatchAnalyzeResponse = z.infer<typeof BatchAnalyzeResponseSchema>;

export const ProviderComparisonSideSchema = z.object({
  name: z.string(),
  caption: z.string(),
  tags: z.array(z.string()).default([]),
  kategori: z.string(),
  is_safe: z.boolean(),
  processing_time_ms: z.number().nullable().optional().default(0),
});
export type ProviderComparisonSide = z.infer<typeof ProviderComparisonSideSchema>;

export const CompareProvidersResponseSchema = z.object({
  provider_a: ProviderComparisonSideSchema,
  provider_b: ProviderComparisonSideSchema,
  shared_tags: z.array(z.string()).default([]),
  tag_agreement_rate: z.number(),
});
export type CompareProvidersResponse = z.infer<typeof CompareProvidersResponseSchema>;
