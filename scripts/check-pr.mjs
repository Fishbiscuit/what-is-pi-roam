import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseSlide } from './deck.mjs';

const {pull_request:pr,repository} = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
const token = process.env.GITHUB_TOKEN;
const base = repository.full_name;
const baseCommit = pr.base.sha;
const head = pr.head.sha;
const site = fileURLToPath(new URL('../site/',import.meta.url));
const commit = /^[0-9a-f]{40}$/;
const slideFile = /^slides\/([a-z0-9]+(?:-[a-z0-9]+)*)\.json$/;

async function api(path) {
  const response = await fetch('https://api.github.com'+path,{
    headers:{Accept:'application/vnd.github+json',Authorization:`Bearer ${token}`},
    redirect:'error',signal:AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw Error(`GitHub returned HTTP ${response.status}.`);
  return response.json();
}

try {
  if (!commit.test(baseCommit) || !commit.test(head)) throw Error('The contribution must name exact Git commits.');
  // A pull request's live file list can advance while an older check is still running.
  // Validate the same immutable revisions used for this check and the content read below.
  const comparison = await api(`/repos/${base}/compare/${baseCommit}...${head}?per_page=1`);
  const {files} = comparison;
  if (!Array.isArray(files) || !files.length) throw Error('No contribution changes were found.');
  // Maintainers use branches in the deck repository for broader changes to the site and checks.
  if (pr.head.repo.id !== repository.id && (files.length !== 1 || !slideFile.test(files[0].filename) ||
      !['added','modified'].includes(files[0].status))) {
    throw Error('A contribution must add or update one slide JSON file in slides/.');
  }
  if (files.length>100) throw Error('Split this deck change into smaller pull requests.');
  for (const file of files) {
    if (!file.filename.startsWith('slides/') || file.status==='removed') continue;
    const id = slideFile.exec(file.filename)?.[1];
    if (!id) throw Error('Each contribution must use a stable slide ID and a JSON source file.');
    const source = await api(`/repos/${pr.head.repo.full_name}/contents/${file.filename}?ref=${head}`);
    if (source.type!=='file'||source.sha!==file.sha||source.encoding!=='base64'||source.size>64_000||typeof source.content!=='string') {
      throw Error('Slide source must be a regular JSON file under 64 KB.');
    }
    parseSlide(Buffer.from(source.content,'base64').toString('utf8'),id,site);
  }
  console.log('The slide contribution matches the repository rules.');
} catch (error) {
  console.error(error.message);
  process.exitCode=1;
}
