import { SignJWT } from 'jose';
import { beforeAll, describe, expect, it } from 'vitest';
import { createPreviewToken, verifyPreviewToken } from './preview';

beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret-for-preview-tokens-only';
});

describe('preview tokens', () => {
  it('round-trips the article id', async () => {
    expect(await verifyPreviewToken(await createPreviewToken(42))).toBe(42);
  });

  it('rejects tampered and garbage tokens', async () => {
    const token = await createPreviewToken(42);
    expect(await verifyPreviewToken(`${token.slice(0, -4)}abcd`)).toBeNull();
    expect(await verifyPreviewToken('not-a-token')).toBeNull();
  });

  it('rejects a token signed with the plain login secret (it can never be a login, and a login can never be a preview)', async () => {
    const loginKey = new TextEncoder().encode(process.env.JWT_SECRET);
    const forged = await new SignJWT({ type: 'blog-preview', pid: 42 }).setProtectedHeader({ alg: 'HS256' }).setExpirationTime('1h').sign(loginKey);
    expect(await verifyPreviewToken(forged)).toBeNull();
  });

  it('rejects expired tokens', async () => {
    const key = new TextEncoder().encode(`${process.env.JWT_SECRET}:blog-preview:v1`);
    const expired = await new SignJWT({ type: 'blog-preview', pid: 42 }).setProtectedHeader({ alg: 'HS256' }).setExpirationTime(Math.floor(Date.now() / 1000) - 60).sign(key);
    expect(await verifyPreviewToken(expired)).toBeNull();
  });
});
