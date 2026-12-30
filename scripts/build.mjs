import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDeck } from './deck.mjs';

const root = fileURLToPath(new URL('../',import.meta.url));
const revision = process.env.GITHUB_SHA || execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
if (!/^[a-f0-9]{40}$/.test(revision)) throw Error('The deck needs a Git revision.');
const output = resolve(process.argv[2] ?? join(root,'dist'));
const site = join(root,'site');
const deck = buildDeck(root,revision);
const nativeEntry = join(site,'native-slides.tsx');
const nativeFiles = [
  'Editor.tsx', 'Canvas.tsx', 'Menus.tsx', 'Icon.tsx', 'Show.tsx',
  'model.mjs', 'editor.module.css', 'canvas.module.css',
];

function within(directory, filename) {
  const path = relative(directory,filename);
  return !isAbsolute(path) && path !== '..' && !path.startsWith(`..${sep}`);
}

async function bundleNativeSlides() {
  if (!existsSync(nativeEntry)) {
    if (process.env.REQUIRE_NATIVE_SLIDES === '1') throw Error('The public Slides editor entry is missing.');
    return [];
  }
  const canonical = resolve(root,'../../slides-app');
  const snapshot = join(root,'native-slides-source');
  const source = process.env.NATIVE_SLIDES_SOURCE
    ? resolve(process.env.NATIVE_SLIDES_SOURCE)
    : existsSync(join(canonical,'Editor.tsx')) ? canonical : snapshot;
  const checked = new Set();
  for (const filename of nativeFiles) {
    const path = join(source,filename);
    if (!existsSync(path) || !lstatSync(path).isFile()) {
      throw Error(`Slides editor source ${filename} is missing. Provide the canonical slides-app or the release snapshot.`);
    }
    checked.add(realpathSync(path));
  }
  let build;
  try {
    ({build} = await import('esbuild'));
  } catch {
    throw Error('Install build dependencies with npm ci --ignore-scripts to bundle the Slides editor.');
  }

  const result = await build({
    absWorkingDir: root,
    entryPoints: [nativeEntry],
    outfile: join(output,'native-slides.js'),
    bundle: true,
    platform: 'browser',
    format: 'esm',
    target: 'es2022',
    minify: true,
    legalComments: 'eof',
    jsx: 'automatic',
    loader: { '.module.css': 'local-css' },
    alias: {
      '@native-slides/Editor': join(source,'Editor.tsx'),
      '@native-slides/model': join(source,'model.mjs'),
      react: join(root,'node_modules','react'),
      'react-dom': join(root,'node_modules','react-dom'),
    },
    define: { 'process.env.NODE_ENV': '"production"' },
    metafile: true,
    write: false,
  });
  const publicInputs = [realpathSync(site),realpathSync(join(root,'node_modules'))];
  for (const input of Object.keys(result.metafile.inputs)) {
    const path = realpathSync(resolve(root,input));
    if (!checked.has(path) && !publicInputs.some(directory => within(directory,path))) {
      throw Error(`Unexpected non-public Slides editor dependency: ${input}`);
    }
  }
  return result.outputFiles;
}

async function bundlePiAgent() {
  const {build} = await import('esbuild');
  const result = await build({
    absWorkingDir: root,
    stdin: {
      contents: [
        "export {Agent} from '@earendil-works/pi-agent-core';",
        "export {createAssistantMessageEventStream} from '@earendil-works/pi-ai/utils/event-stream';",
      ].join('\n'),
      resolveDir: root,
      sourcefile: 'pi-agent-browser.js',
    },
    outfile: join(output,'vendor','pi-agent-core.js'),
    bundle: true,
    platform: 'browser',
    format: 'esm',
    target: 'es2022',
    minify: true,
    legalComments: 'eof',
    write: false,
  });
  return result.outputFiles;
}

function copyStatic(from, to) {
  const info = lstatSync(from);
  if (info.isDirectory()) {
    mkdirSync(to,{recursive:true});
    for (const child of readdirSync(from)) copyStatic(join(from,child),join(to,child));
  } else if (info.isFile()) {
    if (extname(from) !== '.tsx' && from !== join(site,'native-slides.css')) cpSync(from,to);
  } else throw Error(`Unexpected static file type at ${from}`);
}

const [nativeBundles, piBundles] = await Promise.all([bundleNativeSlides(), bundlePiAgent()]);
copyStatic(site,output);
const vendor = join(output,'vendor');
mkdirSync(vendor,{recursive:true});
for (const file of [...nativeBundles, ...piBundles]) writeFileSync(file.path,file.contents);
const webLlm = join(root,'node_modules','@mlc-ai','web-llm');
const browserRuntime = join(webLlm,'lib','index.js');
if (existsSync(browserRuntime)) {
  cpSync(browserRuntime,join(vendor,'web-llm.js'));
  cpSync(join(webLlm,'LICENSE'),join(vendor,'web-llm.LICENSE'));
}
writeFileSync(join(output,'deck.json'),JSON.stringify(deck,null,2)+'\n');
console.log(`Built ${deck.slides.length} slides from ${revision.slice(0,12)}.`);
