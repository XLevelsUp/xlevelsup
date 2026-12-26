'use client';

/**
 * Uploads one image to the blog-images bucket: the server checks access, type
 * and size and returns a one-time upload link; the browser then sends the file
 * straight to Supabase Storage (so the 5 MB limit isn't capped by the server's
 * request size). Resolves to the stored path and its public URL.
 */

import { createBlogImageUploadAction } from '@/actions/blog';
import { BLOG_IMAGE_MAX_BYTES, BLOG_IMAGE_TYPES } from '@/lib/blog/types';

export const BLOG_IMAGE_ACCEPT = BLOG_IMAGE_TYPES.join(',');

export async function uploadBlogImage(file: File): Promise<{ path: string; url: string }> {
  if (!(BLOG_IMAGE_TYPES as readonly string[]).includes(file.type)) throw new Error('Images must be JPG, PNG, WebP or AVIF.');
  if (file.size > BLOG_IMAGE_MAX_BYTES) throw new Error('Images can be up to 5 MB.');

  const ticket = await createBlogImageUploadAction({ type: file.type, size: file.size });
  if (!ticket.success) throw new Error(ticket.error);

  const res = await fetch(ticket.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type, 'x-upsert': 'false' },
    body: file,
  });
  if (!res.ok) throw new Error('The image could not be uploaded. Please try again.');
  return { path: ticket.path, url: ticket.publicUrl };
}

/** Opens the file picker and resolves with the chosen file (or null if cancelled). */
export function pickImageFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = BLOG_IMAGE_ACCEPT;
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.addEventListener('cancel', () => resolve(null));
    input.click();
  });
}
