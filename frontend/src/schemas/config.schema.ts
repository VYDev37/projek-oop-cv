import { z } from 'zod';

export const VisionStrategySchema = z.enum(['yolov8', 'gemini', 'gpt4', 'mock']);
export type VisionStrategy = z.infer<typeof VisionStrategySchema>;

export const GeminiModelSchema = z.enum([
  'gemini-3.1-flash-lite',
  'gemini-3.6-flash',
  'gemini-3.8-flash',
]);
export type GeminiModel = z.infer<typeof GeminiModelSchema>;

export const AppConfigSchema = z.object({
  gemini_connected: z.boolean(),
  openai_connected: z.boolean().default(false),
  gemini_key_preview: z.string().default(''),
  openai_key_preview: z.string().default(''),
  gemini_model: z.string(),
  vision_strategy: VisionStrategySchema,
  active_strategy_class: z.string(),
  conf_threshold: z.number().min(0.1).max(0.9),
  line_ratio: z.number().min(0.3).max(0.9),
  collection_count: z.number().int().nonnegative(),
  safe_rate_percentage: z.number().min(0).max(100),
});
export type AppConfig = z.infer<typeof AppConfigSchema>;

export const ConfigUpdateSchema = z.object({
  gemini_api_key: z.string().optional(),
  openai_api_key: z.string().optional(),
  gemini_model: GeminiModelSchema.optional(),
  vision_strategy: VisionStrategySchema.optional(),
  conf_threshold: z.number().min(0.1).max(0.9).optional(),
  line_ratio: z.number().min(0.3).max(0.9).optional(),
});
export type ConfigUpdate = z.infer<typeof ConfigUpdateSchema>;

export const ResetResponseSchema = z.object({
  status: z.string(),
  config: AppConfigSchema,
});
export type ResetResponse = z.infer<typeof ResetResponseSchema>;
