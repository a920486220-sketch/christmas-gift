'use strict';
const $ = id => document.getElementById(id);
const game=$('game'), tree=$('tree'), modal=$('modal'), effect=$('openEffect');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const storeKey='noel-blessings-1';
const total=wishes.length;
const slots=[
  // branch positions in the portrait scene, width, tilt and initial paper
  [473,539,128,  8,0],
  [350,691,139,-11,5], [569,660,151, 7,1],
  [273,831,142,  8,7], [444,800,150,-5,9], [634,826,142,-11,4],
  [204,990,136, -7,2], [368,969,145,10,8], [536,975,149, 6,5], [717,966,140,-9,0],
  [135,1178,135, 9,1], [291,1141,155,-6,4], [458,1210,166, 7,3], [615,1140,147,-9,7], [783,1190,144,8,9]
];
function shuffled(source){
  const a=source.slice();
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
let saved={};
try { saved=JSON.parse(localStorage.getItem(storeKey))||{} } catch {}
const collection=new Map();
if(Array.isArray(saved.list)) for(const pair of saved.list) {
  if(Array.isArray(pair)&&wishes[pair[0]]&&Number.isInteger(pair[0])&&Number.isInteger(pair[1])&&pair[1]>=0&&pair[1]<10) collection.set(...pair);
}
let pool=Array.isArray(saved.pool)?[...new Set(saved.pool.filter(i=>Number.isInteger(i)&&wishes[i]))]:[];
const all=wishes.map((_,i)=>i);
if(!pool.length) pool=all.filter(i=>!collection.has(i));
if(!pool.length) pool=all.slice();
const places={room:'壁炉客厅',moon:'月球基地',office:'公司工位',ice:'极光冰原',sea:'海底珊瑚礁',train:'雪山列车'};
const asset = name => 'assets/'+name+'.webp';
let place=Object.hasOwn(places,saved.place)?saved.place:'room';
const requestedPlace=new URLSearchParams(location.search).get('scene');
if(Object.hasOwn(places,requestedPlace))place=requestedPlace;
const sleigh=new Image();
sleigh.src=asset('sleigh');
let writable=true;
let wrapping=slots.map(s=>s[4]), contents=[], opened=[], mode='idle', selected=-1, sound=false, wide=false;
const sorted=a=>a.slice().sort().join(',');
const slotIndex=i=>Number.isInteger(i)&&i>=0&&i<slots.length;
function distribute(){
  const deck=shuffled(pool);
  contents=slots.map((_,i)=>deck[i%deck.length]);
}
function resetGifts(){
  const old=wrapping;
  do {wrapping=shuffled(old)} while(wrapping.some((n,i)=>n===old[i]));
  opened=[];
  distribute();
}
function save(){
  try {
    localStorage.setItem(storeKey,JSON.stringify({list:[...collection],pool,place,opened,wrapping,contents}));
  }catch{writable=false}
}
// Keep unopened boxes in place across visits, even when only a few wishes remain.
if(Array.isArray(saved.wrapping)&&sorted(saved.wrapping)===sorted(wrapping)&&
   Array.isArray(saved.opened)&&saved.opened.length<=3&&saved.opened.every(slotIndex)&&
   Array.isArray(saved.contents)&&saved.contents.length===slots.length&&saved.contents.every(i=>Number.isInteger(i)&&wishes[i])){
  ({wrapping,contents,opened}=saved);
  if(opened.length===3)resetGifts();
}else distribute();
save();
function count(){
  $('count').textContent=collection.size+'/'+total;
  $('hint').textContent=['轻触礼盒，每拆 3 份重新洗牌','已拆 1/3 · 再拆 2 份，圣诞老人就来啦','已拆 2/3 · 再拆 1 份，圣诞老人就来啦','圣诞老人正在挂礼盒…'][opened.length];
}
count();
function images(el,style){
  for (let part of ['base','lid']){
    let img=el.querySelector('.'+part);
    if(!img){img=document.createElement('img');img.alt='';img.draggable=false;img.className=part;el.append(img)}
    img.src=asset(style+'-'+part);
  }
}
const boxes=slots.map((slot,i)=>{
  const b=document.createElement('button');
  b.className='box';
  b.setAttribute('aria-label','拆开第 '+(i+1)+' 个礼盒');
  const p=document.createElement('span');
  p.className='present';b.append(p);tree.append(b);
  b.style.setProperty('--angle',slot[3]+'deg');
  const frost=document.createElement('span');frost.className='frost';p.append(frost);
  b.addEventListener('click',()=>openBox(i));
  return b;
});
function updateBoxes(){
  boxes.forEach((box,i)=>{
    box.disabled=opened.includes(i);
    box.setAttribute('aria-label','第 '+(i+1)+' 个礼盒'+(box.disabled?'，已拆开':'，点击拆开'));
    images(box.firstChild,wrapping[i]);
    box.querySelector('.frost').classList.toggle('rev',[1,3,4,7,9].includes(wrapping[i]));
  });
}
function changeScene(id){
  place=id;
  game.dataset.scene=id;
  game.style.setProperty('--scene','url("'+asset(id)+'")');
  $('scenes').setAttribute('aria-label','切换场景，当前为'+places[id]);
  layout();
}
$('scenes').onclick=()=>{
  if(mode!=='idle')return;
  mode='choose';
  modal.classList.add('choose');
  show('切换场景','返回');
  for(const [id,label] of Object.entries(places)){
    const b=document.createElement('button'),img=new Image();
    b.className='view';b.setAttribute('aria-pressed',String(id===place));
    img.alt='';img.src=asset('mini-'+id);
    b.append(img,label);$('content').append(b);
    b.onclick=async()=>{
      if(id===place)return close();
      const incoming=new Image();
      incoming.src=asset(id);
      b.lastChild.textContent='加载中…';
      try {await incoming.decode()}catch{
        b.lastChild.textContent='点击重试';return;
      }
      if(!b.isConnected || mode!=='choose')return;
      changeScene(id);save();close();
      if(!reduced.matches)game.animate([{opacity:.2},{opacity:1}],{duration:430,easing:'ease-out'});
    };
  }
};
function weather(t){
  if(place==='office')return;
  ctx.save();
  const cold=place==='ice', train=place==='train', sea=place==='sea', moon=place==='moon';
  const [x,y,w,h]=train?[.049,.313,.203,.173]:place==='room'?(wide?[.23,.245,.137,.43]:[.028,.28,.18,.36]):[0,0,1,1];
  ctx.beginPath();ctx.rect(W*x,H*y,W*w,H*h);ctx.clip();
  for(let j=0;j<(cold?152:52);j++){
    const [u,v,z]=flakes[j];
    if(moon){
      if(v>.415 || (u<.33 && v>.21) || (Math.abs(u-.5)<.15&&v>.23))continue;
      ctx.fillStyle='rgba(225,241,255,'+(.48+.41*Math.sin(z*30+t*.002))+')';
      ctx.beginPath();ctx.arc(u*W,v*H,(.45+.63*z)*H/844,0,Math.PI*2);ctx.fill();
      continue;
    }
    const a=(v+t*(sea?.000031*(1+z):.000056+.000079*z))%1;
    const px=(x+w*((2+u+.069*Math.sin(t/2200+v*100)+(cold?-a*.86:train?a*3:0))%1))*W;
    const py=(y+h*(sea?1-a:a))*H;
    const radius=(.48+1.28*z)*H/844;
    ctx.globalAlpha=Math.sin(a*Math.PI)*(.3+.6*z);
    if(sea){
      ctx.strokeStyle='#c8ffff85';ctx.lineWidth=.8;
      ctx.beginPath();ctx.arc(px,py,2.7*radius,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle='#ffffffbc';ctx.beginPath();ctx.arc(px-radius,py-1.5*radius,.6*radius,0,Math.PI*2);ctx.fill();
    }else if(cold){
      ctx.strokeStyle='#eeffff';ctx.lineCap='round';ctx.lineWidth=radius;
      ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px-2*radius,py+radius*2.6);ctx.stroke();
    }else{
      ctx.fillStyle='#ebfaff';
      ctx.beginPath();ctx.arc(px,py,radius,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.restore();
}
const ctx=$('lights').getContext('2d');
let W,H;
function layout(){
  const w=game.clientWidth,h=game.clientHeight;
  wide=place==='room' && w/h>.60;
  game.classList.toggle('wide',wide);
  W=wide?Math.max(w,1.625*h):Math.min(.63*h,Math.max(w,.469*h));
  H=h;
  game.classList.toggle("extended",W<w);
  game.style.setProperty('--w',W+'px');
  game.style.setProperty('--h',H+'px');
  slots.forEach(([x,y,size],i)=>{
    const left=wide?.5+(x-470)*.60/1672:x/941;
    const top=wide?(.0245+y/1672*1.009):y/1672;
    const scale=wide?Math.min(W/1672*.604,H/941*.637):Math.min(W/941,H/1672);
    const b=boxes[i];
    b.style.left=left*100+'%';b.style.top=top*100+'%';
    b.style.setProperty('--box',size*scale+'px');
  });
  const dpr=Math.min(devicePixelRatio,2);
  ctx.canvas.width=W*dpr;ctx.canvas.height=H*dpr;
  ctx.setTransform(dpr,0,0,dpr,0,0);paint(0);
}
const bulbs=[[394,485],[492,471],[500,584],[572,599],[447,642],[335,622],[584,720],[357,689],[475,684],[391,736],[268,776],[497,756],[372,858],[324,851],[654,837],[563,876],[201,906],[469,916],[237,935],[600,921],[682,898],[740,1032],[430,1046],[201,1048],[156,1102],[521,1109],[340,1091],[326,1201],[649,1255],[428,1257],[543,1220],[793,1229],[706,1142]];
const flakes=Array.from({length:152},()=>[Math.random(),Math.random(),Math.random()]);
function paint(t){
  ctx.clearRect(0,0,W,H);
  weather(t);
  ctx.globalCompositeOperation='lighter';
  bulbs.forEach(([x,y],i)=>{
    const X=W*(wide?.5+(x-470)*.60/1672:x/941),Y=H*(wide?.0245+y/1672*1.009:y/1672);
    const r=H*(.008+.006*(i%4)/3),a=.5+.5*Math.sin(t/(300+57*(i%9))+i*3.7);
    const g=ctx.createRadialGradient(X,Y,0,X,Y,r);
    g.addColorStop(0,'#fff3bb');g.addColorStop(.14,'#ffb438ab');g.addColorStop(.5,'#ff891531');g.addColorStop(1,'#f6630000');
    ctx.globalAlpha=.22+.78*a;ctx.fillStyle=g;ctx.fillRect(X-r,Y-r,r*2,r*2);
    if(a>.9 && i%3===0){
      ctx.beginPath();
      for(let j=0;j<8;j++){
        const m=r*(j%2===0?.85:.093);
        ctx.lineTo(X+m*Math.cos(j*Math.PI/4),Y+m*Math.sin(j*Math.PI/4));
      }
      ctx.fillStyle='#fff9d698';ctx.fill();
    }
  });
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
}
let last=0;
function frame(t){
  if(t-last>48&&!reduced.matches&&!modal.open){paint(t);last=t}
  requestAnimationFrame(frame);
}
updateBoxes();changeScene(place);window.addEventListener('resize',layout);requestAnimationFrame(frame);
const wait=ms=>new Promise(res=>setTimeout(res,reduced.matches?0:ms));
function motion(el,frames,duration,delay=0,easing='ease-in-out'){
  if(reduced.matches)return;
  return el.animate(frames,{duration,delay,easing,fill:'both'});
}
function lock(value){
  game.inert=value;
  tree.setAttribute('aria-busy',String(value));
}
let toastTimer;
function status(text){
  clearTimeout(toastTimer);$('status').textContent=text;
  if(text) toastTimer=setTimeout(()=>{$('status').textContent=''},1450);
}
function music(){
  $('song').volume=.58;
  if(sound&&!document.hidden) $('song').play().catch(()=>{});
  else $('song').pause();
}
$('sound').onclick=()=>{
  sound=!sound;
  $('sound').setAttribute('aria-pressed',String(sound));
  $('sound').setAttribute('aria-label',sound?'关闭声音':'开启声音');
  music();
};
document.addEventListener('visibilitychange',music);

// A single animation clock ties each hand gesture, flight and swing to the same moment.
function delivery(){
  const canvas=$('magic'), c=canvas.getContext('2d');
  const w=game.clientWidth,h=game.clientHeight,dpr=Math.min(2,devicePixelRatio);
  canvas.width=w*dpr;canvas.height=h*dpr;c.scale(dpr,dpr);
  const unit=Math.min(w,h*.58),size=.345*unit;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const travel=Math.min(w*.5,unit*.66);
  const flyingTime=3100;
  function santa(t){
    const u=clamp((t-500)/1870);
    let x=w/2+travel*(1.42*u-.72);
    let y=h*(.653-.39*u)+unit*.034*Math.sin(t/150);
    let bank=.058*Math.sin(t/176);
    if(t<500){
      const a=(1-t/500)**2;
      x-=(x+size*.6)*a;y+=size*a;bank-=.37*a;
    }
    if(t>2370){
      const a=((t-2370)/730)**2;
      x+=a*(w-x+size);y-=size*a*1.38;bank-=a*.38;
    }
    const frame=Math.floor(((t+130)%510)/510*20);
    return {x,y,bank,frame,handX:x+size*.27,handY:y+size*(.012+.116*Math.cos(frame*Math.PI/10))};
  }
  const order=[10,11,12,13,14,9,8,7,6,3,4,5,2,1,0];
  const paths=order.map((i,k)=>{
    const p=boxes[i].firstChild, r=boxes[i].getBoundingClientRect();
    const at=505+k*106,from=santa(at);
    const x=r.left+r.width/2,y=r.top+r.height/2;
    const duration=355+Math.hypot(x-from.handX,y-from.handY)*.48;
    return {p,i,x,y,at,from,duration,r};
  });
  function star(x,y,r,a){
    c.globalAlpha=clamp(a);c.fillStyle='#ffe491';c.beginPath();
    c.moveTo(x,y-r);c.lineTo(x+r*.24,y-r*.24);c.lineTo(x+r,y);
    c.lineTo(x+r*.24,y+r*.24);c.lineTo(x,y+r);c.lineTo(x-r*.24,y+r*.24);
    c.lineTo(x-r,y);c.lineTo(x-r*.24,y-r*.24);c.fill();c.globalAlpha=1;
  }
  const halo=c.createRadialGradient(0,0,0,0,0,1);
  halo.addColorStop(0,'#fffde5');halo.addColorStop(.19,'#ffdd70cc');halo.addColorStop(1,'#ff9d0600');
  function glow(x,y,r,a=1){
    c.save();c.translate(x,y);c.scale(r,r);c.globalAlpha=clamp(a);c.fillStyle=halo;c.fillRect(-1,-1,2,2);c.restore();
  }
  function draw(t){
    c.clearRect(0,0,w,h);
    const s=santa(t);
    for(let j=1;j<44;j++){
      const q=santa(t-j*11),f=1-j/44;
      const x=q.x-size*.32+Math.cos(j*7)*j*.74,y=q.y+size*.405+Math.sin(j*5.4+t/370)*j*.65;
      glow(x,y,unit*.019*f,f*.75);
      if(j%3===0)star(x,y,unit*.013*f,f);
    }
    for(const {p,i,x,y,at,from,duration,r} of paths){
      const a=clamp((t-at)/duration),dt=t-at-duration;
      if(t<at){p.style.opacity='0';continue}
      if(dt>=610){p.style.transform='';p.style.opacity='';continue}
      const point=u=>[from.handX+(x-from.handX)*u,from.handY+(y-from.handY)*u-unit*.21*Math.sin(Math.PI*u)];
      const [cx,cy]=point(a);
      const angle=dt<0?Math.sin(Math.PI*a)*(x>from.handX?24:-24):Math.sin(dt/64)*21*Math.exp(-dt/173);
      const scale=dt<0?.14+.86*Math.sin(a*Math.PI/2):1+.075*Math.sin(dt/37)*Math.exp(-dt/128);
      p.style.opacity='1';
      p.style.transform='translate('+(cx-x)+'px,'+(cy-y)+'px) rotate('+angle+'deg) scale('+scale+')';
      if(dt<80){
        for(let j=1;j<10;j++){
          const v=(t-at-j*14)/duration;
          if(v<0||v>1)continue;
          const [px,py]=point(v);
          glow(px,py,unit*.021*(1-j*.083),1-j*.094);
          if(j%3===0)star(px+j,py-5,unit*.012,.88);
        }
      }
      if(dt>=0&&dt<360){
        const v=dt/360;
        glow(x,y-r.height*.46,unit*.064*(1-v),1-v);
        for(let k=0;k<6;k++){
          const theta=k*Math.PI/3+i;
          star(x+r.width*(.25+v*.5)*Math.cos(theta),y+r.width*(.25+v*.5)*Math.sin(theta),unit*.018*(1-v),1-v);
        }
      }
    }
    c.save();c.translate(s.x,s.y);c.rotate(s.bank);
    if(sleigh.naturalWidth)c.drawImage(sleigh,(s.frame%5)*248,Math.floor(s.frame/5)*248,248,248,-size/2,-size/2,size,size);
    c.restore();
    if(t>420&&t<2140)glow(s.handX,s.handY,size*(.117+.045*Math.sin(t/34)));
  }
  return new Promise(resolve=>{
    let start;
    function tick(now){
      start??=now;
      if(now-start>=flyingTime || reduced.matches){
        c.clearRect(0,0,w,h);
        for(const {p} of paths){p.style.opacity='';p.style.transform=''}
        resolve();return;
      }
      draw(now-start);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}
async function rehang(){
  mode='mix';game.classList.add('delivering');
  const old=boxes.map((b,i)=>motion(b,[
    {transform:'translate(-50%,-50%)'},
    {transform:'translate(-50%,-80%) rotate(-9deg) scale(.8)',opacity:.9},
    {transform:'translate(-50%,-120%) rotate(20deg) scale(.08)',opacity:0}
  ],275,(i%5)*28,'ease-in'));
  if(!reduced.matches)await Promise.all([wait(405),sleigh.decode().catch(()=>{})]);
  resetGifts();save();updateBoxes();
  boxes.forEach(b=>b.firstChild.style.opacity='0');
  old.forEach(a=>a?.cancel());
  if(!reduced.matches)await delivery();
  boxes.forEach(b=>b.firstChild.style.opacity='');
  game.classList.remove('delivering');count();
  finishDraw();
}
function finishDraw(){
  mode='idle';lock(false);
  const next=boxes.slice(selected+1).concat(boxes).find(b=>!b.disabled);
  next.focus({preventScroll:true});selected=-1;
}
function shatter(fly,style){
  // Split the same ice shell into radial pieces around the point of impact.
  for(let i=0;i<13;i++){
    const piece=document.createElement('span');
    piece.className='frost';
    const a=i*2*Math.PI/13,b=(i+1)*2*Math.PI/13;
    function vertex(t){return (50+91*Math.cos(t))+'% '+(50+91*Math.sin(t))+'%'}
    piece.style.clipPath='polygon(50% 50%,'+vertex(a)+','+vertex(b)+')';
    const dir=(a+b)/2,dx=Math.cos(dir)*93,dy=Math.sin(dir)*90;
    fly.append(piece);
    const flip=[1,3,4,7,9].includes(style)?'scaleX(-1)':'';
    motion(piece,[{opacity:1,transform:flip},{opacity:.95,offset:.24},{opacity:0,transform:'translate('+dx+'%,'+dy+'%) rotate('+(i%2?70:-65)+'deg) '+flip}],440,390,'ease-out');
  }
}
async function openBox(i){
  if(mode!=='idle'||opened.includes(i))return;
  mode='opening';selected=i;status('');
  const origin=boxes[i],r=origin.getBoundingClientRect(),key=contents[i];
  const firstComplete=collection.size===total-1&&!collection.has(key);
  collection.delete(key);collection.set(key,wrapping[i]);
  opened.push(i);
  pool=pool.filter(x=>x!==key);
  if(!pool.length)pool=shuffled(all);
  // Near the end, several unopened boxes can contain the last available wish.
  // Replace only exhausted entries. The other assignments remain unchanged.
  contents=contents.map((v,j)=>opened.includes(j)||pool.includes(v)?v:pool[Math.floor(Math.random()*pool.length)]);
  save();lock(true);
  if(sound){$('chime').currentTime=0;$('chime').play().catch(()=>{})}
  const fly=document.createElement('div');
  fly.className='flying';images(fly,wrapping[i]);
  const flash=document.createElement('div');flash.className='flash';
  fly.insertBefore(flash,fly.lastChild);
  effect.replaceChildren(fly);effect.style.display='grid';
  const dx=r.left+r.width/2-innerWidth/2,dy=r.top+r.height/2-innerHeight/2;
  origin.style.visibility='hidden';
  motion(effect,[{background:'transparent'},{background:'#170901ad'}],390);
  motion(fly,[{transform:'translate('+dx+'px,'+dy+'px) scale('+r.width/fly.offsetWidth+') rotate('+slots[i][3]+'deg)'},{transform:'translateY(-6%) rotate(-6deg) scale(1.04)',offset:.72},{transform:'none'}],480);
  const ice=place==='ice',delay=ice?180:0;
  motion(fly.lastChild,[{transform:'none'},{transform:'translate(15%,-56%) rotate(23deg)',opacity:1,offset:.68},{transform:'translate(34%,-77%) rotate(38deg)',opacity:0}],430,450+delay,'ease-out');
  motion(flash,[{opacity:0,scale:.15},{opacity:1,scale:1.6}],450,470+delay);
  if(ice)shatter(fly,wrapping[i]);
  for(let j=0;j<36;j++){
    const s=document.createElement('i');s.className='spark';effect.append(s);
    const theta=Math.PI*2*j/36,range=Math.min(innerWidth*.5,250)*(.5+Math.random());
    const x=range*Math.cos(theta),y=range*Math.sin(theta);
    motion(s,[{opacity:0,transform:'none'},{opacity:1,offset:.2},{opacity:0,transform:'translate('+x+'px,'+(y-43)+'px) rotate(275deg)'}],590,455+delay,'ease-out');
  }
  await wait(1000+delay);
  effect.getAnimations().forEach(a=>a.cancel());
  origin.style.visibility='';effect.style.display='none';effect.replaceChildren();
  count();updateBoxes();mode='reward';
  const [title,words]=wishes[key];
  show(title,opened.length===3?'收下，迎接圣诞老人':'收下祝福');
  note(firstComplete?'恭喜集齐全部 48 份祝福':'你的平安夜祝福');
  $('content').append(document.createTextNode(words));
}
function note(msg){
  const s=document.createElement('small');s.textContent=msg;$('content').append(s);
}
function show(title,button){
  $('heading').textContent=title;
  $('share').hidden=!['reward','info','album'].includes(mode);
  $('shareResult').replaceChildren();
  $('done').textContent=button;
  $('content').replaceChildren();
  modal.showModal();$('heading').focus({preventScroll:true});$('content').scrollTop=0;
}
function close(){
  if(!modal.open)return;
  modal.close();modal.classList.remove('choose');
  if(mode==='reward'){
    if(opened.length===3)rehang();
    else finishDraw();
  }else{mode='idle'}
}
modal.addEventListener('cancel',e=>{e.preventDefault();close()});
modal.onclick=e=>{if(e.target===modal)close()};
$('close').onclick=$('done').onclick=close;
$('rules').onclick=()=>{
  if(mode!=='idle')return;
  mode='info';show('怎么玩','开始拆礼盒');
  note('平安夜盲盒');
  if(typeof artwork==='undefined'){
    const link=document.createElement('a');
    link.href='christmas.zip';
    link.download='christmas.zip';
    link.textContent='下载离线完整版（ZIP）';
    link.style.cssText='display:inline-block;color:#901a11;font-weight:600;padding:.42em .8em;text-underline-offset:4px';
    $('content').append(link);
  }
  for(const msg of [
    '轻触树上任意一个礼盒，就能拆出一份祝福。所有祝福仅供娱乐，不能兑换实物或权益。',
    '每拆 3 个不同的礼盒，圣诞老人就会重新挂满整棵树。金色对勾表示已经拆过。切换场景会保留进度。',
    '每轮有 48 份不同祝福，抽完再循环。点「我的祝福」可回看这个浏览器里收集的祝福。'
  ]){const p=document.createElement('p');p.textContent=msg;$('content').append(p)}
};
$('album').onclick=()=>{
  if(mode!=='idle')return;
  mode='album';show('我的祝福',collection.size?'继续拆礼盒':'去拆第一份');
  note('已收集 '+collection.size+' / '+total);
  if(!collection.size) $('content').append('还没有收到祝福\n选一个喜欢的礼盒试试吧');
  if(!writable) $('content').append('浏览器未允许保存，本次记录仅在当前页面有效。');
  for(const [key,style] of [...collection].reverse()){
    const row=document.createElement('article'),thumb=document.createElement('div'),copy=document.createElement('div');
    const title=document.createElement('strong'),line=document.createElement('span');
    thumb.className='thumb';images(thumb,style);
    title.textContent=wishes[key][0];line.textContent=wishes[key][1];
    copy.append(title,line);row.append(thumb,copy);$('content').append(row);
  }
};

$('share').onclick=async()=>{
  const result=$('shareResult');
  const url=new URL('./',location.href);
  url.searchParams.set('scene',place);
  if(navigator.share){
    try{
      await navigator.share({title:'平安夜盲盒',text:'我在「'+places[place]+'」给你留了一份圣诞祝福，来拆礼盒吧！',url:url.href});
      return;
    }catch(err){ if(err.name==='AbortError')return; }
  }
  if(!modal.open)return;
  try{
    await navigator.clipboard.writeText(url.href);
    result.textContent='链接已复制，发给朋友一起玩吧';
  }catch{
    const input=document.createElement('input');
    input.readOnly=true;input.value=url.href;
    input.setAttribute('aria-label','游戏链接');
    result.replaceChildren('长按复制游戏链接',input);
    input.focus();input.select();
  }
};
