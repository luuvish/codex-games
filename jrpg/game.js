'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('field'), ctx = canvas.getContext('2d');
  const dialog = $('dialog');
  const keys = new Set();
  const SAVE = 'emberfall.adventure.v1', AUDIO = 'emberfall.sound';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const now = () => performance.now()/1000;
  const woods = [[454,141],[524,141],[530,192],[570,211],[607,203],[698,210],[729,223],[729,247],[775,273],[839,292],[889,296],[894,320],[851,375],[803,438],[754,488],[698,525],[618,568],[559,592],[533,630],[393,630],[401,586],[378,548],[306,531],[267,493],[231,483],[214,435],[171,415],[156,383],[123,354],[142,307],[110,280],[143,246],[208,222],[302,203],[410,209],[443,191]];
  const sanctum = [[103,207],[449,207],[449,175],[513,175],[513,207],[858,207],[868,257],[851,550],[813,564],[516,564],[516,625],[444,625],[444,565],[134,565],[101,539],[90,292]];
  const floors={woods,sanctum};
  const gates={woods:{x:488,y:159},sanctum:{x:480,y:185}};
  const entrance={x:480,y:609};
  const names={slime:'이슬 슬라임',bat:'그늘박쥐',boss:'성소의 파수꾼'};
  let audioOn=false, audioContext, musicalTime=0, noteIndex=0, storageAvailable=true;
  let mode='', path=[], directedInteraction=false, nextSave=0, hudTime=0, toastEnd=0, frameTime=now(), gameTime=0;

  function inside(x,y,polygon){
    let hit=false;
    for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
      const a=polygon[i], b=polygon[j];
      if((a[1]>y)!==(b[1]>y) && x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;
    }
    return hit;
  }
  function walkable(x,y){return inside(x,y,floors[game.room]);}
  function move(a, dx, dy){
    if(walkable(a.x+dx,a.y+dy)){a.x+=dx;a.y+=dy;return;}
    if(walkable(a.x+dx,a.y))a.x+=dx;
    if(walkable(a.x,a.y+dy))a.y+=dy;
  }
  function makeEnemy(id,kind,x,y){
    const hp=kind==='boss'?260:kind==='bat'?28:34;
    return {id,kind,x,y,homeX:x,homeY:y,hp,maxHp:hp,fx:1,fy:0,awake:false,flash:0,cooldown:.6,skill:1.8,cycle:0,stun:0};
  }
  function newGame(){
    return {room:'woods',stones:0,bossDown:false,complete:false,level:1,xp:0,potions:3,
      player:{x:479,y:426,fx:.5,fy:.86,hp:100,mp:40,walking:false,stride:0,invul:0,flash:0,slashTime:0,slashCD:0,fireCD:0,bumpCD:0,dashCD:0,dashTime:0},
      enemies:[makeEnemy(1,'slime',299,334),makeEnemy(2,'bat',646,292),makeEnemy(3,'slime',720,453)],
      drops:[],bullets:[],warnings:[],particles:[],log:['이슬빛 숲에 도착했습니다.'],target:null,active:false,shake:0,lastInput:0};
  }
  let game=newGame();
  function maxHp(){return 100+(game.level-1)*20;}
  function maxMp(){return 40+(game.level-1)*8;}
  function needXp(){return game.level*30;}
  function save(){
    if(!storageAvailable)return;
    const g=game, p=g.player;
    const data={version:1,room:g.room,stones:g.stones,bossDown:g.bossDown,complete:g.complete,level:g.level,xp:g.xp,potions:g.potions,
      player:{x:p.x,y:p.y,fx:p.fx,fy:p.fy,hp:p.hp,mp:p.mp},enemies:g.enemies.map(({id,kind,x,y,hp})=>({id,kind,x,y,hp})),drops:g.drops,log:g.log};
    try{localStorage.setItem(SAVE,JSON.stringify(data));}catch{storageAvailable=false;}
  }
  function restore(){
    try{
      audioOn=localStorage.getItem(AUDIO)==='on';
      const d=JSON.parse(localStorage.getItem(SAVE));
      if(!d||d.version!==1||!Object.hasOwn(floors,d.room)||!d.player||!Array.isArray(d.enemies)||!Array.isArray(d.drops))return;
      const numbers=[d.stones,d.level,d.xp,d.potions,...['x','y','hp','mp','fx','fy'].map(k=>d.player[k])];
      if(!numbers.every(Number.isFinite)||!Number.isInteger(d.stones)||d.stones<0||d.stones>3||!Number.isInteger(d.level)||d.level<1||d.level>10)return;
      const foes=d.enemies.map(e=>{
        if(!Object.hasOwn(names,e.kind)||![e.id,e.x,e.y,e.hp].every(Number.isFinite)||e.hp<=0||!inside(e.x,e.y,floors[d.room]))throw Error('enemy');
        const fresh=makeEnemy(e.id,e.kind,e.x,e.y);fresh.hp=Math.min(fresh.maxHp,e.hp);return fresh;
      });
      if(d.drops.some(s=>![s.id,s.x,s.y].every(Number.isFinite)))return;
      game.room=d.room;game.stones=d.stones;game.level=d.level;game.xp=Math.max(0,d.xp);
      game.potions=clamp(Math.floor(d.potions),0,20);game.bossDown=!!d.bossDown;game.complete=!!d.complete;
      game.enemies=foes;game.drops=d.drops;Object.assign(game.player,d.player);
      if(!walkable(game.player.x,game.player.y))Object.assign(game.player,{x:480,y:420});
      game.player.hp=clamp(d.player.hp,0,maxHp());game.player.mp=clamp(d.player.mp,0,maxMp());
      if(Array.isArray(d.log))game.log=d.log.filter(s=>typeof s==='string').slice(-30);
    }catch{/* A new journey can still run when browser storage is unavailable. */}
  }
  function log(message){
    game.log.push(message);if(game.log.length>30)game.log.shift();$('latestLog').textContent=message;
  }
  function toast(message,seconds=1.8){
    $('toast').textContent=message;$('toast').classList.add('show');toastEnd=now()+seconds;
  }
  function refreshText(id,s){const node=$(id);if(node.textContent!==s)node.textContent=s;}
  function hud(){
    const g=game,p=g.player,forest=g.room==='woods';
    refreshText('chapter',forest?'CHAPTER I':'CHAPTER II');
    refreshText('areaName',forest?'이슬빛 숲':'잿불의 성소');
    refreshText('areaEnglish',forest?'Dewlight Woods':'Ember Sanctum');
    refreshText('zoneName',forest?'성소 앞뜰':'파수꾼의 전당');
    refreshText('level','LV. '+String(g.level).padStart(2,'0'));
    for(const [id,value,max] of [['hp',p.hp,maxHp()],['mp',p.mp,maxMp()],['xp',g.xp,needXp()]]){
      refreshText(id+'Text',Math.floor(value)+' / '+max);
      $(id+'Fill').style.width=clamp(value/max*100,0,100)+'%';
    }
    refreshText('potionCount','×'+g.potions);
    let quest=['잠든 성소의 봉인','숲의 마물을 물리치고 흩어진 정령석을 모으세요.','정령석 수집',g.stones,3];
    if(g.complete)quest=['숲에 돌아온 빛','잿불의 서약을 이루었습니다. 되살아난 숲을 자유롭게 둘러보세요.','서약 완수',1,1];
    else if(g.bossDown)quest=['마지막 잿불','성소 북쪽 제단에서 잿불을 되찾으세요.','잿불 회수',0,1];
    else if(!forest)quest=['깨어난 파수꾼','붉은 경고 범위를 피해 성소의 파수꾼을 쓰러뜨리세요.','파수꾼 격파',0,1];
    else if(g.stones===3)quest=['열린 숲의 성소','북쪽 돌계단을 따라 올라가 성소 안으로 들어가세요.','정령석 수집',3,3];
    refreshText('questTitle',quest[0]);refreshText('questCopy',quest[1]);refreshText('goalLabel',quest[2]);
    if($('goalCount').dataset.count!==quest.slice(3).join('/')){
      $('goalCount').innerHTML=quest[3]+' <i>/ '+quest[4]+'</i>';$('goalCount').dataset.count=quest.slice(3).join('/');
    }
    refreshText('latestLog',g.log.at(-1)||'이슬빛 숲에 도착했습니다.');
    const boss=g.enemies.find(e=>e.kind==='boss');
    $('bossBar').hidden=!boss;if(boss)$('bossFill').style.width=boss.hp/boss.maxHp*100+'%';
    const action=nearAction();$('interactPrompt').hidden=!action||!!mode;
    if(action)$('interactPrompt').querySelector('span').textContent=action;
  }

  function tone(frequency,duration,wave='sine',volume=.06,end=frequency,delay=0){
    if(!audioOn||!audioContext||audioContext.state!=='running')return;
    const ac=audioContext,start=ac.currentTime+delay,osc=ac.createOscillator(),gain=ac.createGain();
    osc.type=wave;osc.frequency.setValueAtTime(frequency,start);osc.frequency.exponentialRampToValueAtTime(Math.max(end,20),start+duration);
    gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(volume,start+.013);
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration);osc.connect(gain);gain.connect(ac.destination);osc.start(start);osc.stop(start+duration+.02);
  }
  function unlockSound(){
    if(!audioOn)return;
    try{audioContext ||= new (window.AudioContext||window.webkitAudioContext)();
      if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
    }catch{audioOn=false;audioLabel();}
  }
  function sound(kind){
    if(kind==='slash')tone(350,.11,'triangle',.10,70);
    if(kind==='fire')tone(520,.23,'sawtooth',.035,95);
    if(kind==='hit')tone(180,.12,'square',.033,48);
    if(kind==='hurt')tone(150,.19,'triangle',.12,48);
    if(kind==='dash')tone(210,.13,'sine',.07,500);
    if(kind==='loot'||kind==='heal'){tone(587,.24,'sine',.10);tone(880,.34,'sine',.08,880,.1);}
    if(kind==='clear'){[392,494,587,784].forEach((n,i)=>tone(n,.5,'triangle',.07,n,i*.13));}
  }
  function audioLabel(){
    $('audioButton').setAttribute('aria-pressed',String(audioOn));$('audioButton').querySelector('span').textContent=audioOn?'소리 켬':'소리 끔';
    $('audioButton').querySelector('use').setAttribute('href',audioOn?'#i-volume':'#i-mute');
  }
  function music(dt){
    if(!audioOn||!audioContext||audioContext.state!=='running')return;
    musicalTime-=dt;if(musicalTime>0)return;
    musicalTime=game.room==='woods'?.64:.49;
    const melody=game.room==='woods'?[329.63,0,392,440,0,493.88,392,0,293.66,329.63,0,392,293.66,0,246.94,0]:[220,0,261.63,0,293.66,220,0,196,220,0,329.63,293.66];
    const note=melody[noteIndex%melody.length];if(note)tone(note,.83,'sine',.032);
    if(noteIndex%4===0)tone(game.room==='woods'?130.81:110,1.5,'triangle',.018);noteIndex++;
  }
  function burst(x,y,color,count=12){
    for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2, v=18+Math.random()*80;
      game.particles.push({x,y,dx:Math.cos(a)*v,dy:Math.sin(a)*v-12,life:.28+Math.random()*.28,color,size:2+Math.random()*3});}
  }
  function number(x,y,text,color){game.particles.push({x,y,dx:0,dy:-28,life:.72,text:String(text),color});}
  function awaken(){game.active=true;game.lastInput=gameTime;unlockSound();}
  function cancelPath(){path=[];game.target=null;directedInteraction=false;}
  function experience(amount){
    game.xp+=amount;
    while(game.xp>=needXp()){
      game.xp-=needXp();game.level++;game.player.hp=maxHp();game.player.mp=maxMp();
      burst(game.player.x,game.player.y-35,'#ffe296',30);log('레벨 '+game.level+' 달성! 생명력과 마력이 회복되었습니다.');toast('레벨 '+game.level+' 달성 · 생명력과 마력 회복');sound('clear');
    }
  }
  function hit(e,amount){
    if(!game.enemies.includes(e))return;
    e.hp-=amount;e.flash=.14;e.stun=e.kind==='boss'?.03:.17;e.awake=true;
    number(e.x,e.y-(e.kind==='boss'?112:47),amount,'#fff0bd');burst(e.x,e.y-22,'#f9dc93',7);sound('hit');
    if(e.hp>0)return;
    game.enemies=game.enemies.filter(v=>v!==e);
    if(e.kind==='boss'){
      game.bossDown=true;game.bullets=game.bullets.filter(b=>!b.hostile);game.warnings=[];
      log('파수꾼을 물리쳤습니다. 북쪽 제단의 잿불이 깨어납니다.');experience(36);toast('파수꾼 격파 · 북쪽 제단으로');sound('clear');
    }else{
      game.drops.push({id:e.id,x:e.x,y:e.y});log(names[e.kind]+' 격파 · 정령석을 떨어뜨렸습니다.');experience(e.kind==='bat'?16:12);
    }
    burst(e.x,e.y-20,e.kind==='boss'?'#ffba65':'#adf1cf',23);hud();save();
  }
  function hurt(amount){
    const p=game.player;if(p.invul>0||p.hp<=0)return;
    p.hp=Math.max(0,p.hp-amount);p.invul=.72;p.flash=.16;game.shake=2.5;
    number(p.x,p.y-61,'−'+amount,'#ffaf99');sound('hurt');hud();
    if(p.hp===0){log('리온이 쓰러졌습니다.');save();openPanel('defeat');}
  }
  function aim(range){
    const p=game.player;
    return game.enemies.map(e=>({e,d:distance(e,p),dot:((e.x-p.x)*p.fx+(e.y-p.y)*p.fy)/(distance(e,p)||1)}))
      .filter(v=>v.d<range&&(v.dot>.12||v.d<85)).sort((a,b)=>a.d-b.d)[0]?.e;
  }
  function use(action){
    if(mode||game.player.hp<=0)return;
    awaken();const p=game.player;
    if(action==='interact'){interact();return;}
    if(action==='slash'){
      if(p.slashCD>0)return;
      p.slashCD=.32;p.slashTime=.23;sound('slash');
      const target=aim(78);if(target){const d=distance(p,target)||1;p.fx=(target.x-p.x)/d;p.fy=(target.y-p.y)/d;}
      for(const e of [...game.enemies]){
        const d=distance(e,p);
        if(d<(e.kind==='boss'?90:73)&&((e.x-p.x)*p.fx+(e.y-p.y)*p.fy>-.22*d||d<32))hit(e,14+game.level*3);
      }
    }else if(action==='fire'){
      if(p.fireCD>0)return;
      if(p.mp<6){p.fireCD=.45;toast('화염구에 필요한 마력은 6입니다.');return;}
      p.mp-=6;p.fireCD=.43;let dx=p.fx,dy=p.fy;const e=aim(370);
      if(e){const d=distance(p,e)||1;dx=(e.x-p.x)/d;dy=(e.y-p.y)/d;}
      game.bullets.push({x:p.x+dx*12,y:p.y+dy*12,vx:dx*400,vy:dy*400,life:1.18,hostile:false});sound('fire');
    }else if(action==='potion'){
      if(p.hp>=maxHp()){toast('생명력이 가득 차 있습니다.');return;}
      if(game.potions===0){toast('남은 회복약이 없습니다.');return;}
      game.potions--;const restored=Math.min(50,maxHp()-p.hp);p.hp+=restored;
      number(p.x,p.y-55,'+'+restored,'#a9ecc1');burst(p.x,p.y-25,'#b7e7a5');log('회복약으로 생명력 '+restored+' 회복');sound('heal');save();
    }else if(action==='dash'){
      if(p.dashCD>0)return;
      p.dashTime=.16;p.dashCD=.9;p.invul=Math.max(p.invul,.25);sound('dash');
    }
    const slot=document.querySelector('.slot[data-action="'+action+'"]');
    if(slot){slot.classList.add('active');setTimeout(()=>slot.classList.remove('active'),130);}
    hud();
  }
  function collect(){
    const p=game.player;
    for(const d of [...game.drops]){
      const distanceTo=distance(p,d);
      if(distanceTo<50){
        game.drops=game.drops.filter(a=>a!==d);game.stones=Math.min(3,game.stones+1);
        burst(d.x,d.y-14,'#b2f2d7');sound('loot');log('정령석을 모았습니다. ('+game.stones+'/3)');
        if(game.stones===3){log('세 정령석이 공명합니다. 북쪽 성소의 봉인이 풀렸습니다.');toast('봉인이 풀렸습니다 · 북쪽 성소로',3);}
        else toast('정령석 획득 · '+game.stones+' / 3');
        hud();save();
      }
    }
  }
  function nearAction(){
    const g=game,p=g.player;
    if(g.room==='woods'&&distance(p,gates.woods)<55)return g.stones===3?'성소에 들어가기':'봉인 살펴보기';
    if(g.room==='sanctum'&&distance(p,gates.sanctum)<55)return g.complete?'제단 살펴보기':g.bossDown?'잿불 되찾기':'제단 살펴보기';
    if(g.room==='sanctum'&&distance(p,entrance)<43)return '숲으로 돌아가기';
    return '';
  }
  function switchRoom(room){
    const g=game;g.room=room;g.enemies=room==='sanctum'&&!g.bossDown?[makeEnemy(4,'boss',486,335)]:[];
    Object.assign(g.player,room==='woods'?{x:488,y:199,fx:0,fy:1}:{x:480,y:540,fx:0,fy:-1});
    g.player.invul=.8;g.player.dashTime=0;g.bullets=[];g.particles=[];g.warnings=[];g.active=false;g.shake=0;cancelPath();keys.clear();
    log(room==='woods'?'이슬빛 숲으로 돌아왔습니다.':'잿불의 성소에 들어섰습니다.');hud();save();
  }
  function interact(){
    collect();const action=nearAction();
    if(!action){toast('조사할 대상 가까이로 이동하세요.');return;}
    if(game.room==='woods'){
      if(game.stones<3){toast('세 개의 정령석이 필요한 봉인입니다. ('+game.stones+'/3)',2.5);return;}
      switchRoom('sanctum');return;
    }
    if(distance(game.player,entrance)<43){switchRoom('woods');return;}
    if(!game.bossDown){toast('파수꾼이 제단을 지키고 있습니다.');return;}
    if(game.complete){toast('되살아난 잿불이 숲을 비춥니다.');return;}
    game.complete=true;log('잿불의 서약을 이루었습니다. 이슬빛 숲에 빛이 돌아왔습니다.');sound('clear');save();hud();openPanel('victory');
  }

  function updateEnemies(dt){
    const g=game,p=g.player;
    for(const e of g.enemies){
      const d=distance(e,p), dx=(p.x-e.x)/(d||1),dy=(p.y-e.y)/(d||1),boss=e.kind==='boss';
      e.flash=Math.max(0,e.flash-dt);e.stun=Math.max(0,e.stun-dt);e.cooldown=Math.max(0,e.cooldown-dt);
      if(!g.active||e.stun>0)continue;
      if(d<(boss?380:170))e.awake=true;
      if(!e.awake)continue;
      e.fx=dx;e.fy=dy;
      if(boss){
        e.skill-=dt;
        if(e.skill<=0){
          e.cycle++;e.skill=e.cycle%2?2.65:2.55;e.stun=.62;
          if(e.cycle%2){
            g.warnings.push({x:p.x,y:p.y,radius:69,time:.83,duration:.83});sound('hurt');
          }else{
            const a=Math.atan2(dy,dx);
            for(let i=-2;i<=2;i++)g.bullets.push({x:e.x,y:e.y-6,vx:Math.cos(a+i*.29)*138,vy:Math.sin(a+i*.29)*138,life:2.8,hostile:true});
            sound('fire');
          }
        }
      }
      const contact=boss?43:e.kind==='bat'?19:23;
      if(d>contact-3 && e.stun===0){
        const speed=boss?33:e.kind==='bat'?55:32;
        const sway=e.kind==='slime'?.68+.44*Math.sin(gameTime*5+e.id):1;
        move(e,dx*speed*sway*dt,dy*speed*sway*dt);
      }
      if(d<=contact+5 && p.walking && p.bumpCD<=0 && (p.fx*dx+p.fy*dy)<-.1){
        p.bumpCD=.43;const flank=Math.abs(p.fx*dy-p.fy*dx)>.36;
        hit(e,(flank?16:10)+game.level*2);
        if(!g.enemies.includes(e))continue;
        if(flank)p.invul=Math.max(p.invul,.24);
        if(!boss)move(e,-dx*10,-dy*10);
      }
      if(d<contact && e.cooldown<=0){e.cooldown=boss?1:.9;hurt(boss?15:e.kind==='bat'?9:7);if(mode)return;}
    }
  }
  function updateBullets(dt){
    for(const b of [...game.bullets]){
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
      if(b.hostile){if(distance(b,game.player)<21){b.life=0;hurt(13);}}
      else{
        const e=game.enemies.find(e=>distance(e,b)<(e.kind==='boss'?42:24));
        if(e){b.life=0;hit(e,23+game.level*3);burst(b.x,b.y-18,'#ffba68');}
      }
      if(b.life<=0||!walkable(b.x,b.y))game.bullets=game.bullets.filter(v=>v!==b);
      if(mode)return;
    }
  }
  function clearLine(a,b){
    const length=distance(a,b),n=Math.ceil(length/7);
    for(let i=1;i<=n;i++)if(!walkable(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;
    return true;
  }
  // Route taps around the river and the roots bordering the shrine steps.
  function route(from,to){
    if(clearLine(from,to))return [to];
    const step=16,columns=60,rows=40,point=i=>({x:(i%columns+.5)*step,y:(Math.floor(i/columns)+.5)*step});
    function closest(pos){
      let best=-1,min=Infinity;
      for(let i=0;i<columns*rows;i++){
        const n=point(i),d=distance(pos,n);
        if(d<min&&walkable(n.x,n.y)&&clearLine(pos,n)){best=i;min=d;}
      }return best;
    }
    const first=closest(from),last=closest(to);if(first<0||last<0)return [];
    const queue=[first],parent=new Map([[first,-1]]);
    for(let k=0;k<queue.length&&!parent.has(last);k++){
      const a=queue[k],pa=point(a);
      for(const off of [-1,1,-columns,columns,-columns-1,-columns+1,columns-1,columns+1]){
        const n=a+off;if(n<0||n>=columns*rows||parent.has(n))continue;
        const pn=point(n);if(distance(pa,pn)>step*1.5||!walkable(pn.x,pn.y)||!clearLine(pa,pn))continue;
        queue.push(n);parent.set(n,a);
      }
    }
    if(!parent.has(last))return [];
    const result=[to];for(let n=last;n!==first;n=parent.get(n))result.unshift(point(n));
    const simple=[];let anchor=from;
    for(let i=0;i<result.length;i++){if(i+1<result.length&&clearLine(anchor,result[i+1]))continue;simple.push(result[i]);anchor=result[i];}
    return simple;
  }
  function pointTo(x,y){
    if(mode)return;
    awaken();cancelPath();let to={x,y};
    const gate=gates[game.room];
    if(Math.abs(x-gate.x)<52&&y>32&&y<gate.y+26){to={...gate};directedInteraction=true;}
    else if(game.room==='sanctum'&&distance(to,entrance)<46){to={...entrance};directedInteraction=true;}
    else{
      const e=game.enemies.find(e=>Math.abs(e.x-x)<(e.kind==='boss'?63:28)&&y>=e.y-(e.kind==='boss'?138:61)&&y<=e.y+8);
      if(e)to={x:e.x,y:e.y};
    }
    if(!walkable(to.x,to.y)){
      let best=null,min=Infinity;
      for(let a=0;a<Math.PI*2;a+=Math.PI/12)for(let r=5;r<=55;r+=5){
        const pt={x:x+Math.cos(a)*r,y:y+Math.sin(a)*r};if(r<min&&walkable(pt.x,pt.y)){best=pt;min=r;break;}
      }
      if(!best)return;to=best;
    }
    path=route(game.player,to);game.target=path.length?to:null;
  }
  function update(dt){
    const g=game,p=g.player;
    for(const key of ['invul','flash','slashTime','slashCD','fireCD','dashCD','bumpCD'])p[key]=Math.max(0,p[key]-dt);
    const held=(...codes)=>codes.some(k=>keys.has(k));
    let dx=Number(held('ArrowRight','KeyD'))-Number(held('ArrowLeft','KeyA')),dy=Number(held('ArrowDown','KeyS'))-Number(held('ArrowUp','KeyW'));
    if(dx||dy)cancelPath();
    else if(path.length){
      while(path.length&&distance(p,path[0])<4)path.shift();
      if(path.length){dx=path[0].x-p.x;dy=path[0].y-p.y;}
      else{const shouldInteract=directedInteraction;cancelPath();if(shouldInteract){interact();return;}}
    }
    const len=Math.hypot(dx,dy);p.walking=len>0||p.dashTime>0;
    if(len){p.fx=dx/len;p.fy=dy/len;g.lastInput=gameTime;}
    if(p.walking){
      const speed=p.dashTime>0?445:143;p.stride+=dt*12;const amount=path.length&&p.dashTime<=0?Math.min(len,speed*dt):speed*dt;
      move(p,p.fx*amount,p.fy*amount);
    }
    p.dashTime=Math.max(0,p.dashTime-dt);
    if(keys.has('KeyZ'))use('slash');if(keys.has('KeyX'))use('fire');
    p.mp=Math.min(maxMp(),p.mp+dt*(g.room==='woods'?2.1:1.8));
    updateEnemies(dt);if(mode)return;updateBullets(dt);if(mode)return;
    for(const w of [...g.warnings]){
      w.time-=dt;
      if(w.time<=0){if(Math.hypot(p.x-w.x,(p.y-w.y)/.75)<w.radius)hurt(22);
        burst(w.x,w.y-5,'#ffb772',32);g.shake=3;g.warnings=g.warnings.filter(v=>v!==w);if(mode)return;}
    }
    collect();
    for(const a of g.particles){a.life-=dt;a.x+=a.dx*dt;a.y+=a.dy*dt;if(!a.text)a.dy+=dt*65;}
    g.particles=g.particles.filter(a=>a.life>0);g.shake=Math.max(0,g.shake-dt*12);
    if(g.active&&gameTime>=nextSave){save();nextSave=gameTime+3;}
  }
  function closePanel(){
    if(!mode)return;
    mode='';dialog.close();keys.clear();frameTime=now();canvas.focus({preventScroll:true});hud();
  }
  function revive(){
    const g=game,p=g.player;
    Object.assign(p,{x:480,y:g.room==='woods'?426:535,hp:maxHp(),mp:maxMp(),invul:1,dashTime:0});
    if(g.room==='sanctum'&&!g.bossDown)g.enemies=[makeEnemy(4,'boss',486,335)];
    else for(const e of g.enemies){e.x=e.homeX;e.y=e.homeY;e.awake=false;e.hp=e.maxHp;}
    g.bullets=[];g.warnings=[];g.particles=[];g.shake=0;g.potions=Math.max(1,g.potions);g.active=false;cancelPath();
    log('다시 일어섰습니다. 생명력과 마력을 회복했습니다.');closePanel();save();
  }
  function openPanel(type){
    keys.clear();cancelPath();game.player.walking=false;mode=type;
    const titles={guide:'게임 가이드',log:'모험 기록',pause:'일시정지',restart:'새 모험을 시작할까요?',defeat:'쓰러진 모험가',victory:'잿불의 서약'};
    $('dialogTitle').textContent=titles[type];dialog.setAttribute('aria-labelledby','dialogTitle');
    const body=$('dialogBody'),actions=$('dialogActions');body.replaceChildren();actions.replaceChildren();
    function paragraph(text){const p=document.createElement('p');p.textContent=text;body.append(p);}
    function button(text,callback,primary=false){
      const b=document.createElement('button');b.textContent=text;if(primary)b.className='primary';b.onclick=callback;actions.append(b);return b;
    }
    if(type==='guide'){
      const lines=document.createElement('div');lines.className='guide-lines';
      for(const [key,label] of [['WASD / ↑↓←→','이동 · 바닥을 눌러도 이동합니다.'],['Z','검 휘두르기'],['X','화염구 발사 · 마력 6 소모'],['Space','바라보는 방향으로 회피'],['C','회복약 사용 · 생명력 50 회복'],['E','봉인이나 제단 조사'],['Esc','일시정지 / 계속하기']]){
        const keyWrap=document.createElement('div'),kbd=document.createElement('kbd'),txt=document.createElement('span');
        kbd.textContent=key;keyWrap.append(kbd);txt.textContent=label;lines.append(keyWrap,txt);
      }
      body.append(lines);paragraph('마물의 옆구리를 비스듬히 파고들면 몸통박치기로 더 큰 피해를 줍니다. 떨어진 정령석 가까이 가면 주울 수 있습니다.');
      button('모험으로',closePanel,true);
    }else if(type==='log'){
      const ul=document.createElement('ul');for(const s of [...game.log].reverse()){const li=document.createElement('li');li.textContent=s;ul.append(li);}body.append(ul);
      button('닫기',closePanel,true);
    }else if(type==='pause'){
      save();paragraph(storageAvailable?'모험 진행 상황을 이 브라우저에 저장했습니다.':'이번 모험은 현재 탭에서 진행됩니다.');
      button('처음부터',()=>openPanel('restart'));button('계속하기',closePanel,true);
    }else if(type==='restart'){
      paragraph('저장된 모험을 지우고 이슬빛 숲에서 다시 시작합니다.');
      button('취소',()=>openPanel('pause'));button('새 모험',()=>{game=newGame();cancelPath();$('toast').classList.remove('show');closePanel();save();},true);
    }else if(type==='defeat'){
      paragraph('모은 정령석과 경험치를 간직한 채 이 지역의 입구에서 다시 일어날 수 있습니다.');button('다시 도전',revive,true);
    }else if(type==='victory'){
      paragraph('리온이 제단의 잿불을 들어 올리자 숲의 돌문마다 따뜻한 빛이 번졌습니다. 이슬빛 숲이 다시 숨을 쉽니다.');
      const p=document.createElement('p');p.style.marginTop='12px';p.textContent='최종 레벨 '+game.level+'  ·  정령석 '+game.stones+' / 3  ·  파수꾼 격파';body.append(p);
      button('숲으로 돌아가기',()=>{switchRoom('woods');closePanel();},true);
    }
    $('closeDialog').hidden=type==='defeat'||type==='victory';
    if(!dialog.open)dialog.showModal();
    actions.querySelector('.primary')?.focus({preventScroll:true});hud();
  }
  function frame(timestamp){
    const stamp=timestamp/1000,dt=Math.max(0,Math.min(.04,stamp-frameTime));frameTime=stamp;
    if(!mode&&!document.hidden){gameTime+=dt;update(dt);music(dt);}
    Art.draw(ctx,game,gameTime);
    if(stamp>=hudTime){hud();hudTime=stamp+.1;}
    if(toastEnd&&stamp>toastEnd){$('toast').classList.remove('show');toastEnd=0;}
    requestAnimationFrame(frame);
  }
  const actionKeys={KeyZ:'slash',KeyX:'fire',KeyC:'potion',Space:'dash',KeyE:'interact'};
  const moveKeys=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'];
  window.addEventListener('keydown',event=>{
    if(event.metaKey||event.ctrlKey||event.altKey)return;
    if(event.code==='Escape'){
      event.preventDefault();if(event.repeat)return;
      if(!mode)openPanel('pause');else if(!['defeat','victory'].includes(mode))closePanel();return;
    }
    if(mode)return;
    if(event.code==='Space'&&event.target instanceof HTMLButtonElement)return;
    if(!moveKeys.includes(event.code)&&!Object.hasOwn(actionKeys,event.code))return;
    event.preventDefault();if(event.repeat)return;keys.add(event.code);awaken();if(actionKeys[event.code])use(actionKeys[event.code]);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>{keys.clear();if(game.active&&!mode){openPanel('pause');}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();save();if(game.active&&!mode)openPanel('pause');}frameTime=now();});
  window.addEventListener('pagehide',save);
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;canvas.focus({preventScroll:true});const rect=canvas.getBoundingClientRect();
    pointTo((e.clientX-rect.left)*960/rect.width,(e.clientY-rect.top)*640/rect.height);
  });
  $('audioButton').onclick=()=>{
    audioOn=!audioOn;
    if(audioOn){unlockSound();sound('loot');}else if(audioContext)audioContext.suspend().catch(()=>{});
    try{localStorage.setItem(AUDIO,audioOn?'on':'off');}catch{}audioLabel();canvas.focus({preventScroll:true});
  };
  $('guideButton').onclick=()=>openPanel('guide');$('logButton').onclick=()=>openPanel('log');$('pauseButton').onclick=()=>openPanel('pause');
  $('closeDialog').onclick=closePanel;
  dialog.addEventListener('cancel',e=>{e.preventDefault();if(!['defeat','victory'].includes(mode))closePanel();});
  dialog.addEventListener('click',e=>{if(e.target===dialog&&!['defeat','victory'].includes(mode)){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel();}});
  $('fullButton').onclick=async()=>{
    const shell=$('shell');
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else if(shell.requestFullscreen)await shell.requestFullscreen();
      else shell.classList.toggle('fullscreen-mode');
    }catch{shell.classList.toggle('fullscreen-mode');}
    canvas.focus({preventScroll:true});
  };
  for(const b of document.querySelectorAll('[data-action]'))b.addEventListener('click',()=>{use(b.dataset.action);canvas.focus({preventScroll:true});});
  $('interactPrompt').onclick=()=>{use('interact');canvas.focus({preventScroll:true});};
  restore();audioLabel();hud();
  if(game.player.hp<=0)openPanel('defeat');
  requestAnimationFrame(frame);
})();
