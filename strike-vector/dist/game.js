'use strict';
(() => {
  const byId=id=>document.getElementById(id);
  const field=byId('field'), ctx=field.getContext('2d',{alpha:false}), glass=byId('glass');
  const stages=[
    {name:'네온 항만',boss:'아이언 레이',time:36},
    {name:'적열 공장',boss:'엠버 크라운',time:40},
    {name:'궤도 요새',boss:'오메가 코어',time:44}
  ];
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)), rand=(a,b)=>a+Math.random()*(b-a);
  const pad=(v,n=6)=>String(v).padStart(n,'0');
  let mode='title',stage=1,score=0,best=0,lives=3,bombs=3,power=1;
  try{best=Math.max(0,Number(localStorage.getItem('strike-vector-best'))||0)}catch{}
  let w=800,h=340,elapsed=0,clock=0,scroll=0,wave=0,waveIn=0,kills=0,fireIn=0,shake=0,pulse=0;
  let intro=0,warning=0,clearIn=0,bossSpawned=false,boss=null,player={x:0,y:0,grace:0},pointer=null;
  let enemies=[],shots=[],bullets=[],drops=[],sparks=[],rings=[],popups=[];
  const keys=new Set(), terrain=new Image();terrain.src='assets/harbor-map.webp';
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const touch=matchMedia('(pointer:coarse)');
  const storageBest=()=>{try{localStorage.setItem('strike-vector-best',String(best))}catch{}};
  function hud(){
    byId('score').textContent=pad(score);byId('best').textContent=pad(Math.max(score,best));byId('stage').textContent=pad(stage,2);byId('stageName').textContent=stages[stage-1].name;
    byId('lives').textContent='×'+pad(lives,2);byId('bombs').textContent='×'+pad(bombs,2);
    byId('touchBomb').querySelector('b').textContent=bombs;byId('touchBomb').disabled=bombs===0;
    byId('powerBars').setAttribute('aria-label','무기 레벨 '+power);
    [...byId('powerBars').children].forEach((e,i)=>e.classList.toggle('on',i<power));
  }
  function addScore(points){score+=points;hud()}
  function saveRecord(){if(score>best){best=score;storageBest()}hud()}
  function ui(next){
    mode=next;document.body.classList.toggle('playing',mode==='play');
    const title=mode==='title', active=mode==='play', dialog=!title&&!active;
    ['titlePanel','cover','edition'].forEach(id=>byId(id).hidden=!title);
    byId('dialog').hidden=!dialog;byId('pause').hidden=!active;byId('touchBomb').hidden=!(active&&touch.matches);
    byId('status').textContent=({title:'출격 대기',play:'작전 진행 중',pause:'일시정지',over:'작전 종료',win:'작전 완료'})[mode];
    if(dialog){
      const copy=({pause:['PAUSED','일시정지','현재 위치에서 비행을 재개합니다.','계속하기'],over:['GAME OVER','작전 종료','최종 점수  '+pad(score),'다시 출격'],win:['MISSION COMPLETE','전 구역 돌파!','최종 점수  '+pad(score),'다시 출격']})[mode];
      ['dialogTag','dialogHeading','dialogText'].forEach((id,i)=>byId(id).textContent=copy[i]);
      byId('primary').querySelector('span').textContent=copy[3];byId('primary').focus({preventScroll:true});
    }else if(title)byId('start').focus({preventScroll:true});else if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  }
  function resize(){
    const r=glass.getBoundingClientRect();if(!r.width||!r.height)return;
    const nextH=r.height>r.width?400:320,nextW=Math.max(160,Math.round(nextH*r.width/r.height));
    if(nextW===w&&nextH===h)return;
    const sx=nextW/w,sy=nextH/h;
    for(const o of [player,...enemies,...shots,...bullets,...drops,...sparks,...rings,...popups]){
      o.x*=sx;o.y*=sy;if(o.origin!==undefined)o.origin*=sx;
    }
    w=nextW;h=nextH;field.width=w;field.height=h;ctx.imageSmoothingEnabled=false;
  }
  new ResizeObserver(resize).observe(glass);resize();
  function clearInput(){pointer=null;keys.clear()}
  function enterStage(){
    elapsed=0;wave=0;waveIn=.8;boss=null;bossSpawned=false;warning=0;clearIn=0;intro=2.0;
    enemies=[];shots=[];bullets=[];drops=[];sparks=[];rings=[];popups=[];
    player.x=w/2;player.y=h*.8;player.grace=2;fireIn=0;shake=0;pulse=0;
    hud();
  }
  function start(){
    clearInput();stage=1;score=0;lives=3;bombs=3;power=1;kills=0;clock=0;scroll=0;
    ui('play');resize();enterStage();Chip.wake();Chip.reset();Chip.fx('start');
  }
  function pause(){if(mode==='play'){clearInput();ui('pause')}}
  function resume(){if(mode==='pause'){clearInput();Chip.wake();ui('play')}}
  function home(){saveRecord();clearInput();stage=1;score=0;lives=3;bombs=3;power=1;ui('title');hud()}
  function primary(){if(mode==='pause')resume();else start()}
  function syncSound(){
    const btn=byId('sound');btn.setAttribute('aria-pressed',String(Chip.enabled));btn.querySelector('b').textContent=Chip.enabled?'ON':'OFF';
    btn.querySelector('use').setAttribute('href',Chip.enabled?'#volume':'#mute');
  }
  byId('sound').onclick=()=>{Chip.toggle();syncSound()};syncSound();
  function fullState(){const on=!!document.fullscreenElement||document.body.classList.contains('expanded');const b=byId('full');b.setAttribute('aria-pressed',String(on));b.querySelector('span').textContent=on?'화면 축소':'전체 화면'}
  byId('full').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else if(document.body.classList.contains('expanded'))document.body.classList.remove('expanded');
      else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
      else document.body.classList.add('expanded');
    }catch{document.body.classList.toggle('expanded')}fullState();resize();
  };
  document.addEventListener('fullscreenchange',()=>{fullState();resize()});
  byId('start').onclick=start;byId('primary').onclick=primary;byId('home').onclick=home;byId('pause').onclick=pause;
  const used=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','KeyZ','Space','KeyX','Escape','KeyP','Enter','NumpadEnter'];
  window.addEventListener('keydown',e=>{
    if(!used.includes(e.code)||e.metaKey||e.ctrlKey||e.altKey)return;
    if(['Enter','NumpadEnter','Space'].includes(e.code)&&document.activeElement?.matches('button')&&mode!=='play')return;
    if(['Enter','NumpadEnter','Space'].includes(e.code)&&document.activeElement?.closest('header'))return;
    e.preventDefault();keys.add(e.code);if(e.repeat)return;
    if(e.code==='Enter'||e.code==='NumpadEnter'){if(mode!=='play')primary()}
    else if(e.code==='Escape'||e.code==='KeyP'){if(mode==='play')pause();else if(mode==='pause')resume()}
    else if(e.code==='KeyX')bomb();
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  window.addEventListener('pagehide',saveRecord);
  field.addEventListener('pointerdown',e=>{
    if(mode!=='play'||pointer||e.button!==0)return;e.preventDefault();field.setPointerCapture(e.pointerId);
    pointer={id:e.pointerId,lastX:e.clientX,lastY:e.clientY,targetX:player.x,targetY:player.y};
  });
  field.addEventListener('pointermove',e=>{
    if(!pointer||pointer.id!==e.pointerId)return;
    const r=field.getBoundingClientRect(),speed=e.pointerType==='touch'?1.32:1;
    pointer.targetX=clamp(pointer.targetX+(e.clientX-pointer.lastX)*w/r.width*speed,12,w-12);
    pointer.targetY=clamp(pointer.targetY+(e.clientY-pointer.lastY)*h/r.height*speed,12,h-13);
    pointer.lastX=e.clientX;pointer.lastY=e.clientY;
  });
  const release=e=>{if(pointer?.id===e.pointerId)pointer=null};
  ['pointerup','pointercancel','lostpointercapture'].forEach(event=>field.addEventListener(event,release));
  byId('touchBomb').onpointerdown=e=>{e.preventDefault();bomb()};
  byId('touchBomb').onclick=e=>{if(e.detail===0)bomb()};
  function trail(x,y,n=14,colors=['#fff0ac','#ffac4a','#fb6949','#bd4269']){
    for(let i=0;i<n;i++){const a=rand(0,Math.PI*2),s=rand(14,100);sparks.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:rand(.14,.48),color:colors[i%colors.length],size:rand(1,4)})}
  }
  function ring(x,y,r=22,color='#ffc06c'){rings.push({x,y,r,life:.32,t:.32,color})}
  function label(x,y,s,color='#ffe0a2'){popups.push({x,y,s,color,t:1})}
  function spawnWave(){
    const lane=clamp(player.x+rand(-w*.22,w*.22),w*.19,w*.81);
    const kind=wave%5, count=kind===3?Math.min(stage+1,3):3+(wave%3),gap=Math.min(w*.095,33);
    for(let i=0;i<count;i++){
      const x=clamp(lane+(i-(count-1)/2)*gap,16,w-16),type=kind===3?'tank':kind===2||kind===4?'dart':'scout';
      const hp=type==='tank'?6+stage:type==='dart'?2+Math.floor(stage/2):1+Math.floor(stage/3);
      enemies.push({type,x,origin:x,y:-16-Math.abs(i-(count-1)/2)*12-i*(kind===2?8:0),t:0,hp,max:hp,phase:kind===4?i*.7:wave,fire:rand(1.05,2.5),radius:type==='tank'?11:8,flash:0});
    }
    wave++;waveIn=Math.max(1.45,2.35-stage*.12-wave*.009);
  }
  function spawnBoss(){
    bossSpawned=true;const hp=85+stage*36;
    boss={type:'boss',x:w/2,origin:w/2,y:-36,t:0,hp,max:hp,fire:1.5,pattern:0,radius:28,flash:0};
    enemies.push(boss);Chip.fx('warning');
  }
  function hostile(x,y,angle,speed,blue=false){bullets.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,blue})}
  function enemyFire(e){
    const aim=Math.atan2(player.y-e.y,player.x-e.x),speed=70+stage*11;
    if(e===boss){
      if(stage===1){
        const phase=Math.sin(e.t*1.4)*.24;
        for(let i=0;i<7;i++)hostile(e.x,e.y+13,.24+(Math.PI-.48)*i/6+phase,speed,e.pattern%2===0);
      }else if(stage===2){
        const sweep=Math.sin(e.pattern*.75)*.52;
        for(const side of [-1,1])for(let i=-2;i<=2;i++)
          hostile(e.x+side*25,e.y+10,Math.PI/2+side*sweep+i*.21,speed,side>0);
      }else{
        const spin=e.pattern*.22;
        for(let i=0;i<14;i++)hostile(e.x,e.y+8,spin+Math.PI*2*i/14,speed*.91,true);
      }
      if(e.pattern%2){for(const offset of [-17,17])hostile(e.x+offset,e.y+10,aim,speed+22)}
      e.pattern++;e.fire=Math.max(.55,1.15-stage*.08-(e.hp<e.max/2?.16:0));
    }else{
      hostile(e.x,e.y+5,aim,speed+(e.type==='dart'?18:0),e.type==='dart');
      if(e.type==='tank'&&stage>1){hostile(e.x,e.y+5,aim-.26,speed);hostile(e.x,e.y+5,aim+.26,speed)}
      e.fire=e.type==='tank'?2.1:3.2;
    }
  }
  function shoot(){
    const spread=power===4?[-.30,-.13,0,.13,.30]:power===3?[-.17,0,.17]:power===2?[-.06,.06]:[0];
    for(const a of spread)for(const offset of (power===1?[-4,4]:[0]))shots.push({x:player.x+offset,y:player.y-11,vx:Math.sin(a)*390,vy:-Math.cos(a)*390,damage:power===1?.72:1.15});
    fireIn=.113;Chip.fx('shot');
  }
  function destroy(e){
    trail(e.x,e.y,e===boss?80:e.type==='tank'?28:15);ring(e.x,e.y,e===boss?80:19);Chip.fx('pop');
    if(e===boss){
      addScore(stage*5000);shake=.65;pulse=.28;boss=null;clearIn=2.4;
      bullets=[];enemies.forEach(other=>{other.hp=0});Chip.fx('power');
    }else{
      addScore(e.type==='tank'?320:e.type==='dart'?180:100);kills++;
      if(kills===3||kills%7===0){const type=kills%21===0?'B':'P';drops.push({x:e.x,origin:e.x,y:e.y,t:0,type})}
    }
  }
  function bomb(){
    if(mode!=='play'||!bombs||clearIn>0)return;
    bombs--;bullets=[];pulse=.40;shake=.4;player.grace=Math.max(player.grace,1.1);ring(player.x,player.y,Math.max(w,h),'#c7f2ff');Chip.fx('bomb');
    for(const e of enemies){if(e.hp<=0)continue;e.hp-=e===boss?29:99;e.flash=.13;if(e.hp<=0)destroy(e)}
    enemies=enemies.filter(e=>e.hp>0);hud();
  }
  function damage(){
    if(player.grace>0||clearIn>0||mode!=='play')return;
    trail(player.x,player.y,46);ring(player.x,player.y,35);shake=.5;pulse=.21;Chip.fx('pop');lives--;bullets=[];
    power=Math.max(1,power-1);hud();
    if(lives===0){saveRecord();ui('over');clearInput();return}
    player.x=w/2;player.y=h*.8;player.grace=2.65;if(pointer){pointer.targetX=player.x;pointer.targetY=player.y}
  }
  function pickup(d){
    if(d.type==='B'){bombs=Math.min(6,bombs+1);label(d.x,d.y,'BOMB +1')}
    else{const maxed=power===4;power=Math.min(4,power+1);label(d.x,d.y,maxed?'+500':'POWER UP','#9cfff0');if(maxed)addScore(500)}
    Chip.fx('power');ring(d.x,d.y,18,'#86f2ea');hud();
  }
  function update(dt){
    clock+=dt;scroll+=dt*(stage===1?100:stage===2?133:157);elapsed+=dt;intro=Math.max(0,intro-dt);warning=Math.max(0,warning-dt);
    shake=Math.max(0,shake-dt);pulse=Math.max(0,pulse-dt);player.grace=Math.max(0,player.grace-dt);fireIn-=dt;Chip.tick(dt,stage,!!boss);
    let dx=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
    let dy=Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW'));
    if(pointer){player.x+=(pointer.targetX-player.x)*Math.min(1,dt*24);player.y+=(pointer.targetY-player.y)*Math.min(1,dt*24)}
    const speed=(dy&&dx?Math.SQRT1_2:1)*dt*236;
    player.x=clamp(player.x+dx*speed,12,w-12);player.y=clamp(player.y+dy*speed,13,h-14);
    if((keys.has('KeyZ')||keys.has('Space')||pointer)&&fireIn<=0)shoot();
    if(clearIn>0){
      clearIn-=dt;if(clearIn<=0){if(stage===3){saveRecord();ui('win');return}stage++;bombs=Math.min(6,bombs+1);enterStage();Chip.fx('start');return}
    }else if(!bossSpawned){
      waveIn-=dt;const length=stages[stage-1].time;
      if(elapsed>=length){spawnBoss()}else if(elapsed>=length-2.4){if(!warning&&elapsed<length-2.2){warning=2.4;Chip.fx('warning')}}else if(waveIn<=0)spawnWave();
    }
    for(const e of enemies){
      e.t+=dt;e.flash=Math.max(0,e.flash-dt);
      if(e===boss){e.y=Math.min(58,e.y+dt*44);e.x=w/2+Math.sin(e.t*.82)*Math.min(w*.32,164)*Math.min(1,e.t/2)}
      else{e.y+=dt*((e.type==='tank'?27:e.type==='dart'?70:53)+stage*5);e.x=clamp(e.origin+Math.sin(e.t*(e.type==='dart'?2.5:1.65)+e.phase)*(e.type==='dart'?44:21),9,w-9)}
      e.fire-=dt;if(e.fire<=0&&e.y>6&&e.y<h-20&&!clearIn)enemyFire(e);
    }
    for(const s of shots){
      s.x+=s.vx*dt;s.y+=s.vy*dt;
      for(const e of enemies){if(e.hp>0&&Math.abs(e.x-s.x)<e.radius+2&&Math.abs(e.y-s.y)<(e===boss?18:e.radius)+4){s.used=true;e.hp-=s.damage;e.flash=.075;
        if(e.hp<=0)destroy(e);else{trail(s.x,s.y,3,['#ffefb2','#e2f8ff']);if(e.type==='tank')Chip.fx('hit')}break}}
    }
    enemies=enemies.filter(e=>e.hp>0&&e.y<h+32);shots=shots.filter(s=>!s.used&&s.y>-16&&s.x>-6&&s.x<w+6);
    for(const b of bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;if(Math.hypot(b.x-player.x,b.y-player.y)<6.3){damage();if(mode!=='play')return}}
    bullets=bullets.filter(b=>b.x>-14&&b.x<w+14&&b.y>-20&&b.y<h+14);
    for(const e of enemies)if(Math.abs(e.x-player.x)<e.radius+3&&Math.abs(e.y-player.y)<(e===boss?16:e.radius)+3){damage();if(mode!=='play')return}
    for(const d of drops){d.t+=dt;d.y+=dt*47;d.x=clamp(d.origin+Math.sin(d.t*2.7)*10,9,w-9);if(Math.hypot(d.x-player.x,d.y-player.y)<20){pickup(d);d.used=true}}
    drops=drops.filter(d=>!d.used&&d.y<h+12);
    sparks.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=48*dt;p.t-=dt});sparks=sparks.filter(p=>p.t>0);
    rings.forEach(r=>r.t-=dt);rings=rings.filter(r=>r.t>0);
    popups.forEach(p=>{p.y-=17*dt;p.t-=dt});popups=popups.filter(p=>p.t>0);
  }
  function industryTile(){
    const cv=document.createElement('canvas');cv.width=cv.height=320;
    const c=cv.getContext('2d');let seed=913;
    const randN=n=>{seed=(seed*1664525+1013904223)>>>0;return Math.floor(seed/4294967296*n)};
    const rect=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b)};
    rect('#211a27',0,0,320,320);
    for(let y=0;y<320;y+=40)for(let x=0;x<320;x+=40){
      rect('#16151d',x,y,39,39);rect(['#40303b','#322a37','#362d3b'][randN(3)],x+2,y+2,35,35);
      rect('#58404a',x+2,y+2,35,1);rect('#51404d',x+2,y+2,1,35);
      const kind=randN(4);
      if(kind===0){rect('#211d27',x+6,y+6,25,25);for(let k=0;k<6;k++)rect('#51404d',x+8,y+8+k*4,21,2)}
      if(kind===1){rect('#211b29',x+7,y+7,23,23);for(let k=0;k<4;k++){rect('#7e3f43',x+9,y+10+k*5,18,3);rect('#c06248',x+9,y+10+k*5,15,1)}}
      for(let k=0;k<4;k++)rect('#77616c',x+4+k%2*28,y+4+(k>>1)*28,1,1);
    }
    for(const x of [37,263]){
      rect('#18151e',x,0,18,320);rect('#70545a',x+3,0,11,320);rect('#a2776e',x+4,0,2,320);rect('#3d2d3a',x+12,0,2,320);
      for(let y=0;y<320;y+=32){rect('#281c27',x+1,y,16,5);rect('#825a59',x+1,y,16,2)}
    }
    return cv;
  }
  const factory=industryTile();
  function tiles(image,size){
    const off=Math.floor(scroll)%size,x0=Math.floor((w-size)/2);
    for(let y=off-size;y<h;y+=size)for(let x=x0-Math.ceil(w/size)*size;x<w;x+=size)ctx.drawImage(image,x,y,size,size);
  }
  function background(){
    if(stage===1){ctx.fillStyle='#17122a';ctx.fillRect(0,0,w,h);if(terrain.complete&&terrain.naturalWidth)tiles(terrain,Math.max(320,Math.min(w,480)))}
    if(stage===2)tiles(factory,320);
    if(stage===3){
      ctx.fillStyle='#121327';ctx.fillRect(0,0,w,h);
      const palette=['#444664','#737095','#a29cb2'];
      for(let i=0;i<140;i++){const x=Math.floor((i*127.37+Math.sin(i*71)*70+w*2)%w),y=(i*47.6+scroll*(.13+i%3*.15))%(h+4);ctx.fillStyle=palette[i%3];ctx.fillRect(x,Math.floor(y),i%17===0?2:1,i%7===0?3:1)}
      const s=116,offset=Math.floor(scroll*.74)%s;
      for(let i=0;i<2;i++)for(let y=offset-s;y<h;y+=s){const x=i?w-27:-7;ctx.drawImage(factory,25,0,58,118,x,y,35,s);ctx.fillStyle='#8a6f9b';ctx.fillRect(x+(i?0:32),y,2,90);ctx.fillStyle='#5acdc5';ctx.fillRect(x+(i?0:32),y+20,2,7)}
    }
    ctx.fillStyle='#100d2540';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#ccc1fe58';
    for(let i=0;i<22;i++){const x=(i*137+29)%w,y=Math.floor((i*59+scroll*(1.3+i%3*.27))%(h+20))-12;ctx.fillRect(x,y,1,4+i%7)}
  }
  function rect(color,x,y,a,b){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),a,b)}
  function centerText(str,x,y,size,color){
    ctx.save();ctx.textAlign='center';ctx.fillStyle='#15101e';ctx.font='700 '+size+'px Console, monospace';ctx.fillText(str,Math.round(x)+1,Math.round(y)+1);ctx.fillStyle=color;ctx.fillText(str,Math.round(x),Math.round(y));ctx.restore();
  }
  function render(){
    ctx.save();if(shake>.01&&!reducedMotion.matches){const n=Math.ceil(shake*4);ctx.translate(Math.round(rand(-n,n)),Math.round(rand(-n,n)))}
    background();
    for(const d of drops){
      const col=d.type==='P'?'#85f5dd':'#ffbe6b';rect('#242134',d.x-7,d.y-7,15,15);ctx.strokeStyle=col;ctx.strokeRect(Math.round(d.x)-7.5,Math.round(d.y)-7.5,15,15);
      centerText(d.type,d.x,d.y+4,12,col);
    }
    for(const e of enemies){
      const scale=e===boss?2.15:e.type==='tank'?1.65:1.35;
      ctx.save();if(e.flash>0)ctx.filter='brightness(2.7)';else if(e===boss&&stage>1)ctx.filter=stage===2?'sepia(.6) saturate(1.8)':'hue-rotate(230deg)';
      Art.draw(ctx,e.type,e.x,e.y,scale);ctx.restore();
    }
    for(const s of shots){rect('#2d92b3',s.x-2,s.y-5,4,11);rect('#8bffff',s.x-1,s.y-6,2,12);rect('#ffffff',s.x-1,s.y-6,2,5)}
    if(player.grace<=0||Math.floor(clock*13)%2===0||intro>0){
      const length=5+Math.floor(clock*32)%5;
      for(const n of [-5,5]){rect('#f66a3f',player.x+n-1,player.y+8,3,length);rect('#ffce72',player.x+n,player.y+8,1,length-2)}
      Art.draw(ctx,'player',player.x,player.y,1.25);rect('#dfffff',player.x-1,player.y-1,2,2);
      if(power===4){for(const n of [-1,1]){const x=player.x+n*18;rect('#76364a',x-2,player.y+2,5,7);rect('#ffac70',x-1,player.y,3,5);rect('#98e8ee',x,player.y,1,2)}}
    }
    for(const b of bullets){
      const x=Math.round(b.x),y=Math.round(b.y);
      rect('#21152d',x-3,y-2,7,5);rect('#21152d',x-2,y-3,5,7);
      rect(b.blue?'#cf62db':'#ff694b',x-2,y-2,5,5);
      rect(b.blue?'#fff1ff':'#fff0ac',x-1,y-1,3,3);
    }
    for(const p of sparks)rect(p.color,p.x,p.y,Math.ceil(p.size),Math.ceil(p.size));
    for(const r of rings){ctx.strokeStyle=r.color;ctx.lineWidth=r.r>150?4:1.5;ctx.globalAlpha=Math.min(1,r.t*5);ctx.beginPath();ctx.arc(r.x,r.y,Math.max(1,r.r*(1-r.t/r.life)),0,Math.PI*2);ctx.stroke()}ctx.globalAlpha=1;
    popups.forEach(p=>centerText(p.s,p.x,p.y,9,p.color));ctx.restore();
    if(pulse>0&&!reducedMotion.matches){ctx.fillStyle='rgba(255,203,161,'+Math.min(.24,pulse*.7)+')';ctx.fillRect(0,0,w,h)}
    if(boss){const bw=Math.min(230,w*.56),x=(w-bw)/2;rect('#211926de',x-6,5,bw+12,19);centerText(stages[stage-1].boss,w/2,15,9,'#ffc39c');rect('#514354',x,18,bw,3);rect('#ff805c',x,18,Math.ceil(bw*boss.hp/boss.max),3)}
    if(intro>0||warning>0||clearIn>0){
      let headline='STAGE '+pad(stage,2),subtitle=stages[stage-1].name,color='#ffab7e';
      if(clearIn>0){headline='STAGE CLEAR';subtitle='작전 성공';color='#9ff7cf'}
      else if(warning>0){headline='WARNING';subtitle='대형 기체 접근';color='#ff795d'}
      const center=h*.38;ctx.fillStyle='#161220d9';ctx.fillRect(w/2-90,center-24,180,48);
      rect(color,w/2-90,center-24,22,2);rect(color,w/2+68,center+22,22,2);
      centerText(headline,w/2,center-1,19,color);centerText(subtitle,w/2,center+15,11,'#fff0dd');
    }
  }
  let previous=0,acc=0;
  function frame(now){
    const dt=previous?Math.min(.07,(now-previous)/1000):0;previous=now;
    if(mode==='play'){
      acc+=dt;while(acc>=1/120&&mode==='play'){update(1/120);acc-=1/120}
      render();
    }else acc=0;
    requestAnimationFrame(frame);
  }
  hud();requestAnimationFrame(frame);
})();
