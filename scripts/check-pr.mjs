import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseSlide } from './deck.mjs';

const {pull_request:pr,repository} = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
const token = process.env.GITHUB_TOKEN;
const base = repository.full_name;
const head = pr.head.sha;
const site = fileURLToPath(new URL('../site/',import.meta.url));
const context = 'deck/contribution';
const owner = pr.user.id === repository.owner.id;
const authorFile = `slides/gh-${pr.user.id}.json`;

async function api(path, input) {
  const response = await fetch('https://api.github.com'+path,{
    method:input?'POST':'GET',
    headers:{Accept:'application/vnd.github+json',Authorization:`Bearer ${token}`,
      ...(input?{'Content-Type':'application/json'}:{})},
    ...(input?{body:JSON.stringify(input)}:{}),
    redirect:'error',signal:AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw Error(`GitHub returned HTTP ${response.status}.`);
  return response.json();
}

let state = 'success';
try {
  const files = await api(`/repos/${base}/pulls/${pr.number}/files?per_page=100`);
  if (!owner && (pr.changed_files!==1 || files.length!==1 || files[0].filename!==authorFile ||
      !['added','modified'].includes(files[0].status))) {
    throw Error(`Contributor PRs may add or update only ${authorFile}.`);
  }
  if (pr.changed_files>100) throw Error('Split this deck change into smaller pull requests.');
  for (const file of files) {
    if (!file.filename.startsWith('slides/') || file.status==='removed') continue;
    const id = /^slides\/([a-z0-9]+(?:-[a-z0-9]+)*)\.json$/.exec(file.filename)?.[1];
    if (!id) throw Error('Each contribution must use a stable slide ID and a JSON source file.');
    const source = await api(`/repos/${pr.head.repo.full_name}/contents/${file.filename}?ref=${head}`);
    if (source.type!=='file'||source.encoding!=='base64'||source.size>64_000||typeof source.content!=='string') {
      throw Error('Slide source must be a regular JSON file under 64 KB.');
    }
    parseSlide(Buffer.from(source.content,'base64').toString('utf8'),id,site);
  }
} catch (error) {
  console.error(error.message);
  state = 'failure';
}

await api(`/repos/${base}/statuses/${head}`,{state,context,description:state==='success'
  ? 'Slide contribution matches the repository rules'
  : 'Slide contribution needs review or a corrected file'});
if (state==='failure') process.exitCode=1;
