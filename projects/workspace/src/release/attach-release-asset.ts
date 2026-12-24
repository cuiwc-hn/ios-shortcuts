import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { bash } from './bash';
import { parseReleaseTag, toAssetName } from './release-urls';
import { loadShortcutProjects } from './shortcut-projects';

/** The asset must be the released source itself, so it is signed only from a clean checkout of the tag. */
async function assertCheckedOutAt(tag: string): Promise<void> {
  const [head, tagged, changes] = await Promise.all([
    bash()`git rev-parse HEAD`,
    bash()`git rev-parse ${`${tag}^{commit}`}`,
    bash()`git status --porcelain`,
  ]);
  if (head.toString() !== tagged.toString()) {
    throw new Error(`HEAD is not ${tag} - run \`git switch --detach ${tag}\` first`);
  }

  if (changes.toString()) {
    throw new Error(`The working tree has changes - sign only a clean checkout of ${tag}`);
  }
}

interface GitHubRelease {
  id: number;
  assets: { id: number; name: string }[];
}

/**
 * Uploads through the REST API instead of the `gh` CLI, which the self-hosted NAS runner image
 * does not carry. The token comes from the workflow's GITHUB_TOKEN (contents + actions write).
 */
async function githubApi(path: string, init: RequestInit = {}): Promise<Response> {
  const token = process.env['GH_TOKEN'] ?? process.env['GITHUB_TOKEN'];
  if (!token) {
    throw new Error('GH_TOKEN or GITHUB_TOKEN must be set to attach the signed asset');
  }
  const response = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'User-Agent': 'ios-shortcuts-ci/1.0',
      'X-GitHub-Api-Version': '2022-11-28',
      ...init.headers,
    },
  });
  if (!response.ok) {
    throw new Error(`GitHub API ${init.method ?? 'GET'} ${path} failed with HTTP ${response.status}: ${(await response.text()).slice(0, 200)}`);
  }
  return response;
}

async function uploadAsset(repo: string, tag: string, asset: string): Promise<void> {
  const release = (await (await githubApi(`/repos/${repo}/releases/tags/${encodeURIComponent(tag)}`)).json()) as GitHubRelease;
  const name = basename(asset);
  const existing = release.assets.find((candidate) => candidate.name === name);
  if (existing) {
    await githubApi(`/repos/${repo}/releases/assets/${existing.id}`, { method: 'DELETE' });
  }

  const token = process.env['GH_TOKEN'] ?? process.env['GITHUB_TOKEN'];
  const upload = await fetch(
    `https://uploads.github.com/repos/${repo}/releases/${release.id}/assets?name=${encodeURIComponent(name)}`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/octet-stream',
        'User-Agent': 'ios-shortcuts-ci/1.0',
      },
      body: await readFile(asset),
    },
  );
  if (!upload.ok) {
    throw new Error(`Uploading ${name} failed with HTTP ${upload.status}: ${(await upload.text()).slice(0, 200)}`);
  }
}

/** Signs the tagged shortcut via Shortcuty, attaches it to its release, and has CI point shortcuts.json at it. */
export async function attachReleaseAsset(root: string, tag: string): Promise<string> {
  const { name, version } = parseReleaseTag(tag);
  await assertCheckedOutAt(tag);

  const project = (await loadShortcutProjects()).find((shortcut) => shortcut.name === name);
  if (!project) {
    throw new Error(`${name} is not a shortcut in this workspace`);
  }

  await bash()`pnpm exec nx run ${`${name}:sign:ci`} -- --version ${version}`;
  const asset = join(root, 'dist', name, toAssetName(project.displayName));
  if (!existsSync(asset)) {
    throw new Error(`sign:ci did not write ${asset}`);
  }

  const repo = process.env['GITHUB_REPOSITORY'];
  if (!repo) {
    throw new Error('GITHUB_REPOSITORY must be set to attach the signed asset');
  }
  await uploadAsset(repo, tag, asset);
  await githubApi(`/repos/${repo}/actions/workflows/sync-readme.yaml/dispatches`, {
    method: 'POST',
    body: JSON.stringify({ ref: 'master' }),
  });

  return asset;
}
