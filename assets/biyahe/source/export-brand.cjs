/* One master symbol and one set of type outlines own every production asset.
   Requires Node.js + sharp. No runtime app dependency is introduced. */
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const root = path.resolve(__dirname, '..');
const type = JSON.parse(fs.readFileSync(path.join(__dirname, 'type-outlines.json'), 'utf8').replace(/^\uFEFF/, ''));
const C = { green:'#0E7C66', dark:'#095B4B', amber:'#F59E0B', white:'#FFFFFF', black:'#000000' };
for (const dir of ['svg','png','small']) fs.mkdirSync(path.join(root,dir),{recursive:true});

// Front three-quarter view: covered passenger sidecar at left, exposed motorcycle
// at right. Forward-raked canopy is the sole additional motion cue.
function symbol(ink, accent) {
  return `<g id="biyahe-symbol" fill="${ink}" transform="translate(-10 0)">
  <path id="sidecar" fill-rule="evenodd" d="M129 155 H292 Q306 155 306 170 L308 305 Q311 331 286 331 H104 Q81 331 84 308 L116 170 Q119 155 129 155 Z M145 180 L125 261 H280 L280 180 Z"/>
  <path id="canopy" fill="${accent}" d="M139 115 H294 Q308 115 313 128 L324 161 H107 L120 131 Q125 115 139 115 Z"/>
  <path id="sidecar-wheel" d="M105 341 H147 V369 Q147 387 126 387 Q105 387 105 369 Z"/>
  <path id="chassis" d="M292 291 H355 L364 317 H297 Z"/>
  <g id="exposed-motorcycle" transform="translate(14 0)">
  <path id="handlebars" d="M315 179 H340 L358 195 H387 L404 180 H425 Q435 180 435 190 Q435 201 425 201 H412 L395 218 H350 L330 201 H315 Q304 201 304 190 Q304 179 315 179 Z"/>
  <path id="motorcycle" d="M355 228 H389 Q406 228 410 247 L420 295 Q422 307 409 308 H338 Q325 308 328 295 L339 247 Q343 228 355 228 Z"/>
  <path id="front-wheel" d="M374 319 Q397 319 397 342 V384 Q397 406 374 406 Q351 406 351 384 V342 Q351 319 374 319 Z"/>
  </g></g>`;
}
function svg(w,h,body,title) {
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title"><title id="title">${title}</title>${body}</svg>`;
}
function words(x,y,width,ink,descriptor=false) {
 const t = type.wordmark; const s=width/t.width;
 let out=`<g id="wordmark" aria-label="Biyahe" transform="translate(${x} ${y}) scale(${s}) translate(${-t.x} ${-t.y})"><path fill="${ink}" fill-rule="evenodd" d="${t.d}"/></g>`;
 if(descriptor) {
  const d=type.descriptor; const ds=width*.835/d.width;
  out+=`<g id="descriptor" aria-label="Tricycle Booking" transform="translate(${x+2} ${y+t.height*s+22}) scale(${ds}) translate(${-d.x} ${-d.y})"><path fill="${ink}" fill-rule="evenodd" d="${d.d}"/></g>`;
 }
 return out;
}
const assets=[];
async function save(name,w,h,body,title,pixels=2048,background=null) {
 const source=svg(w,h,body,title);
 fs.writeFileSync(path.join(root,'svg',name+'.svg'),source);
 const width=pixels; const height=Math.round(pixels*h/w);
 let raster=sharp(Buffer.from(source)).resize(width,height);
 if(background) raster=raster.flatten({background});
 await raster.png().toFile(path.join(root,'png',name+'.png'));
 assets.push({name,svg:`svg/${name}.svg`,png:`png/${name}.png`,width,height,transparent:!background});
 return source;
}
async function main(){
 const icon=await save('app-icon',1024,1024,`<path fill="${C.green}" d="M0 0H1024V1024H0Z"/><g transform="translate(-10 -10) scale(2.04)">${symbol(C.white,C.amber)}</g>`,'Biyahe app icon',1024,C.green);
 for(const [theme,ink,accent] of [['color',C.green,C.amber],['on-dark',C.white,C.amber],['black',C.black,C.black],['white',C.white,C.white]]) {
  const mark=symbol(ink,accent);
  await save(`symbol-${theme}`,512,512,mark,`Biyahe standalone symbol, ${theme}`,1024);
  await save(`logo-horizontal-${theme}`,1040,330,`<g transform="translate(-16 -29) scale(.78)">${mark}</g>${words(365,103,604,ink)}`,`Biyahe horizontal logo, ${theme}`);
  await save(`logo-stacked-${theme}`,720,720,`<g transform="translate(28 -12) scale(1.3)">${mark}</g>${words(125,554,470,ink)}`,`Biyahe stacked logo, ${theme}`);
  await save(`logo-descriptor-${theme}`,1040,380,`<g transform="translate(-16 -4) scale(.78)">${mark}</g>${words(365,100,604,ink,true)}`,`Biyahe — Tricycle Booking, ${theme}`);
 }
 for(const [theme,bg,ink,accent] of [['light',C.white,C.green,C.amber],['dark',C.dark,C.white,C.amber]]) {
  await save(`logo-horizontal-${theme}`,1040,330,`<path fill="${bg}" d="M0 0H1040V330H0Z"/><g transform="translate(-16 -29) scale(.78)">${symbol(ink,accent)}</g>${words(365,103,604,ink)}`,`Biyahe horizontal logo on ${theme} background`,2048,bg);
 }
 for (const size of [16,24,32,48,64,96]) {
  // Tighter whitespace makes small platform glyphs legible without changing paths.
  await sharp(Buffer.from(svg(416,416,`<g transform="translate(-48 -52)">${symbol(C.white,C.white)}</g>`,'Biyahe notification symbol'))).resize(size,size).png().toFile(path.join(root,'small',`notification-white-${size}.png`));
  await sharp(Buffer.from(svg(416,416,`<g transform="translate(-48 -52)">${symbol(C.green,C.amber)}</g>`,'Biyahe map symbol'))).resize(size,size).png().toFile(path.join(root,'small',`symbol-color-${size}.png`));
  await sharp(Buffer.from(icon)).resize(size,size).png().toFile(path.join(root,'small',`app-icon-${size}.png`));
 }
 fs.writeFileSync(path.join(root,'manifest.json'),JSON.stringify({colors:C,typography:{wordmark:'Segoe UI Bold',descriptor:'Segoe UI Regular',uiRecommendation:'System UI; Inter if bundled'},assets},null,2));
 fs.writeFileSync(path.join(__dirname,'symbol-master.svg'),svg(512,512,symbol(C.green,C.amber),'Biyahe master symbol'));
 fs.writeFileSync(path.join(__dirname,'wordmark-live.svg'),svg(700,240,`<text x="30" y="130" fill="${C.green}" font-family="Segoe UI, sans-serif" font-size="130" font-weight="700">Biyahe</text><text x="35" y="190" fill="${C.green}" font-family="Segoe UI, sans-serif" font-size="36">Tricycle Booking</text>`,'Biyahe editable live typography'));
 console.log(`Exported ${assets.length} SVG/PNG asset pairs and 18 small-size PNGs.`);
}
main().catch(e=>{console.error(e);process.exitCode=1});
