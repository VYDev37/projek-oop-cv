import { z } from 'zod';

export const ChatRoleSchema = z.enum(['user', 'assistant']);
export type ChatRole = z.infer<typeof ChatRoleSchema>;

export const ChatSourceTypeSchema = z.enum(['web', 'knowledge_base', 'database']);
export type ChatSourceType = z.infer<typeof ChatSourceTypeSchema>;

export const ChatSourceSchema = z.object({
  title: z.string(),
  uri: z.string().nullable().optional(),
  source_type: ChatSourceTypeSchema.default('knowledge_base'),
});
export type ChatSource = z.infer<typeof ChatSourceSchema>;

export const ChatHistoryItemSchema = z.object({
  role: ChatRoleSchema,
  content: z.string().min(1).max(4000),
});
export type ChatHistoryItem = z.infer<typeof ChatHistoryItemSchema>;

export const ChatRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, 'Pertanyaan tidak boleh kosong')
    .max(1000, 'Pertanyaan maksimal 1000 karakter'),
  history: z.array(ChatHistoryItemSchema).max(10).default([]),
});
export type ChatRequest = z.infer<typeof ChatRequestSchema>;

export const ChatResponseSchema = z.object({
  reply: z.string(),
  provider: z.string(),
  model: z.string(),
  grounded_with_search: z.boolean().default(false),
  guardrail_blocked: z.boolean().default(false),
  sources: z.array(ChatSourceSchema).default([]),
  context_used: z.array(z.string()).default([]),
  notice: z.string().nullable().optional(),
});
export type ChatResponse = z.infer<typeof ChatResponseSchema>;

export const ChatMessageSchema = z.object({
  id: z.string(),
  role: ChatRoleSchema,
  content: z.string(),
  timestamp: z.string(),
  provider: z.string().optional(),
  model: z.string().optional(),
  grounded_with_search: z.boolean().optional(),
  guardrail_blocked: z.boolean().optional(),
  sources: z.array(ChatSourceSchema).optional(),
  notice: z.string().nullable().optional(),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

