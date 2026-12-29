import { execFileSync } from 'node:child_process';
import { cpSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDeck } from './deck.mjs';

const root = fileURLToPath(new URL('../',import.meta.url));
const revision = process.env.GITHUB_SHA || execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
if (!/^[a-f0-9]{40}$/.test(revision)) throw Error('The deck needs a Git revision.');
const output = resolve(process.argv[2] ?? join(root,'dist'));
const site = join(root,'site');
const deck = buildDeck(root,revision);

function copyStatic(from, to) {
  const info = lstatSync(from);
  if (info.isDirectory()) {
    mkdirSync(to,{recursive:true});
    for (const child of readdirSync(from)) copyStatic(join(from,child),join(to,child));
  } else if (info.isFile()) {
    cpSync(from,to);
  } else throw Error(`Unexpected static file type at ${from}`);
}

copyStatic(site,output);
writeFileSync(join(output,'deck.json'),JSON.stringify(deck,null,2)+'\n');
console.log(`Built ${deck.slides.length} slides from ${revision.slice(0,12)}.`);
