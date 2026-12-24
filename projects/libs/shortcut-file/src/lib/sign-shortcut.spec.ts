import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { signShortcut } from './sign-shortcut';

const UNSIGNED = Buffer.from('unsigned plist payload');
const SIGNED = Buffer.from('AEA1 signed payload');
const sha256 = (data: Buffer) => createHash('sha256').update(data).digest('hex');

function shortcutyResponse(overrides: Record<string, unknown> = {}): Response {
  return new Response(
    JSON.stringify({
      success: true,
      file: {
        content_base64: SIGNED.toString('base64'),
        filename: 'AI Response.shortcut',
        input_sha256: sha256(UNSIGNED),
        signed_sha256: sha256(SIGNED),
        signing_mode: 'anyone',
        ...overrides,
      },
    }),
    { status: 200, headers: { 'content-type': 'application/json' } },
  );
}

describe('signShortcut', () => {
  let dir: string;
  let inputPath: string;
  let outputPath: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'sign-shortcut-spec-'));
    inputPath = join(dir, 'ai-response.plist');
    outputPath = join(dir, 'dist', 'AI.Response.shortcut');
    await writeFile(inputPath, UNSIGNED);
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    await rm(dir, { recursive: true, force: true });
  });

  it('should sign through Shortcuty and write the signed file, on any platform and in CI', async () => {
    const fetchMock = vi.fn().mockResolvedValue(shortcutyResponse());
    vi.stubGlobal('fetch', fetchMock);

    await expect(signShortcut({ inputPath, displayName: 'AI Response', outputPath })).resolves.toBe(sha256(SIGNED));
    await expect(readFile(outputPath)).resolves.toEqual(SIGNED);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('sign.shortcuty.app'),
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('should reject when Shortcuty signed a different file than the one uploaded', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(shortcutyResponse({ input_sha256: sha256(SIGNED) })));

    await expect(signShortcut({ inputPath, displayName: 'AI Response', outputPath })).rejects.toThrow(
      'input hash mismatch',
    );
  });

  it('should reject a response that is not a signed shortcut', async () => {
    const notSigned = Buffer.from('plain plist');
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          shortcutyResponse({ content_base64: notSigned.toString('base64'), signed_sha256: sha256(notSigned) }),
        ),
    );

    await expect(signShortcut({ inputPath, displayName: 'AI Response', outputPath })).rejects.toThrow('AEA1');
  });

  it('should surface an HTTP failure from Shortcuty', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('nope', { status: 502 })));

    await expect(signShortcut({ inputPath, displayName: 'AI Response', outputPath })).rejects.toThrow('HTTP 502');
  });
});
