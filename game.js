(()=>{
const c=document.getElementById('game'),g=c.getContext('2d'),$=id=>document.getElementById(id);
let W,H,D,player,enemies=[],bullets=[],orbs=[],fx=[],gearDrops=[],inventory=[],active=false,paused=false,ended=false,t=0,last=0,spawn=0,shot=0,kills=0,level=1,xp=0,need=5,hp=100,maxHp=100,damage=18,delay=.48,move={x:0,y:0},pointer=null,lootMessage='',lootMessageTime=0;
const INVENTORY_KEY='one-thumb-looter-inventory-v03';
const rarityTable=[
 {id:'common',name:'コモン',weight:55,color:'#c5d0d4',mult:1},
 {id:'uncommon',name:'アンコモン',weight:25,color:'#66c58b',mult:1.18},
 {id:'rare',name:'レア',weight:13,color:'#55a9e8',mult:1.42},
 {id:'epic',name:'エピック',weight:6,color:'#bd83e8',mult:1.75},
 {id:'legendary',name:'レジェンダリー',weight:1,color:'#e6ad4d',mult:2.2}
];
const gearTypes=[
 {id:'weapon',name:'武器',stats:['damage','rate']},
 {id:'mask',name:'マスク',stats:['health']},
 {id:'chest',name:'ボディアーマー',stats:['health','armor']},
 {id:'backpack',name:'バックパック',stats:['health','damage']},
 {id:'gloves',name:'グローブ',stats:['damage','rate']},
 {id:'holster',name:'ホルスター',stats:['rate','health']},
 {id:'kneepads',name:'ニーパッド',stats:['health','armor']}
];
function loadInventory(){try{const saved=JSON.parse(localStorage.getItem(INVENTORY_KEY)||'[]');inventory=Array.isArray(saved)?saved:[]}catch(e){inventory=[]}}
function saveInventory(){try{localStorage.setItem(INVENTORY_KEY,JSON.stringify(inventory))}catch(e){}}
function size(){D=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;c.width=W*D;c.height=H*D;c.style.width=W+'px';c.style.height=H+'px';g.setTransform(D,0,0,D,0,0)}
addEventListener('resize',size);size();
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const r=(a,b)=>a+Math.random()*(b-a);
function reset(){player={x:W/2,y:H*.56,r:13,speed:190,inv:0};enemies=[];bullets=[];orbs=[];fx=[];gearDrops=[];active=true;paused=false;ended=false;t=0;spawn=0;shot=0;kills=0;level=1;xp=0;need=5;hp=maxHp=100;damage=18;delay=.48;hud();$('gear-count').textContent=inventory.length}
function hud(){$('hp').textContent=Math.ceil(hp)+' / '+maxHp;$('hpbar').style.width=(100*hp/maxHp)+'%';$('level').textContent=level;$('xpbar').style.width=(100*xp/need)+'%';$('kills').textContent=kills;$('time').textContent=String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');$('gear-count').textContent=inventory.length}
function spawnEnemy(){let s=Math.floor(r(0,4)),x=s===0?r(0,W):s===1?-20:s===2?W+20:r(0,W),y=s===0?-20:s===1?r(120,H):s===2?r(120,H):H+20,heavy=Math.random()<Math.min(.25,t/240);enemies.push({x,y,r:heavy?17:11,hp:heavy?78:36,max:heavy?78:36,speed:heavy?36:57,heavy})}
function nearest(){let b=null,bd=1e9;for(const e of enemies){let z=d(player,e);if(z<bd){bd=z;b=e}}return b}
function pop(x,y,color,n=6){for(let i=0;i<n;i++){let a=r(0,Math.PI*2),s=r(30,130);fx.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.35,color})}}
function levelup(){paused=true;$('levelup').classList.remove('hidden')}
function rollRarity(){let n=Math.random()*100,total=0;for(const item of rarityTable){total+=item.weight;if(n<total)return item}return rarityTable[0]}
function rollGearType(){return gearTypes[Math.floor(Math.random()*gearTypes.length)]}
function createGearDrop(enemy){
 const chance=enemy.heavy?.18:.07;
 if(Math.random()>=chance)return;
 const rarity=rollRarity(),type=rollGearType(),base=Math.round(r(4,9)*rarity.mult);
 const gear={id:'gear-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),type:type.id,typeName:type.name,rarity:rarity.id,rarityName:rarity.name,color:rarity.color,stats:{damage:0,health:0,rate:0,armor:0},foundAt:new Date().toISOString()};
 for(const stat of type.stats){if(stat==='damage')gear.stats.damage=Math.max(1,Math.round(base*.35));if(stat==='health')gear.stats.health=Math.max(2,Math.round(base*1.5));if(stat==='rate')gear.stats.rate=Number((base*.004).toFixed(3));if(stat==='armor')gear.stats.armor=Math.max(1,Math.round(base*.7))}
 gearDrops.push({x:enemy.x,y:enemy.y,r:9,gear,life:45});
}
function pickupGear(){
 for(let i=gearDrops.length-1;i>=0;i--){
  const drop=gearDrops[i],dist=d(player,drop);
  if(dist<player.r+drop.r+13){
   inventory.push(drop.gear);saveInventory();$('overlay-gear').textContent=inventory.length+'個';gearDrops.splice(i,1);
   lootMessage=drop.gear.rarityName+' '+drop.gear.typeName+' を入手！';lootMessageTime=2.2;
   pop(player.x,player.y,drop.gear.color,12);hud();
  }
 }
}
document.querySelectorAll('[data-upgrade]').forEach(b=>b.onclick=()=>{if(b.dataset.upgrade==='damage')damage*=1.25;if(b.dataset.upgrade==='rate')delay*=.82;if(b.dataset.upgrade==='health'){maxHp+=20;hp=maxHp}$('levelup').classList.add('hidden');paused=false;hud()});
function finish(){active=false;ended=true;$('overlay-gear').textContent=inventory.length+'個';$('overlay-title').textContent='作戦終了';$('overlay-copy').textContent=`撃破 ${kills} · LV ${level} · 装備回収 ${inventory.length}個 · 生存 ${$('time').textContent}`;$('start').textContent='もう一度出撃';$('overlay').classList.remove('hidden')}
function update(dt){
 if(!active||paused||ended)return;
 t+=dt;spawn-=dt;if(spawn<=0){spawnEnemy();spawn=Math.max(.34,1.2-t*.004)}
 player.x=Math.max(18,Math.min(W-18,player.x+move.x*player.speed*dt));player.y=Math.max(120,Math.min(H-28,player.y+move.y*player.speed*dt));player.inv=Math.max(0,player.inv-dt);
 shot-=dt;if(shot<=0&&enemies.length){let e=nearest(),a=Math.atan2(e.y-player.y,e.x-player.x);bullets.push({x:player.x+Math.cos(a)*14,y:player.y+Math.sin(a)*14,vx:Math.cos(a)*440,vy:Math.sin(a)*440,r:3,life:1.1});shot=delay}
 for(let i=enemies.length-1;i>=0;i--){let e=enemies[i],a=Math.atan2(player.y-e.y,player.x-e.x);e.x+=Math.cos(a)*e.speed*dt;e.y+=Math.sin(a)*e.speed*dt;if(d(player,e)<player.r+e.r&&player.inv<=0){hp-=e.heavy?18:10;player.inv=.65;pop(player.x,player.y,'#e46b57',8);if(hp<=0){hp=0;finish()}}}
 for(let i=bullets.length-1;i>=0;i--){let b=bullets[i],oldX=b.x,oldY=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;let hit=false;for(let j=enemies.length-1;j>=0;j--){let e=enemies[j];if(segmentHit(oldX,oldY,b.x,b.y,e.x,e.y,b.r+e.r)){e.hp-=damage;hit=true;pop(b.x,b.y,'#e4b45f',3);if(e.hp<=0){kills++;orbs.push({x:e.x,y:e.y,r:5});createGearDrop(e);pop(e.x,e.y,e.heavy?'#d68e50':'#83a6a5',9);enemies.splice(j,1)}break}}if(hit||b.life<=0||b.x<0||b.x>W||b.y<0||b.y>H)bullets.splice(i,1)}
 for(let i=orbs.length-1;i>=0;i--){let o=orbs[i],z=d(player,o);if(z<110){o.x+=(player.x-o.x)*Math.min(1,dt*4);o.y+=(player.y-o.y)*Math.min(1,dt*4)}if(z<player.r+o.r+4){xp++;orbs.splice(i,1);if(xp>=need){xp-=need;level++;need=Math.ceil(need*1.32+2);levelup()}}}
 for(let i=gearDrops.length-1;i>=0;i--){gearDrops[i].life-=dt;if(gearDrops[i].life<=0)gearDrops.splice(i,1)}
 pickupGear();
 for(let i=fx.length-1;i>=0;i--){let p=fx[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;if(p.life<=0)fx.splice(i,1)}
 lootMessageTime=Math.max(0,lootMessageTime-dt);hud()
}
function segmentHit(ax,ay,bx,by,cx,cy,radius){const dx=bx-ax,dy=by-ay,len2=dx*dx+dy*dy;let u=len2===0?0:((cx-ax)*dx+(cy-ay)*dy)/len2;u=Math.max(0,Math.min(1,u));const px=ax+u*dx,py=ay+u*dy;return Math.hypot(cx-px,cy-py)<=radius}
function draw(){
 g.clearRect(0,0,W,H);g.fillStyle='#14232a';g.fillRect(0,0,W,H);g.strokeStyle='#31434a55';
 for(let x=0;x<W;x+=42){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}
 let off=(t*12)%42;for(let y=-42+off;y<H;y+=42){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
 for(let o of orbs){g.fillStyle='#e4bd68';g.beginPath();g.arc(o.x,o.y,o.r,0,7);g.fill()}
 for(let drop of gearDrops){g.save();g.translate(drop.x,drop.y);g.rotate(Math.PI/4);g.fillStyle=drop.gear.color;g.shadowColor=drop.gear.color;g.shadowBlur=13;g.fillRect(-7,-7,14,14);g.restore();g.fillStyle='#f5f0dc';g.font='9px sans-serif';g.textAlign='center';g.fillText('◆',drop.x,drop.y+3)}
 for(let b of bullets){g.fillStyle='#f4d18a';g.beginPath();g.arc(b.x,b.y,3,0,7);g.fill()}
 for(let e of enemies){g.fillStyle=e.heavy?'#b36b48':'#9c5550';g.beginPath();g.arc(e.x,e.y,e.r,0,7);g.fill();g.strokeStyle='#e2a17b';g.stroke();g.fillStyle='#26343a';g.fillRect(e.x-e.r,e.y-e.r-7,e.r*2,3);g.fillStyle='#df8b69';g.fillRect(e.x-e.r,e.y-e.r-7,e.r*2*Math.max(0,e.hp/e.max),3)}
 for(let p of fx){g.globalAlpha=Math.max(0,p.life/.35);g.fillStyle=p.color;g.beginPath();g.arc(p.x,p.y,2.4,0,7);g.fill();g.globalAlpha=1}
 if(player){g.globalAlpha=player.inv>0?.55:1;g.fillStyle='#d7e2e4';g.beginPath();g.arc(player.x,player.y,player.r,0,7);g.fill();g.strokeStyle='#e0b66d';g.lineWidth=3;g.beginPath();g.arc(player.x,player.y,player.r+4,0,7);g.stroke();g.globalAlpha=1}
 if(lootMessageTime>0){g.globalAlpha=Math.min(1,lootMessageTime);g.fillStyle='#111b22dd';g.fillRect(W*.12,H*.19,W*.76,34);g.strokeStyle='#d5ad55';g.strokeRect(W*.12,H*.19,W*.76,34);g.fillStyle='#f2e5c8';g.font='bold 12px sans-serif';g.textAlign='center';g.fillText(lootMessage,W/2,H*.19+22);g.globalAlpha=1}
 requestAnimationFrame(draw)
}
$('start').onclick=()=>{reset();$('overlay').classList.add('hidden');$('hint').classList.add('hidden');last=performance.now()};
$('pause').onclick=()=>{if(!active||ended)return;paused=!paused;$('overlay-title').textContent=paused?'作戦一時停止':'出撃準備完了';$('overlay-copy').textContent=paused?'再開するには下のボタンを押す。':'左下をドラッグして移動。射撃は自動。';$('start').textContent=paused?'再開':'出撃する';$('overlay').classList.toggle('hidden',!paused)};
const stick=$('stick'),knob=$('knob');
function set(e){let b=stick.getBoundingClientRect(),dx=e.clientX-(b.left+b.width/2),dy=e.clientY-(b.top+b.height/2),len=Math.hypot(dx,dy),m=35;if(len>m){dx=dx/len*m;dy=dy/len*m}knob.style.transform=`translate(${dx}px,${dy}px)`;move={x:dx/m,y:dy/m}}
stick.onpointerdown=e=>{pointer=e.pointerId;stick.setPointerCapture(pointer);set(e)};
stick.onpointermove=e=>{if(e.pointerId===pointer)set(e)};
function release(e){if(e.pointerId===pointer){pointer=null;move={x:0,y:0};knob.style.transform='translate(0,0)'}}
stick.onpointerup=release;stick.onpointercancel=release;
function loop(now){let dt=Math.min(.04,(now-last)/1000||0);last=now;update(dt);requestAnimationFrame(loop)}
loadInventory();reset();$('overlay-gear').textContent=inventory.length+'個';active=false;$('overlay').classList.remove('hidden');requestAnimationFrame(draw);requestAnimationFrame(loop);
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
