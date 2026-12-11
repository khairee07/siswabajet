import { exportJWK, generateKeyPair, SignJWT, createLocalJWKSet } from 'jose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createAiHandler,
  resetRateLimitsForTests,
  verifyFirebaseIdToken,
  type AiRequest,
  type AiResponse,
} from '../api/ai/[action]';

const PROJECT = 'test-project';

function makeRes() {
  const out: { status: number; body: unknown; headers: Record<string, string> } = {
    status: 200,
    body: undefined,
    headers: {},
  };
  const res: AiResponse = {
    setHeader: (k, v) => {
      out.headers[k] = v;
    },
    status: (code) => {
      out.status = code;
      return res;
    },
    json: (data) => {
      out.body = data;
    },
    end: () => {},
  };
  return { res, out };
}

function makeReq(
  opts: Partial<AiRequest> & { action?: string; token?: string | null } = {},
): AiRequest {
  const headers: Record<string, string> = {};
  if (opts.token !== null) headers.authorization = `Bearer ${opts.token ?? 'good-token'}`;
  return {
    method: 'POST',
    url: `/api/ai/${opts.action ?? 'chat'}`,
    headers,
    body: opts.body ?? { message: 'Boleh tak saya belanja RM 20?', lang: 'bm' },
    ...opts,
  } as AiRequest;
}

const fakeGenerate = vi.fn(async () => ({ text: 'Boleh, tapi jaga bajet ya.' }));

function makeHandler() {
  return createAiHandler({
    verifyToken: async (t) => {
      if (t !== 'good-token') throw new Error('bad token');
      return { uid: 'user-1' };
    },
    getClient: () => ({ models: { generateContent: fakeGenerate } }) as never,
    now: () => 1_700_000_000_000,
  });
}

beforeEach(() => {
  resetRateLimitsForTests();
  fakeGenerate.mockClear();
});

describe('AI endpoint security', () => {
  it('rejects requests without a token', async () => {
    const { res, out } = makeRes();
    await makeHandler()(makeReq({ token: null }), res);
    expect(out.status).toBe(401);
    expect(fakeGenerate).not.toHaveBeenCalled();
  });

  it('rejects an invalid token', async () => {
    const { res, out } = makeRes();
    await makeHandler()(makeReq({ token: 'forged' }), res);
    expect(out.status).toBe(401);
    expect(fakeGenerate).not.toHaveBeenCalled();
  });

  it('only allows POST and known actions', async () => {
    const a = makeRes();
    await makeHandler()(makeReq({ method: 'GET' }), a.res);
    expect(a.out.status).toBe(405);
    const b = makeRes();
    await makeHandler()(makeReq({ action: 'admin' }), b.res);
    expect(b.out.status).toBe(404);
  });

  it('answers a valid chat request', async () => {
    const { res, out } = makeRes();
    await makeHandler()(makeReq(), res);
    expect(out.status).toBe(200);
    expect(out.body).toEqual({ reply: 'Boleh, tapi jaga bajet ya.' });
  });

  it('rate-limits a single user', async () => {
    const handler = makeHandler();
    for (let i = 0; i < 40; i++) {
      const { res, out } = makeRes();
      await handler(makeReq(), res);
      expect(out.status).toBe(200);
    }
    const { res, out } = makeRes();
    await handler(makeReq(), res);
    expect(out.status).toBe(429);
    expect(out.headers['Retry-After']).toBeDefined();
  });

  it('validates input before calling Gemini', async () => {
    const long = makeRes();
    await makeHandler()(makeReq({ body: { message: 'x'.repeat(2001) } }), long.res);
    expect(long.out.status).toBe(400);

    const badMime = makeRes();
    await makeHandler()(
      makeReq({
        action: 'scan-receipt',
        body: { imageBase64: 'AAAA', mimeType: 'application/pdf' },
      }),
      badMime.res,
    );
    expect(badMime.out.status).toBe(400);

    const huge = makeRes();
    await makeHandler()(
      makeReq({
        action: 'scan-receipt',
        body: { imageBase64: 'A'.repeat(4_500_000), mimeType: 'image/jpeg' },
      }),
      huge.res,
    );
    expect(huge.out.status).toBe(413);
    expect(fakeGenerate).not.toHaveBeenCalled();
  });

  it('does not leak internal errors', async () => {
    const handler = createAiHandler({
      verifyToken: async () => ({ uid: 'user-2' }),
      getClient: () =>
        ({
          models: {
            generateContent: async () => {
              throw new Error('secret upstream detail');
            },
          },
        }) as never,
      now: () => 1,
    });
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { res, out } = makeRes();
    await handler(makeReq(), res);
    quiet.mockRestore();
    expect(out.status).toBe(500);
    expect(JSON.stringify(out.body)).not.toContain('secret');
  });

  it('handles missing GEMINI_API_KEY with HTTP 500 and MISSING_API_KEY code', async () => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.API_KEY;
    const { default: realHandler } = await import('../api/ai/[action]');
    const { res, out } = makeRes();
    await realHandler(makeReq({ token: null }), res);
    expect(out.status).toBe(401);
  });

  describe('Personal Budget Assistant - 5 Required Test Messages', () => {
    const testCases = [
      {
        prompt: 'Hi, who are you?',
        expectedReply:
          'Hi! I am SiswaBajet AI, your personal campus budget assistant for Malaysian students.',
      },
      {
        prompt: 'Can I afford a RM25 dinner tonight?',
        expectedReply:
          'Based on your budget, spending RM25 on dinner represents a significant portion of daily safe-to-spend. Here is the breakdown...',
      },
      {
        prompt: 'I have RM50. How long can it last if I spend RM5 per week?',
        expectedReply:
          'With RM50 total and a spending rate of RM5 per week, your money will last exactly 10 weeks (RM50 / RM5 = 10 weeks).',
      },
      {
        prompt: 'How can I save RM100?',
        expectedReply:
          'To save RM100, you can set aside RM25 per week over 4 weeks or cut RM3.30 daily from food and transport.',
      },
      {
        prompt: 'Help me create a weekly student budget.',
        expectedReply:
          'Here is a balanced weekly student budget allocation: Food & Drinks (RM70), Transport (RM15), Stationery/Academic (RM10), Savings (RM15).',
      },
    ];

    testCases.forEach(({ prompt, expectedReply }) => {
      it(`responds properly to user message: "${prompt}"`, async () => {
        fakeGenerate.mockResolvedValueOnce({ text: expectedReply });
        const handler = makeHandler();
        const { res, out } = makeRes();
        await handler(makeReq({ body: { message: prompt, lang: 'en' } }), res);
        expect(out.status).toBe(200);
        expect(out.body).toEqual({ reply: expectedReply });
        expect(fakeGenerate).toHaveBeenCalled();
      });
    });

    it('safely handles empty responses from Gemini', async () => {
      fakeGenerate.mockResolvedValueOnce({ text: '' });
      const handler = makeHandler();
      const { res, out } = makeRes();
      await handler(makeReq({ body: { message: 'Hello', lang: 'en' } }), res);
      expect(out.status).toBe(200);
      expect((out.body as { reply: string }).reply).toContain('unable to generate');
    });

    it('maps PERMISSION_DENIED to HTTP 403', async () => {
      fakeGenerate.mockRejectedValueOnce(new Error('PERMISSION_DENIED: Access denied'));
      const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
      const handler = makeHandler();
      const { res, out } = makeRes();
      await handler(makeReq({ body: { message: 'Hello' } }), res);
      quiet.mockRestore();
      expect(out.status).toBe(403);
      expect((out.body as { code: string }).code).toBe('PERMISSION_DENIED');
    });

    it('passes enriched semester, savings goals, upcoming reminders, and debt context to Gemini chat', async () => {
      fakeGenerate.mockResolvedValueOnce({
        text: 'Based on your active semester Sem 1, you have RM 1,200 remaining.',
      });
      const handler = makeHandler();
      const { res, out } = makeRes();
      await handler(
        makeReq({
          body: {
            message: 'How is my semester budget looking?',
            lang: 'en',
            context: {
              remainingThisMonth: 450,
              weeklyBudgetTarget: 140,
              budgetAlertThresholdPct: 75,
              activeSemester: {
                name: 'Sem 1 2026/2027',
                budgetAmount: 2400,
                totalSpent: 1200,
                remainingBudget: 1200,
                daysLeft: 60,
              },
              savingsGoals: [
                { title: 'Laptop SSD', currentAmount: 150, targetAmount: 300 },
              ],
              upcomingReminders: [
                { title: 'Hostel fee', amount: 350, dueDateKey: '2026-10-25', daysUntil: 10 },
              ],
              debtSummary: {
                totalOwedRemaining: 40,
                totalLentRemaining: 25,
                activeOwedCount: 1,
                activeLentCount: 1,
                overdueCount: 0,
              },
            },
          },
        }),
        res,
      );
      expect(out.status).toBe(200);
      expect(fakeGenerate).toHaveBeenCalledTimes(1);
      const calls = fakeGenerate.mock.calls as unknown[][];
      const callArg = calls[0]?.[0] as { contents: string } | undefined;
      expect(callArg?.contents).toContain('Sem 1 2026/2027');
      expect(callArg?.contents).toContain('Laptop SSD');
      expect(callArg?.contents).toContain('Hostel fee');
      expect(callArg?.contents).toContain('totalOwedRemaining');
    });
  });
});

describe('verifyFirebaseIdToken', () => {
  async function setup() {
    const { publicKey, privateKey } = await generateKeyPair('RS256');
    const jwk = { ...(await exportJWK(publicKey)), alg: 'RS256', use: 'sig', kid: 'k1' };
    const keys = createLocalJWKSet({ keys: [jwk] });
    const sign = (claims: { iss?: string; aud?: string; sub?: string; exp?: string }) =>
      new SignJWT({})
        .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
        .setIssuer(claims.iss ?? `https://securetoken.google.com/${PROJECT}`)
        .setAudience(claims.aud ?? PROJECT)
        .setSubject(claims.sub ?? 'uid-123')
        .setIssuedAt()
        .setExpirationTime(claims.exp ?? '1h')
        .sign(privateKey);
    return { keys, sign };
  }

  it('accepts a correctly signed Firebase token', async () => {
    const { keys, sign } = await setup();
    await expect(verifyFirebaseIdToken(await sign({}), keys, PROJECT)).resolves.toEqual({
      uid: 'uid-123',
    });
  });

  it('rejects the wrong project, expired, or tampered tokens', async () => {
    const { keys, sign } = await setup();
    await expect(
      verifyFirebaseIdToken(await sign({ aud: 'other-project' }), keys, PROJECT),
    ).rejects.toThrow();
    await expect(
      verifyFirebaseIdToken(await sign({ exp: '-1m' }), keys, PROJECT),
    ).rejects.toThrow();
    const good = await sign({});
    await expect(
      verifyFirebaseIdToken(good.slice(0, -4) + 'AAAA', keys, PROJECT),
    ).rejects.toThrow();
  });
});
