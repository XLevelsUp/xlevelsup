import { describe, expect, it, vi } from 'vitest';
import { SignJWT } from 'jose';

vi.stubEnv('JWT_SECRET', 'test-secret-for-unit-tests-only');
const { createSession, verifySession } = await import('./auth');

const key = new TextEncoder().encode('test-secret-for-unit-tests-only');
const sign = (payload: Record<string, unknown>) =>
  new SignJWT(payload).setProtectedHeader({ alg: 'HS256' }).setExpirationTime('1h').sign(key);

describe('verifySession', () => {
  it('accepts a real ERP session', async () => {
    const token = await createSession({ id: 3, email: 'admin@example.com', role: 'admin' });
    expect(await verifySession(token)).toMatchObject({ userId: 3, role: 'admin' });
  });

  it('rejects an employee-portal token, even one whose job title is "admin"', async () => {
    const token = await sign({
      type: 'employee',
      id: 12,
      employee_id: 'XLU012',
      email: 'staff@example.com',
      role: 'admin', // a job title, not a permission
      require_password_change: false,
    });
    expect(await verifySession(token)).toBeNull();
  });

  it('keeps roles the database has that UserRole does not list, such as human_resources', async () => {
    const token = await sign({ userId: 5, email: 'hr@example.com', role: 'human_resources' });
    expect(await verifySession(token)).toMatchObject({ userId: 5, role: 'human_resources' });
  });

  it('rejects tokens without a numeric user id or a role', async () => {
    expect(await verifySession(await sign({ userId: '1', email: 'a@b.c', role: 'admin' }))).toBeNull();
    expect(await verifySession(await sign({ userId: 1, email: 'a@b.c' }))).toBeNull();
  });

  it('rejects a token signed with another key', async () => {
    const other = await new SignJWT({ userId: 1, email: 'a@b.c', role: 'admin' })
      .setProtectedHeader({ alg: 'HS256' })
      .sign(new TextEncoder().encode('some-other-secret'));
    expect(await verifySession(other)).toBeNull();
  });
});
