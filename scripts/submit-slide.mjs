import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { parseSlide } from './deck.mjs';

const [file, mode, ...extra] = process.argv.slice(2);
if (!file || !file.endsWith('.json') || (mode && mode !== '--submit') || extra.length) {
  throw Error('Run node scripts/submit-slide.mjs <slide.json> [--submit].');
}
const repository = 'Fishbiscuit/what-is-pi-roam';
const name = 'what-is-pi-roam';
const gitHubUrl = `https://github.com/${repository}.git`;
const id = basename(file, '.json');
const slide = parseSlide(readFileSync(file,'utf8'),id,fileURLToPath(new URL('../site/',import.meta.url)));
const gh = (args,options = {})=>execFileSync('gh',args,{encoding:'utf8',timeout:30_000,...options}).trim();
const viewer = JSON.parse(gh(['api','user','--jq','{login,id}']));
if (!/^[a-zA-Z0-9-]+$/.test(viewer.login) || !Number.isSafeInteger(viewer.id)) throw Error('GitHub sign-in is required.');
const owner = viewer.login.toLowerCase()==='fishbiscuit';
if (!owner && id!==`gh-${viewer.id}`) throw Error(`This GitHub account contributes through gh-${viewer.id}.json.`);
const path = `slides/${id}.json`;
console.log(`${path} will be submitted to ${repository} as ${viewer.login}.\n${JSON.stringify(slide,null,2)}`);
if (mode !== '--submit') process.exit(0);

async function ensureFork() {
  if (owner) return repository;
  const fork = `${viewer.login}/${name}`;
  async function inspect() {
    const response = await fetch(`https://api.github.com/repos/${fork}`,{signal:AbortSignal.timeout(5000)});
    if (response.status===404) return;
    if (!response.ok) throw Error(`GitHub returned HTTP ${response.status} while checking the fork.`);
    const record = await response.json();
    if (record.parent?.full_name?.toLowerCase()!==repository.toLowerCase()) throw Error('The repository at the expected fork address belongs to another project.');
    return record.full_name;
  }
  const existing = await inspect();
  if (existing) return existing;
  gh(['api','--method','POST',`repos/${repository}/forks`,'-F','default_branch_only=true']);
  for (let attempt=0;attempt<5;attempt++) {
    const ready=await inspect();
    if (ready) return ready;
    await delay(1000);
  }
  throw Error('GitHub is still creating your fork. Check it and retry.');
}

const destination = await ensureFork();
const scratch = mkdtempSync(join(tmpdir(),'pi-roam-slide-pr-'));
const branch = `slide/${id}-${randomUUID().slice(0,8)}`;
const git = (args,options = {})=>(execFileSync('git',args,{cwd:scratch,encoding:'utf8',timeout:30_000,...options})??'').trim();
try {
  git(['clone','--quiet','--depth','1','--branch','main',gitHubUrl,'.']);
  const destinationFile = join(scratch,path);
  if (!slide.artwork && existsSync(destinationFile)) {
    const previous = parseSlide(readFileSync(destinationFile,'utf8'),id,join(scratch,'site'));
    if (previous.artwork) slide.artwork=previous.artwork;
  }
  writeFileSync(destinationFile,JSON.stringify(slide,null,2)+'\n');
  git(['add','--',path]);
  if (!git(['diff','--cached','--name-only'])) throw Error('This slide already matches the published source.');
  git(['-c',`user.name=${viewer.login}`,'-c',`user.email=${viewer.id}+${viewer.login}@users.noreply.github.com`,
    '-c','commit.gpgsign=false','commit','-m',`Propose slide: ${slide.title}`]);
  git(['-c','credential.helper=','-c','credential.helper=!gh auth git-credential','push',
    `https://github.com/${destination}.git`,`HEAD:refs/heads/${branch}`],{stdio:['ignore','ignore','inherit']});
  const url = gh(['pr','create','--repo',repository,'--base','main','--head',owner?branch:`${viewer.login}:${branch}`,
    '--title',`Slide: ${slide.title}`,'--body',`Proposes ${path} for the next edition. The linked Docs section is included in the same file.`]);
  console.log(url);
} catch (error) {
  console.error(`Submission did not finish. If the branch reached GitHub, check ${destination} for ${branch}.`);
  throw error;
} finally {
  rmSync(scratch,{recursive:true,force:true});
}
