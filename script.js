const $=id=>document.getElementById(id);
const hero=$('hero'),stage=$('stage');
const foods=[...'🍕🍔🍜🍣🥗🍛🌮🍰🍅🥕🧄🧅🥑🍳🧀🍋🥦🍗'].map(f=>{const n=document.createElement('span');n.className='food';n.textContent=f;$('ring').appendChild(n);return n});
const still=false;
let px=0,py=0,sx=0,sy=0;
function frame(t){
if(!hero.hidden){const w=hero.clientWidth,h=hero.clientHeight;sx+=(px-sx)*.08;sy+=(py-sy)*.08;
foods.forEach((n,i)=>{const inner=i%2,a=i/foods.length*6.283+(still?0:t*(inner?-.00035:.00025)),d=(Math.sin(a*2+i)+1)/2,k=.6+d*.6;
const x=Math.cos(a)*w*(inner?.32:.43)+sx*w*.22*k,y=Math.sin(a)*h*(inner?.3:.42)+sy*h*.22*k;
n.style.transform=`translate(-50%,-50%) translate(${x}px,${y}px) scale(${k}) rotateY(${still?0:Math.sin(t*.001+i)*40}deg)`;n.style.zIndex=Math.round(d*200)});
stage.style.transform=`rotateY(${sx*30}deg) rotateX(${-sy*24}deg)`}
requestAnimationFrame(frame)}
requestAnimationFrame(frame);
hero.onpointermove=hero.onpointerdown=e=>{if(still)return;px=e.clientX/hero.clientWidth-.5;py=e.clientY/hero.clientHeight-.5};
hero.onpointerleave=()=>{px=py=0};
const page=main=>{hero.hidden=main;document.querySelector('main').hidden=!main;scrollTo(0,0)};
hero.onclick=()=>page(true);
$('back').onclick=()=>page(false);
let ac,out,timer,next=0,step=0,chosen=false;
const tune=[523,0,659,784,880,784,659,0,587,0,698,880,784,659,587,0];
function note(f,t,len,type,vol){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(out);o.start(t);o.stop(t+len)}
function noise(t,len,type,freq,vol){const b=ac.createBuffer(1,ac.sampleRate*len,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;f.type=type;f.frequency.value=freq;g.gain.value=vol;s.connect(f).connect(g).connect(out);s.start(t)}
function bubble(t){const o=ac.createOscillator(),g=ac.createGain(),f=250+Math.random()*300;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*2.5,t+.09);g.gain.setValueAtTime(.2,t);g.gain.exponentialRampToValueAtTime(.001,t+.1);o.connect(g).connect(out);o.start(t);o.stop(t+.1)}
function schedule(){while(next<ac.currentTime+.2){const n=tune[step%16],p=step%16;if(n)note(n,next,.3,'triangle',.12);if(step%4===0)note([131,147,175,147][(step/4)%4],next,.5,'sine',.22);
if(step%2===0){noise(next,.05,'bandpass',1800,.5);note(180,next,.05,'square',.04)}
if(p===7||p===15){noise(next+.12,.04,'bandpass',2200,.4)}
if(p===3||p===6||p===11){bubble(next);bubble(next+.11)}
if(p===12){note(2093,next,.25,'sine',.08);note(3136,next,.18,'sine',.05)}
if(p===8)noise(next,1.6,'highpass',5000,.12);
next+=.24;step++}}
function music(on){
if(on){if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.gain.value=.6;out.connect(ac.destination)}ac.resume();next=ac.currentTime+.05;clearInterval(timer);timer=setInterval(schedule,60)}else{clearInterval(timer);ac&&ac.suspend()}
$('music').setAttribute('aria-pressed',on);$('music').textContent=on?'🎵 Music on':'🎵 Music off'}
$('music').onclick=()=>{chosen=true;music($('music').getAttribute('aria-pressed')!=='true')};
document.addEventListener('click',e=>{if(e.target.id==='music')return;if(!chosen){chosen=true;music(true)}else if(ac&&ac.state==='running')note(1760,ac.currentTime,.25,'sine',.12)},true);
document.addEventListener('visibilitychange',()=>{if($('music').getAttribute('aria-pressed')==='true')document.hidden?ac.suspend():ac.resume()});
let mode='extract';
const modes={extract:['Paste a recipe link or the recipe text','Or add a food photo','Get the recipe'],name:['Type a dish name, like chicken biryani','','Get the recipe'],have:['List what you have, like rice, eggs, onion, tomato','Or add a photo of your ingredients','Show what I can make']};
document.querySelectorAll('#modes button').forEach(b=>b.onclick=()=>{mode=b.dataset.m;document.querySelectorAll('#modes button').forEach(x=>x.setAttribute('aria-pressed',x===b));const[p,l,g]=modes[mode];$('text').placeholder=p;$('text').setAttribute('aria-label',p);$('plabel').textContent=l;$('pick').hidden=!l;$('go').textContent=g;$('photo').value='';$('text').value='';$('msg').textContent=''});
// Outside claude.ai, send requests to our own backend.
const backend={async json(prompt,opts){
const image=opts.images&&await new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result.split(',')[1]);f.readAsDataURL(opts.images[0])});
if(opts.webSearch)prompt=prompt.replace('Search the web for the recipe at this link. You cannot open it directly, so in note say whether the result matches that page or is a similar recipe.','Open this link and extract its recipe. If you cannot open it, say so in note.');
const r=await fetch('/api/recipe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt,image,useLink:!!opts.webSearch})});
if(!r.ok)throw{code:r.status===429?'rate_limited':'failed'};
return r.json()}};
const ready=window.claude?claude.use('sample').catch(()=>null):Promise.resolve(backend);
function el(tag,txt,parent){const n=document.createElement(tag);if(txt!=null)n.textContent=txt;parent&&parent.appendChild(n);return n}
async function shrink(file){
const img=await createImageBitmap(file),s=Math.min(1,1200/Math.max(img.width,img.height));
const c=el('canvas');c.width=img.width*s;c.height=img.height*s;c.getContext('2d').drawImage(img,0,0,c.width,c.height);
return new Promise(r=>c.toBlob(r,'image/jpeg',.85))}
function card(title,delay){const s=el('section',null,$('out'));s.className='box';s.style.animationDelay=delay+'s';el('h2',title,s);return s}
function choose(list){
const menu=card('Pick a dish',0),detail=el('div',null,$('out'));
const buttons=list.map(d=>{const b=el('button',(d.title||'Dish')+' · '+(d.time||'time not given'),menu);b.className='dish';b.setAttribute('aria-pressed','false');
b.onclick=()=>{buttons.forEach(x=>x.setAttribute('aria-pressed',x===b));detail.textContent='';const a=show(d);detail.append(...[...$('out').children].slice(2));a.scrollIntoView({behavior:'smooth'})};return b});
menu.scrollIntoView({behavior:'smooth'})}
function show(d){
const a=card(d.title||'Your recipe',0);
el('p',[d.servings&&'Serves '+d.servings,d.time&&'Takes '+d.time].filter(Boolean).join(', '),a);
if(d.note)el('p',d.note,a);
const b=card('Ingredients',.15),ul=el('ul',null,b);
(d.ingredients||[]).forEach(i=>{const l=el('label',null,el('li',null,ul)),c=el('input',null,l);c.type='checkbox';el('span',' '+[i.quantity,i.item].filter(Boolean).join(' '),l)});
const s=card('How to make it',.3),ol=el('ol',null,s);
(d.steps||[]).forEach(t=>el('li',t,ol));
return a}
$('go').onclick=async()=>{
const text=$('text').value.trim(),m=mode,file=m==='name'?null:$('photo').files[0],msg=$('msg');
if(!text&&!file){msg.textContent=m==='name'?'Type a dish name first.':m==='have'?'List your ingredients or add a photo first.':'Paste a link or recipe, or add a photo first.';return}
const sample=await ready;
if(!sample){msg.textContent='Recipe reading isn’t available here. Open this page on claude.ai while signed in.';return}
const isUrl=m==='extract'&&!file&&/^https?:\/\/\S+$/.test(text);
let prompt='You extract recipes. Reply only with JSON: {"title":"","servings":"","time":"","note":"","ingredients":[{"quantity":"","item":""}],"steps":[""]}. Write steps in your own words. If the input is not food or a recipe, return empty arrays and explain in note. ';
if(m==='name')prompt+='Give a reliable home recipe with every ingredient and quantity needed for this dish: '+text;
else if(m==='have')prompt+='Always fill time with the total cooking time, like 25 minutes. Suggest up to 4 dishes the person can cook mainly from the ingredients they have. Assume only water, salt and oil besides. Instead of the single object, reply {"recipes":[objects in the format above]}. In each note, list anything else they would need to buy, or say nothing is needed. '+(file?'Ingredients are in the photo; name in note what you saw. ':'')+'Ingredients: '+text;
else if(file)prompt+='Identify the dish in the photo and give a likely recipe. In note, say it is an estimate from the photo. '+(text?'Extra details: '+text:'');
else if(isUrl)prompt+='Search the web for the recipe at this link. You cannot open it directly, so in note say whether the result matches that page or is a similar recipe. Link: '+text;
else prompt+='Recipe text:\n'+text;
const opts={};
$('go').disabled=true;$('loader').style.display='block';msg.textContent='Cooking up your recipe…';
try{
if(file)opts.images=[await shrink(file)];
if(isUrl)opts.webSearch=true;
const d=await sample.json(prompt,opts);
const list=(m==='have'&&d.recipes||[d]).filter(Boolean);
$('out').textContent='';
if(list.length>1)choose(list);else if(list.length)show(list[0]).scrollIntoView({behavior:'smooth'});
msg.textContent=list.length?'':'No dishes found. Add a few more ingredients and try again.';
}catch(e){msg.textContent=e&&e.code==='rate_limited'?'Too many requests. Wait a minute and try again.':'That didn’t work. Try pasting the recipe text, or use a clearer photo.'}
$('go').disabled=false;$('loader').style.display='none'};
