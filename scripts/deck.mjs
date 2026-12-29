import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const slideId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const imagePath = /^assets\/[a-z0-9][a-z0-9-]*\.(?:jpg|jpeg|png|webp)$/;
const plain = (value, max, required = false) => typeof value === 'string' && value.length <= max &&
  (!required || value.trim().length > 0) && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value);
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const keysMatch = (value, allowed) => Object.keys(value).every(key => allowed.includes(key));

export function parseSlide(raw, id, site) {
  const slide = JSON.parse(raw);
  if (!object(slide) || !keysMatch(slide, ['id','title','body','doc','artwork']) ||
      typeof id !== 'string' || id.length > 100 || !slideId.test(id) || slide.id !== id ||
      !plain(slide.title,140,true) || !plain(slide.body,1400) || (slide.doc!==undefined && !plain(slide.doc,8000))) {
    throw Error(`Invalid slide source for ${id}. Use id, title and body as plain text.`);
  }
  if (slide.artwork !== undefined) {
    const artwork = slide.artwork;
    if (!object(artwork) || !keysMatch(artwork,['src','alt']) || typeof artwork.src !== 'string' ||
        !imagePath.test(artwork.src) || !plain(artwork.alt,240,true)) throw Error(`Invalid artwork for ${id}.`);
    const file = join(site,artwork.src);
    if (!existsSync(file) || !lstatSync(file).isFile()) throw Error(`Artwork for ${id} is missing.`);
  }
  return slide;
}

export function buildDeck(root,revision) {
  const config = JSON.parse(readFileSync(join(root,'deck.source.json'),'utf8'));
  const publicBase = new URL(config.publicBase);
  if (publicBase.protocol !== 'https:' || !publicBase.pathname.endsWith('/') || publicBase.search || publicBase.hash ||
      !plain(config.title,140,true) || !plain(config.description,300,true) ||
      !Array.isArray(config.order) || new Set(config.order).size !== config.order.length) throw Error('Invalid deck configuration.');
  const source = join(root,'slides');
  const files = readdirSync(source,{withFileTypes:true});
  if (files.some(file=>!file.isFile() || !file.name.endsWith('.json'))) throw Error('Each slide must be a JSON file.');
  const byId = new Map(files.map(file=>{
    const id = file.name.slice(0,-5);
    return [id,parseSlide(readFileSync(join(source,file.name),'utf8'),id,join(root,'site'))];
  }));
  if (!byId.size || config.order.some(id=>!byId.has(id))) throw Error('The slide order references a missing slide.');
  const featured = new Set(config.order);
  const order = [...config.order,...[...byId.keys()].filter(id=>!featured.has(id)).sort()];
  const slides = order.map((id,index)=>{
    const url = new URL(publicBase);
    url.searchParams.set('slide',id);
    const {title,body,artwork}=byId.get(id);
    return {id,title,body,...(artwork ? {artwork} : {}),position:index+1,url:url.href};
  });
  return {schemaVersion:1,title:config.title,description:config.description,repository:config.repository,revision,slides};
}
