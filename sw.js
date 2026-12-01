
(()=>{
const c=document.getElementById('game');
const g=c.getContext('2d');
const $=id=>document.getElementById(id);

let W,H,D,player;
let enemies=[],bullets=[],orbs=[],fx=[],drops=[];
let active=false,paused=false,ended=false;
let t=0,last=0,spawn=0,shot=0,kills=0,level=1,xp=0,need=5;
let hp=100,maxHp=100,damage=18,delay=.48;
let baseDamage=18,baseMaxHp=100,baseDelay=.48;
let armorReduction=0;
let move={x:0,y:0},pointer=null;
let inventory=[];
let equipped={};
let selectedGearId=null;
let inventoryWasActive=false;

/* 素材 */
let materials={
 Common:0,
 Uncommon:0,
 Rare:0,
 Epic:0,
 Legendary:0
};

const gearSlots=[
 'weapon','mask','chest','backpack',
 'gloves','holster','kneepads'
];

const slotNames={
 weapon:'武器',
 mask:'マスク',
 chest:'ボディアーマー',
 backpack:'バックパック',
 gloves:'グローブ',
 holster:'ホルスター',
 kneepads:'ニーパッド'
};

const rarity=[
 {name:'Common',color:'#b9c0c5',weight:55},
 {name:'Uncommon',color:'#55c878',weight:25},
 {name:'Rare',color:'#48a9f5',weight:13},
 {name:'Epic',color:'#bd75e9',weight:6},
 {name:'Legendary',color:'#e9a52d',weight:1}
];

/* 分解時の素材獲得確率 */
const materialRates={
 Common:[5,10,15,25,45],
 Uncommon:[10,15,25,30,20],
 Rare:[15,20,30,25,10],
 Epic:[25,30,25,15,5],
 Legendary:[40,30,20,8,2]
};

const gearNames={
 weapon:['アサルトライフル','SMG','ショットガン'],
 mask:['戦術マスク','防護マスク'],
 chest:['ボディアーマー','戦闘ベスト'],
 backpack:['バックパック','ミリタリーパック'],
 gloves:['コンバットグローブ','タクティカルグローブ'],
 holster:['ホルスター','レッグホルスター'],
 kneepads:['ニーパッド','戦術ニーパッド']
};

function size(){
 D=Math.min(devicePixelRatio||1,2);
 W=innerWidth;H=innerHeight;
 c.width=W*D;c.height=H*D;
 c.style.width=W+'px';c.style.height=H+'px';
 g.setTransform(D,0,0,D,0,0);
}
addEventListener('resize',size);
size();

const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const r=(a,b)=>a+Math.random()*(b-a);

function segmentHit(ax,ay,bx,by,cx,cy,radius){
 const dx=bx-ax,dy=by-ay,len2=dx*dx+dy*dy;
 let u=len2===0?0:((cx-ax)*dx+(cy-ay)*dy)/len2;
 u=Math.max(0,Math.min(1,u));
 const px=ax+u*dx,py=ay+u*dy;
 return Math.hypot(cx-px,cy-py)<=radius;
}

/* データ読み込み */
function loadInventory(){
 try{
  const saved=localStorage.getItem('otl_inventory');
  inventory=saved?JSON.parse(saved):[];
  if(!Array.isArray(inventory))inventory=[];
 }catch(e){inventory=[]}

 try{
  const saved=JSON.parse(localStorage.getItem('otl_equipped')||'{}');
  equipped={};
  for(const slot of gearSlots){
   const id=saved[slot];
   const item=inventory.find(x=>x.id===id&&x.slot===slot);
   if(item)equipped[slot]=item.id;
  }
 }catch(e){equipped={}}

 /* 素材データ読み込み */
 try{
  const saved=JSON.parse(localStorage.getItem('otl_materials')||'{}');
  for(const q of rarity){
   const value=Number(saved[q.name]);
   materials[q.name]=Number.isFinite(value)&&value>=0?Math.floor(value):0;
  }
 }catch(e){
  materials={
   Common:0,Uncommon:0,Rare:0,Epic:0,Legendary:0
  };
 }

 applyGearStats();
 updateMaterialDisplay();
}

function saveInventory(){
 try{
  localStorage.setItem('otl_inventory',JSON.stringify(inventory));
  localStorage.setItem('otl_equipped',JSON.stringify(equipped));
  localStorage.setItem('otl_materials',JSON.stringify(materials));
 }catch(e){}
}

function updateGearCount(){
 const el=$('gear-count');
 if(el)el.textContent=inventory.length;
}

/* 素材表示 */
function updateMaterialDisplay(){
 const panel=document.querySelector('.material-panel');
 const list=$('material-list');
 if(!list)return;

 if(panel){
  panel.style.display='block';
  panel.style.visibility='visible';
  panel.style.margin='8px 0 12px';
  panel.style.padding='8px';
  panel.style.border='1px solid #40535a';
  panel.style.borderRadius='9px';
  panel.style.background='#1a2a30';
 }

 list.style.display='grid';
 list.style.gridTemplateColumns='repeat(5,minmax(0,1fr))';
 list.style.gap='4px';
 list.style.textAlign='center';

 const colors={
  Common:'#b9c0c5',
  Uncommon:'#55c878',
  Rare:'#48a9f5',
  Epic:'#bd75e9',
  Legendary:'#e9a52d'
 };

 for(const q of rarity){
  const el=$('material-'+q.name.toLowerCase());
  if(!el)continue;
  el.textContent=materials[q.name];
  el.style.color=colors[q.name];
  el.style.fontWeight='bold';
 }

 for(const item of list.children){
  item.style.fontSize='9px';
  item.style.color='#cbd5d8';
  item.style.minWidth='0';
  item.style.overflow='hidden';
 }
}

function getEquippedItems(){
 return gearSlots
  .map(slot=>inventory.find(item=>item.id===equipped[slot]))
  .filter(Boolean);
}

function applyGearStats(){
 const items=getEquippedItems();
 const sum=key=>items.reduce((n,item)=>n+(Number(item[key])||0),0);

 const oldMax=maxHp;
 damage=baseDamage+sum('damage');
 maxHp=baseMaxHp+sum('health');
 delay=baseDelay/(1+sum('rate')*.04);
 armorReduction=Math.min(.5,sum('armor')*.02);

 if(player){
  hp=Math.max(1,Math.min(maxHp,hp+(maxHp-oldMax)));
 }
 hud();
}

function reset(){
 player={x:W/2,y:H*.56,r:13,speed:190,inv:0};
 enemies=[];bullets=[];orbs=[];fx=[];drops=[];
 active=true;paused=false;ended=false;
 t=0;spawn=0;shot=0;kills=0;
 level=1;xp=0;need=5;
 hp=baseHp();
}

function baseHp(){
 maxHp=100;
 baseMaxHp=100;
 hp=100;
 damage=baseDamage=18;
 delay=baseDelay=.48;
 armorReduction=0;
 loadInventory();
 return hp;
}

function hud(){
 if($('hp'))$('hp').textContent=Math.ceil(hp)+' / '+maxHp;
 if($('hpbar'))$('hpbar').style.width=(100*hp/maxHp)+'%';
 if($('level'))$('level').textContent=level;
 if($('xpbar'))$('xpbar').style.width=(100*xp/need)+'%';
 if($('kills'))$('kills').textContent=kills;
 if($('time'))$('time').textContent=
  String(Math.floor(t/60)).padStart(2,'0')+':'+
  String(Math.floor(t%60)).padStart(2,'0');
 updateGearCount();
}

function spawnEnemy(){
 let s=Math.floor(r(0,4));
 let x=s===0?r(0,W):s===1?-20:s===2?W+20:r(0,W);
 let y=s===0?-20:s===1?r(120,H):s===2?r(120,H):H+20;
 let heavy=Math.random()<Math.min(.25,t/240);
 enemies.push({
  x,y,r:heavy?17:11,
  hp:heavy?78:36,max:heavy?78:36,
  speed:heavy?36:57,heavy
 });
}

function nearest(){
 let b=null,bd=1e9;
 for(const e of enemies){
  let z=d(player,e);
  if(z<bd){bd=z;b=e}
 }
 return b;
}

function pop(x,y,color,n=6){
 for(let i=0;i<n;i++){
  let a=r(0,Math.PI*2),s=r(30,130);
  fx.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.35,color});
 }
}

function rollRarity(){
 let n=Math.random()*100;
 let total=0;
 for(const q of rarity){
  total+=q.weight;
  if(n<total)return q;
 }
 return rarity[0];
}

function createGear(){
 const slot=gearSlots[Math.floor(Math.random()*gearSlots.length)];
 const q=rollRarity();
 const mult={
  Common:1,Uncommon:1.25,Rare:1.6,
  Epic:2.1,Legendary:3
 }[q.name];

 return {
  id:Date.now()+Math.random(),
  slot,
  name:gearNames[slot][Math.floor(Math.random()*gearNames[slot].length)],
  rarity:q.name,
  color:q.color,
  damage:Math.round(r(1,5)*mult),
  health:Math.round(r(5,20)*mult),
  rate:Math.round(r(1,4)*mult),
  armor:Math.round(r(1,5)*mult)
 };
}

function dropGear(e){
 const chance=e.heavy?.18:.07;
 if(Math.random()<chance){
  drops.push({x:e.x,y:e.y,r:9,item:createGear()});
 }
}

function pickupGear(item){
 item.isNew=true;
 inventory.push(item);
 saveInventory();
 updateGearCount();
 pop(player.x,player.y,item.color,12);
}

/* ギア一覧表示 */
function renderInventory(){
 const list=$('inventory-list');
 const detail=$('gear-detail');
 const equipButton=$('gear-equip');
 if(!list||!detail||!equipButton)return;

 list.innerHTML='';

 if(inventory.length===0){
  list.innerHTML='<div class="inventory-empty">ギアをまだ所持していません</div>';
 }else{
  const sorted=[...inventory].reverse();

  for(const item of sorted){
   const isEquipped=equipped[item.slot]===item.id;
   const button=document.createElement('button');

   button.className='gear-item'+(selectedGearId===item.id?' selected':'');
   button.style.borderLeftColor=item.color;

   button.innerHTML=
    '<div><div class="gear-item-name"></div>'+
    '<div class="gear-item-info"></div></div>'+
    '<span class="gear-item-mark"></span>';

   const nameEl=button.querySelector('.gear-item-name');
   nameEl.textContent=item.name;

   if(item.isNew===true){
    const badge=document.createElement('span');
    badge.className='gear-item-new';
    badge.textContent='NEW';
    badge.style.display='inline-block';
    badge.style.marginLeft='8px';
    badge.style.padding='2px 6px';
    badge.style.borderRadius='5px';
    badge.style.background='#e9a52d';
    badge.style.color='#14232a';
    badge.style.fontSize='10px';
    badge.style.fontWeight='900';
    badge.style.whiteSpace='nowrap';
    badge.style.verticalAlign='middle';
    nameEl.appendChild(badge);
   }

   button.querySelector('.gear-item-info').textContent=
    slotNames[item.slot]+' / '+item.rarity;

   button.querySelector('.gear-item-mark').textContent=
    isEquipped?'装備中':'詳細';

   button.onclick=()=>{
    item.isNew=false;
    saveInventory();
    selectedGearId=item.id;
    renderInventory();
   };

   list.appendChild(button);
  }
 }

 const selected=inventory.find(x=>x.id===selectedGearId);

 if(!selected){
  detail.innerHTML='<div class="inventory-empty">ギアを選択してください</div>';
  equipButton.disabled=true;
  equipButton.textContent='装備する';
  return;
 }

 const isEquipped=equipped[selected.slot]===selected.id;

 detail.innerHTML=
  '<div class="gear-detail-name"></div>'+
  '<div class="gear-detail-rarity"></div>'+
  '<div class="gear-stats">'+
  '<div class="gear-stat">武器ダメージ<strong>+'+selected.damage+'</strong></div>'+
  '<div class="gear-stat">体力<strong>+'+selected.health+'</strong></div>'+
  '<div class="gear-stat">連射性能<strong>+'+selected.rate+'</strong></div>'+
  '<div class="gear-stat">アーマー<strong>+'+selected.armor+'</strong></div>'+
  '</div>';

 detail.querySelector('.gear-detail-name').textContent=selected.name;

 const rarityEl=detail.querySelector('.gear-detail-rarity');
 rarityEl.textContent=selected.rarity+' / '+slotNames[selected.slot];
 rarityEl.style.color=selected.color;

 equipButton.disabled=isEquipped;
 equipButton.textContent=isEquipped?'装備中':'装備する';

 /* 分解ボタン */
 const dismantleButton=document.createElement('button');
 dismantleButton.id='gear-dismantle';
 dismantleButton.textContent=isEquipped?'装備中のため分解不可':'分解する';
 dismantleButton.disabled=isEquipped;

 dismantleButton.style.display='block';
 dismantleButton.style.width='100%';
 dismantleButton.style.minHeight='38px';
 dismantleButton.style.marginTop='9px';
 dismantleButton.style.border='1px solid #c78b55';
 dismantleButton.style.borderRadius='8px';
 dismantleButton.style.background=isEquipped?'#344248':'#49362c';
 dismantleButton.style.color=isEquipped?'#9aa5a8':'#f2c28c';
 dismantleButton.style.fontSize='12px';
 dismantleButton.style.fontWeight='bold';

 dismantleButton.onclick=()=>dismantleSelected();

 detail.appendChild(dismantleButton);
}

/* 素材獲得数を抽選 */
function rollMaterialAmount(rarityName){
 const rates=materialRates[rarityName];
 if(!rates)return 1;

 let n=Math.random()*100;
 let total=0;

 for(let i=0;i<rates.length;i++){
  total+=rates[i];
  if(n<total)return i+1;
 }
 return 5;
}

/* ギア分解 */
function dismantleSelected(){
 const item=inventory.find(x=>x.id===selectedGearId);
 if(!item)return;

 if(equipped[item.slot]===item.id){
  alert('装備中のギアは分解できません。');
  return;
 }

 /*
  最初の分解操作で抽選結果を保存。
  キャンセル後や再表示後も同じ結果を使う。
 */
 if(!Number.isInteger(item.pendingDismantleAmount)){
  item.pendingDismantleAmount=rollMaterialAmount(item.rarity);
  saveInventory();
 }

 const amount=item.pendingDismantleAmount;

 const confirmed=confirm(
  item.name+' ('+item.rarity+') を分解しますか？\n\n'+
  '獲得素材：'+item.rarity+' × '+amount+'\n\n'+
  '分解したギアは失われます。'
 );

 if(!confirmed)return;

 materials[item.rarity]=(materials[item.rarity]||0)+amount;

 inventory=inventory.filter(x=>x.id!==item.id);
 selectedGearId=null;

 saveInventory();
 updateGearCount();
 updateMaterialDisplay();
 renderInventory();
}

/* 装備 */
function equipSelected(){
 const item=inventory.find(x=>x.id===selectedGearId);
 if(!item)return;

 equipped[item.slot]=item.id;
 saveInventory();
 applyGearStats();
 updateEquippedDisplay();
 renderInventory();
}

/* 装備中一覧の表示とタップ操作 */
function updateEquippedDisplay(){
 for(const slot of gearSlots){
  const el=$('equipped-'+slot);
  if(!el)continue;

  const item=inventory.find(x=>x.id===equipped[slot]);

  el.textContent=item?item.name:'未装備';
  el.style.color=item?item.color:'#e5ecee';

  /* 装備中ギアをタップすると詳細を表示 */
  el.style.cursor=item?'pointer':'default';

  el.onclick=()=>{
   if(!item)return;

   selectedGearId=item.id;
   renderInventory();
  };
 }
}

/* インベントリ */
function openInventory(){
 /* すでに開いている場合は何もしない */
 if(!$('overlay-gear').classList.contains('hidden'))return;

 inventoryWasActive=active&&!paused;
 if(inventoryWasActive)paused=true;

 selectedGearId=null;
 updateEquippedDisplay();
 updateMaterialDisplay();
 renderInventory();
 $('overlay-gear').classList.remove('hidden');
}

function closeInventory(){
 $('overlay-gear').classList.add('hidden');

 if(inventoryWasActive&&active&&!ended){
  paused=false;
 }

 inventoryWasActive=false;
}

$('inventory-open').onclick=openInventory;
$('inventory-close').onclick=closeInventory;
$('gear-close-bottom').onclick=closeInventory;
$('gear-equip').onclick=equipSelected;

document.querySelectorAll('[data-upgrade]').forEach(b=>{
 b.onclick=()=>{
  if(b.dataset.upgrade==='damage'){
   baseDamage*=1.25;
  }
  if(b.dataset.upgrade==='rate'){
   baseDelay*=.82;
  }
  if(b.dataset.upgrade==='health'){
   baseMaxHp+=20;
   maxHp+=20;
   hp=maxHp;
  }
  applyGearStats();
  $('levelup').classList.add('hidden');
  paused=false;
  hud();
 };
});

/* レベルアップ画面 */
function levelup(){
 const panel=$('levelup');

 if(!panel){
  paused=false;
  alert('エラー：レベルアップ画面が見つかりません');
  return;
 }

 panel.classList.remove('hidden');
 panel.style.display='flex';
 panel.style.zIndex='2000';

 paused=true;
}

function finish(){
 active=false;ended=true;
 $('overlay-title').textContent='作戦終了';
 $('overlay-copy').textContent=
  `撃破 ${kills} · LV ${level} · 生存 ${$('time').textContent}`;
 $('start').textContent='もう一度出撃';
 $('overlay').classList.remove('hidden');
}

function update(dt){
 if(!active||paused||ended)return;

 t+=dt;
 spawn-=dt;

 if(spawn<=0){
  spawnEnemy();
  spawn=Math.max(.34,1.2-t*.004);
 }

 player.x=Math.max(18,Math.min(W-18,player.x+move.x*player.speed*dt));
 player.y=Math.max(120,Math.min(H-28,player.y+move.y*player.speed*dt));
 player.inv=Math.max(0,player.inv-dt);

 shot-=dt;

 if(shot<=0&&enemies.length){
  let e=nearest(),a=Math.atan2(e.y-player.y,e.x-player.x);
  bullets.push({
   x:player.x+Math.cos(a)*14,
   y:player.y+Math.sin(a)*14,
   vx:Math.cos(a)*440,vy:Math.sin(a)*440,
   r:3,life:1.1
  });
  shot=delay;
 }

 for(let i=enemies.length-1;i>=0;i--){
  let e=enemies[i];
  let a=Math.atan2(player.y-e.y,player.x-e.x);
  e.x+=Math.cos(a)*e.speed*dt;
  e.y+=Math.sin(a)*e.speed*dt;

  if(d(player,e)<player.r+e.r&&player.inv<=0){
   const incoming=e.heavy?18:10;
   hp-=incoming*(1-armorReduction);
   player.inv=.65;
   pop(player.x,player.y,'#e46b57',8);
   if(hp<=0){hp=0;finish()}
  }
 }

 for(let i=bullets.length-1;i>=0;i--){
  let b=bullets[i],oldX=b.x,oldY=b.y;
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
  let hit=false;

  for(let j=enemies.length-1;j>=0;j--){
   let e=enemies[j];
   if(segmentHit(oldX,oldY,b.x,b.y,e.x,e.y,b.r+e.r)){
    e.hp-=damage;hit=true;
    pop(b.x,b.y,'#e4b45f',3);

    if(e.hp<=0){
     kills++;
     orbs.push({x:e.x,y:e.y,r:5});
     dropGear(e);
     pop(e.x,e.y,e.heavy?'#d68e50':'#83a6a5',9);
     enemies.splice(j,1);
    }
    break;
   }
  }

  if(hit||b.life<=0||b.x<0||b.x>W||b.y<0||b.y>H)
   bullets.splice(i,1);
 }

 for(let i=orbs.length-1;i>=0;i--){
  let o=orbs[i],z=d(player,o);

  if(z<110){
   o.x+=(player.x-o.x)*Math.min(1,dt*4);
   o.y+=(player.y-o.y)*Math.min(1,dt*4);
  }

  if(z<player.r+o.r+4){
   xp++;orbs.splice(i,1);

   if(xp>=need){
    xp-=need;
    level++;
    need=Math.ceil(need*1.32+2);
    levelup();
    return;
   }
  }
 }

 for(let i=drops.length-1;i>=0;i--){
  let o=drops[i];

  if(d(player,o)<player.r+o.r+12){
   pickupGear(o.item);
   drops.splice(i,1);
  }
 }

 for(let i=fx.length-1;i>=0;i--){
  let p=fx[i];
  p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;
  if(p.life<=0)fx.splice(i,1);
 }

 hud();
}

function draw(){
 g.clearRect(0,0,W,H);
 g.fillStyle='#14232a';
 g.fillRect(0,0,W,H);

 g.strokeStyle='#31434a55';

 for(let x=0;x<W;x+=42){
  g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke();
 }

 let off=(t*12)%42;

 for(let y=-42+off;y<H;y+=42){
  g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();
 }

 for(let o of orbs){
  g.fillStyle='#e4bd68';
  g.beginPath();g.arc(o.x,o.y,o.r,0,7);g.fill();
 }

 for(let o of drops){
  g.save();
  g.translate(o.x,o.y);
  g.rotate(Math.PI/4);
  g.shadowColor=o.item.color;
  g.shadowBlur=14;
  g.fillStyle=o.item.color;
  g.fillRect(-7,-7,14,14);
  g.restore();
 }

 for(let b of bullets){
  g.fillStyle='#f4d18a';
  g.beginPath();g.arc(b.x,b.y,3,0,7);g.fill();
 }

 for(let e of enemies){
  g.fillStyle=e.heavy?'#b36b48':'#9c5550';
  g.beginPath();g.arc(e.x,e.y,e.r,0,7);g.fill();
  g.strokeStyle='#e2a17b';g.stroke();
  g.fillStyle='#26343a';
  g.fillRect(e.x-e.r,e.y-e.r-7,e.r*2,3);
  g.fillStyle='#df8b69';
  g.fillRect(e.x-e.r,e.y-e.r-7,e.r*2*Math.max(0,e.hp/e.max),3);
 }

 for(let p of fx){
  g.globalAlpha=Math.max(0,p.life/.35);
  g.fillStyle=p.color;
  g.beginPath();g.arc(p.x,p.y,2.4,0,7);g.fill();
  g.globalAlpha=1;
 }

 if(player){
  g.globalAlpha=player.inv>0?.55:1;
  g.fillStyle='#d7e2e4';
  g.beginPath();g.arc(player.x,player.y,player.r,0,7);g.fill();
  g.strokeStyle='#e0b66d';g.lineWidth=3;
  g.beginPath();g.arc(player.x,player.y,player.r+4,0,7);g.stroke();
  g.globalAlpha=1;
 }

 requestAnimationFrame(draw);
}

/* 出撃・再開ボタン */
$('start').onclick=()=>{
 if(active&&paused&&!ended){
  paused=false;
  $('overlay').classList.add('hidden');
  $('start').textContent='出撃する';
  last=performance.now();
  return;
 }

 reset();
 $('overlay').classList.add('hidden');
 $('levelup').classList.add('hidden');
 $('levelup').style.display='';
 $('overlay-gear').classList.add('hidden');
 $('hint').classList.add('hidden');
 last=performance.now();
};

$('pause').onclick=()=>{
 if(!active||ended)return;

 paused=!paused;
 $('overlay-title').textContent=paused?'作戦一時停止':'出撃準備完了';
 $('overlay-copy').textContent=paused?
  '再開するには下のボタンを押す。':
  '左下をドラッグして移動。射撃は自動。';
 $('start').textContent=paused?'再開':'出撃する';
 $('overlay').classList.toggle('hidden',!paused);
};

const stick=$('stick'),knob=$('knob');

function set(e){
 let b=stick.getBoundingClientRect();
 let dx=e.clientX-(b.left+b.width/2);
 let dy=e.clientY-(b.top+b.height/2);
 let len=Math.hypot(dx,dy),m=35;

 if(len>m){dx=dx/len*m;dy=dy/len*m}

 knob.style.transform=`translate(${dx}px,${dy}px)`;
 move={x:dx/m,y:dy/m};
}

stick.onpointerdown=e=>{
 pointer=e.pointerId;
 stick.setPointerCapture(pointer);
 set(e);
};

stick.onpointermove=e=>{
 if(e.pointerId===pointer)set(e);
};

function release(e){
 if(e.pointerId===pointer){
  pointer=null;move={x:0,y:0};
  knob.style.transform='translate(0,0)';
 }
}

stick.onpointerup=release;
stick.onpointercancel=release;

function loop(now){
 let dt=Math.min(.04,(now-last)/1000||0);
 last=now;
 update(dt);
 requestAnimationFrame(loop);
}

reset();
active=false;
$('overlay').classList.remove('hidden');
$('overlay-gear').classList.add('hidden');
$('levelup').classList.add('hidden');

requestAnimationFrame(draw);
requestAnimationFrame(loop);

if('serviceWorker'in navigator&&location.protocol.startsWith('http'))
 navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
