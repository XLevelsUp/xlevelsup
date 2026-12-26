/**
 * Private preview links: a signed token naming one article, valid for 1 hour.
 * The website's preview page sends the token back to the admin app's public
 * preview endpoint, which checks it here and returns the article whatever its
 * status. The website never needs a secret of its own.
 *
 * Signed with a key derived from JWT_SECRET but different from it, so a
 * preview token can never pass as an ERP or employee-portal login (those
 * verifiers would also reject it for carrying `type`).
 */

import { SignJWT, jwtVerify } from 'jose';

const PREVIEW_TTL = '1h';
const TYPE = 'blog-preview';

function previewKey(): Uint8Array {
  const base = process.env.JWT_SECRET;
  if (!base && process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET is not set');
  return new TextEncoder().encode(`${base || 'xlevelsup-dev-only'}:${TYPE}:v1`);
}

export async function createPreviewToken(postId: number): Promise<string> {
  return new SignJWT({ type: TYPE, pid: postId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(PREVIEW_TTL)
    .sign(previewKey());
}

/** The article id the token was made for, or null if it's invalid or expired. */
export async function verifyPreviewToken(token: string): Promise<number | null> {
  try {
    const { payload } = await jwtVerify(token, previewKey(), { algorithms: ['HS256'] });
    if (payload.type !== TYPE || typeof payload.pid !== 'number' || !Number.isInteger(payload.pid) || payload.pid <= 0) return null;
    return payload.pid;
  } catch {
    return null;
  }
}
