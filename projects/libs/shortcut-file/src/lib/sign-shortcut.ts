import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

interface SignOptions {
  inputPath: string;
  displayName: string;
  outputPath: string;
}

interface ShortcutyResponse {
  success: boolean;
  file?: {
    content_base64: string;
    filename: string;
    input_sha256: string;
    signed_sha256: string;
    signing_mode: string;
  };
  error?: string;
}

const SIGNING_ENDPOINT = process.env['SHORTCUTY_SIGN_URL'] ?? 'https://sign.shortcuty.app/api/v1/sign?response=json';

/**
 * Signing is delegated to the Shortcuty service, which notarizes through iCloud on its own Mac.
 * That removes the need for a local Mac signed into iCloud and lets CI sign and publish releases.
 *
 * Privacy: the complete unsigned shortcut is uploaded to Shortcuty. Keep secrets and personal
 * data out of shortcut sources - use import questions or references to on-device shortcuts for
 * anything private. The response is verified before writing: it must be an AEA1 signed archive
 * and its reported input hash must match the file we sent.
 */
export async function signShortcut({ inputPath, displayName, outputPath }: SignOptions): Promise<string> {
  const unsigned = await readFile(inputPath);
  const inputSha256 = createHash('sha256').update(unsigned).digest('hex');

  const form = new FormData();
  form.append('file', new Blob([unsigned], { type: 'application/octet-stream' }), `${displayName}.shortcut`);

  // Shortcuty's API requires a descriptive User-Agent; without one its Cloudflare front door
  // answers CI runners with a browser challenge page instead of the API.
  const response = await fetch(SIGNING_ENDPOINT, {
    method: 'POST',
    body: form,
    headers: { 'User-Agent': 'ios-shortcuts-ci/1.0' },
  });
  if (!response.ok) {
    throw new Error(`Shortcuty signing failed with HTTP ${response.status}: ${(await response.text()).slice(0, 200)}`);
  }

  const payload = (await response.json()) as ShortcutyResponse;
  if (!payload.success || payload.file === undefined) {
    throw new Error(`Shortcuty signing failed: ${payload.error ?? 'unknown error'}`);
  }
  if (payload.file.input_sha256 !== inputSha256) {
    throw new Error('Shortcuty signed a different file than the one uploaded (input hash mismatch)');
  }

  const signed = Buffer.from(payload.file.content_base64, 'base64');
  if (signed.subarray(0, 4).toString('ascii') !== 'AEA1') {
    throw new Error('Shortcuty response is not a signed shortcut (missing AEA1 header)');
  }
  const signedSha256 = createHash('sha256').update(signed).digest('hex');
  if (payload.file.signed_sha256 !== signedSha256) {
    throw new Error('Shortcuty response hash mismatch for the signed file');
  }

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, signed);

  return signedSha256;
}
