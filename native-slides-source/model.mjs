// All dimensions and font sizes are in points on a 10 × 5.625 inch page.
const title=['title',24.54,35.04,670.91,45.09,28];
const body=['body',24.54,90.75,670.91,269.01,18];
const layouts={
  'Title slide':[['title',24.54,58.63,670.91,161.62,52,'center','bottom'],['subtitle',24.54,223.16,670.91,62.41,28,'center']],
  'Section header':[['title',24.54,169.36,670.91,66.28,36,'center','middle']],
  'Title and body':[title,body],
  'Title and two columns':[title,['body',24.54,90.75,314.95,269,14],['body',380.5,90.75,314.95,269,14]],
  'Title only':[title],
  'One column text':[['title',24.54,43.75,221.1,59.5,24,'left','bottom'],['body',24.54,109.42,221.1,250.35,12]],
  'Main point':[['title',38.6,35.44,501.4,322.11,48,'left','middle']],
  'Section title and description':[['title',20.91,97.1,318.52,116.72,42,'center','bottom'],['subtitle',20.91,220.71,318.52,97.25,21,'center'],['body',388.94,57.01,302.13,290.95,18,'left','middle']],
  Caption:[['body',24.54,333.12,472.35,47.65,18,'left','middle']],
  'Big number':[['title',24.54,87.1,670.91,154.61,120,'center','bottom'],['body',24.54,248.21,670.91,102.43,18,'center']],
  Blank:[]
};
export const layoutNames=Object.keys(layouts);
export const fonts=['Arial','Georgia','Helvetica','Times New Roman','Trebuchet MS','Verdana','Courier New'];
export const id=()=>crypto.randomUUID();
export function object(kind,x=210,y=155,w=230,h=kind==='text'?42:90,rotation=0) {
  return {id:id(),kind,x,y,w,h,rotation,text:'',size:18,font:'Arial',color:'#000000',
    bold:false,italic:false,underline:false,align:'left',valign:'top',
    fill:kind==='rect'||kind==='ellipse'?'#c9daf8':'transparent',stroke:kind==='text'?'transparent':'#434343'};
}
export function newSlide(layout='Title and body') {
  return {id:id(),layout,background:'#ffffff',notes:'',objects:layouts[layout].map(
    ([role,x,y,w,h,size,align='left',valign='top'])=>({...object('text',x,y,w,h),size,align,valign,
      role,color:role==='title'?'#000000':'#595959',placeholder:'Click to add '+(role==='body'?'text':role)}))};
}
export const blankDeck=()=>({title:'Untitled presentation',slides:[newSlide('Title slide')]});
export function applyLayout(slide,layout) {
  // Map matching placeholders in order, keeping authored text and free objects.
  const pending=[...slide.objects];
  const boxes=newSlide(layout).objects.map(box=>{
    const i=pending.findIndex(o=>o.role===box.role);
    if(i<0)return box;
    const [old]=pending.splice(i,1);
    return {...box,id:old.id,text:old.text,bold:old.bold,italic:old.italic,underline:old.underline,font:old.font,color:old.color};
  });
  return {...slide,layout,objects:[...boxes,...pending.filter(o=>o.text||!o.role)]};
}
export function duplicate(slide){
  return {...slide,id:id(),objects:slide.objects.map(o=>({...o,id:id()}))};
}
export function validDeck(d){
  const ids=new Set();
  const unique=v=>typeof v==='string'&&/^[\w-]{1,96}$/.test(v)&&!ids.has(v)&&!!ids.add(v);
  const string=(x,n)=>typeof x==='string'&&x.length<=n;
  const color=x=>typeof x==='string'&&/^(#[a-f0-9]{6}|transparent)$/i.test(x);
  const num=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
  const only=(v,keys)=>v&&Object.keys(v).every(k=>keys.split(' ').includes(k));
  return !!(only(d,'title slides')&&string(d.title,255)&&Array.isArray(d.slides)&&d.slides.length>0&&d.slides.length<=300&&
    d.slides.every(s=>only(s,'id layout background notes objects transition skip')&&[undefined,'None','Fade','Slide from right'].includes(s.transition)&&[undefined,true,false].includes(s.skip)&&unique(s.id)&&layoutNames.includes(s.layout)&&color(s.background)&&
      string(s.notes,50000)&&Array.isArray(s.objects)&&s.objects.length<=300&&s.objects.every(o=>
        only(o,'id kind text x y w h rotation size font color bold italic underline align valign fill stroke role placeholder spacing src')&&
        unique(o.id)&&['text','rect','ellipse','line','image'].includes(o.kind)&&(o.kind==='image'?string(o.src,750000)&&/^data:image\/(png|jpeg);base64,[a-zA-Z0-9+/]+=*$/.test(o.src):o.src===undefined)&&(o.spacing===undefined||num(o.spacing,1,3))&&string(o.text,50000)&&num(o.size,1,400)&&
        num(o.x,-5000,5000)&&num(o.y,-5000,5000)&&num(o.w,1,5000)&&num(o.h,1,5000)&&num(o.rotation,-3600,3600)&&
        fonts.includes(o.font)&&[o.color,o.fill,o.stroke].every(color)&&[o.bold,o.italic,o.underline].every(x=>typeof x==='boolean')&&
        ['left','center','right'].includes(o.align)&&['top','middle','bottom'].includes(o.valign)&&
        (o.placeholder===undefined||string(o.placeholder,100))&&[undefined,'title','subtitle','body'].includes(o.role))));
}
