import { z } from 'zod';
import type { PublishVisibility } from '@/types/publish';

export const publishDetailsSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters.')
    .max(80, 'Title must be 80 characters or fewer.'),
  description: z
    .string()
    .trim()
    .min(20, 'Description must be at least 20 characters.')
    .max(400, 'Description must be 400 characters or fewer.'),
  category: z.enum(['Mobile Apps', 'Projects', 'Prototypes', 'Ideas'], {
    message: 'Please choose a category.',
  }),
  visibility: z.enum(['private', 'invite', 'public']).default('private'),
  license: z.enum(['proprietary', 'open', 'custom']).default('proprietary'),
  jurisdictions: z.array(z.enum(['US', 'EP', 'GB', 'DE', 'CN', 'IN', 'CA', 'AU', 'JP', 'KR'])).default(['US', 'EP', 'GB']),
  coAuthors: z.array(z.string().trim().min(2).max(120)).default([]),
});

export const publishAgreementSchema = z.object({
  agreement: z.literal(true, {
    message: 'You must confirm ownership and acknowledge the record cannot be deleted.',
  }),
});

export const publishFilesSchema = z.object({
  files: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        uri: z.string(),
        sizeBytes: z.number().max(100 * 1024 * 1024, 'Each file must be 100 MB or smaller.'),
        status: z.enum(['uploading', 'done', 'failed']),
      })
    )
    .min(1, 'Add at least one file to continue.')
    .max(10, 'You can add up to 10 files.'),
});

export type PublishDetailsFormInput = z.input<typeof publishDetailsSchema>;
export type PublishDetailsFormData = z.output<typeof publishDetailsSchema>;
export type PublishAgreementData = z.infer<typeof publishAgreementSchema>;
