'use strict';

const Art = (() => {
  const image = src => { const img = new Image(); img.src = 'assets/' + src; return img; };
  const maps = { woods: image('woods.webp'), sanctum: image('sanctum.webp') };
  const actors = image('actors.webp');
  const TAU = Math.PI * 2;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function ellipse(ctx, x, y, rx, ry, color) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fillStyle = color; ctx.fill();
  }
  function diamond(ctx, x, y, w, h, color) {
    ctx.beginPath(); ctx.moveTo(x, y-h); ctx.lineTo(x+w,y); ctx.lineTo(x,y+h);
    ctx.lineTo(x-w,y); ctx.closePath(); ctx.fillStyle=color; ctx.fill();
  }
  function glow(ctx,x,y,r,color) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color); g.addColorStop(1,'transparent');
    ctx.fillStyle=g; ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function sprite(ctx,index,x,y,size,{flip=false,squash=1,flash=false}={}) {
    if(!actors.complete || !actors.naturalWidth) return;
    ctx.save(); ctx.translate(Math.round(x),Math.round(y)); ctx.scale(flip?-1:1,squash);
    if(flash) ctx.filter='brightness(1.85) saturate(.6)';
    ctx.drawImage(actors,(index%3)*160,Math.floor(index/3)*160,160,160,-size/2,-size,size,size);
    ctx.restore();
  }
  function scenery(ctx,g,t) {
    const bg=maps[g.room];
    if(bg.complete && bg.naturalWidth) ctx.drawImage(bg,0,0,960,640);
    else {ctx.fillStyle='#263328';ctx.fillRect(0,0,960,640);}
    ctx.fillStyle='rgba(9,19,15,.07)';ctx.fillRect(0,0,960,640);
    if(g.room==='woods'){
      const light=g.stones===3, pulse=.5+.5*Math.sin(t*1.8);
      ctx.save();ctx.translate(488,102);
      glow(ctx,0,0,light?47:26,light?'#67e9cd88':'#8cd6ad40');
      ctx.strokeStyle=light?'#a5fadd':'#a2be96aa';ctx.lineWidth=1.3;
      ctx.beginPath();ctx.ellipse(0,0,light?23:13,light?34:18,0,0,TAU);ctx.stroke();
      diamond(ctx,0,0,6,13,light?'#84dcc6':'#a3c5a3');
      diamond(ctx,0,-1,2,8,'#edffce');
      for(let i=0;i<4;i++){const a=i*Math.PI/2;diamond(ctx,Math.sin(a)*(light?23:13),Math.cos(a)*(light?34:18),1.6,2.6,'#e9edbd');}
      ctx.globalAlpha=.5+pulse*.35;ctx.fillStyle='#d8fcd2';ctx.fillRect(-2,25,2,2);ctx.restore();
    } else if(g.bossDown) glow(ctx,480,140,52,'#ffcf6488');
  }
  function motes(ctx,room,t){
    const time=reduced?0:t;
    for(let i=0;i<30;i++){
      const x=(i*137.93+Math.sin(time*.23+i)*15)%950;
      const y=(i*71.31+620-(time*(3+i%4))%620+Math.sin(time*.4+i*4)*3)%620;
      const alpha=.24+.48*(.5+.5*Math.sin(i*4+time*1.7));
      ctx.fillStyle=room==='woods'?'rgba(255,248,171,'+alpha+')':'rgba(255,184,81,'+alpha+')';
      ctx.fillRect(Math.round(x),Math.round(y),i%6===0?3:1.7,i%6===0?3:1.7);
    }
  }
  function shadow(ctx,x,y,w){ellipse(ctx,x,y+1,w,w*.33,'rgba(8,17,17,.42)');}
  function hero(ctx,g,t) {
    const p=g.player, walking=p.walking&&!reduced;
    const step=walking?Math.sin(p.stride):0, bob=walking?Math.abs(step)*3:Math.sin(t*2)*.6;
    shadow(ctx,p.x,p.y,21);
    const face=p.fy<-.52?2:Math.abs(p.fx)>.85?1:0;
    if(p.dashTime>0){ctx.globalAlpha=.25;sprite(ctx,face,p.x-p.fx*16,p.y-p.fy*16,78,{flip:p.fx<-.1});ctx.globalAlpha=1;}
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(step*.026);
    if(p.invul>.2 && Math.floor(t*15)%2)ctx.globalAlpha=.58;
    sprite(ctx,face,0,-bob,78,{flip:p.fx<-.1,flash:p.flash>0});ctx.restore();
    if(!g.active || t-g.lastInput>4.5){
      const yy=p.y-91+Math.sin(t*3)*2;
      ctx.save();ctx.shadowBlur=4;ctx.shadowColor='#55432a';
      ctx.beginPath();ctx.moveTo(p.x-5,yy-3);ctx.lineTo(p.x+5,yy-3);ctx.lineTo(p.x,yy+3);ctx.closePath();ctx.fillStyle='#f5db84';ctx.fill();ctx.restore();
    }
    if(p.slashTime>0){
      const angle=Math.atan2(p.fy,p.fx),f=1-p.slashTime/.23;
      ctx.save();ctx.translate(p.x,p.y-25);ctx.rotate(angle);ctx.scale(1,.79);
      ctx.strokeStyle='rgba(255,237,165,'+(1-f)+')';ctx.lineWidth=5;
      ctx.beginPath();ctx.arc(0,0,42+f*12,-1.4+f*1.7,.15+f*1.4);ctx.stroke();
      ctx.lineWidth=2;ctx.strokeStyle='#fff7d4';ctx.beginPath();ctx.arc(0,0,50+f*11,-1.15+f*1.65,.2+f*1.35);ctx.stroke();ctx.restore();
    }
  }
  function enemy(ctx,e,t) {
    const bat=e.kind==='bat', boss=e.kind==='boss';
    const size=boss?154:bat?78:52;
    const phase=t*(bat?7:3.6)+e.id*2.7;
    const bob=reduced?0:bat?14+Math.sin(phase)*3:boss?Math.sin(phase)*1.2:Math.max(0,Math.sin(phase))*3.2;
    shadow(ctx,e.x,e.y,boss?54:bat?17:20);
    sprite(ctx,boss?5:bat?4:3,e.x,e.y-bob,size,{squash:bat?1+Math.sin(phase)*.10:1+Math.sin(phase)*.014,flash:e.flash>0,flip:!boss&&e.fx<-.5});
    if(!boss && (e.hp<e.maxHp || e.awake)){
      const y=e.y-(bat?61:56);ctx.fillStyle='#18201bd9';ctx.fillRect(e.x-17,y,34,4);
      ctx.fillStyle='#ed9e83';ctx.fillRect(e.x-16,y+1,32*e.hp/e.maxHp,2);
    }
  }
  function crystal(ctx,d,t){
    const y=d.y-13+Math.sin(t*3+d.id)*3;
    shadow(ctx,d.x,d.y,8);glow(ctx,d.x,y,17,'#7dffe18a');
    diamond(ctx,d.x,y,7,12,'#186b68');diamond(ctx,d.x,y-1,5.5,10,'#76eac7');
    ctx.fillStyle='#c6ffe1';ctx.fillRect(d.x-1,y-7,2,11);
  }
  function shot(ctx,b){
    for(let i=4;i>=0;i--){
      const x=b.x-b.vx*.009*i,y=b.y-19-b.vy*.009*i;
      const r=7-i*.9;ellipse(ctx,x,y,r,r*.83,b.hostile?'rgba(242,113,39,'+(1-i*.17)+')':'rgba(242,116,32,'+(1-i*.17)+')');
    }
    glow(ctx,b.x,b.y-19,18,'#ffac304d');diamond(ctx,b.x,b.y-19,5,6,'#fff1a2');
  }
  function warning(ctx,w){
    const progress=Math.max(0,1-w.time/w.duration);
    ctx.save();ctx.translate(w.x,w.y);ctx.scale(1,.75);
    ctx.fillStyle='rgba(224,93,51,'+(.13+progress*.16)+')';ctx.strokeStyle='#f3a67a';ctx.lineWidth=2.3;
    ctx.beginPath();ctx.arc(0,0,w.radius,0,TAU);ctx.fill();ctx.stroke();
    ctx.lineWidth=3;ctx.strokeStyle='#ffcb8f';ctx.beginPath();ctx.arc(0,0,w.radius*progress,0,TAU);ctx.stroke();ctx.restore();
  }
  function draw(ctx,g,t){
    ctx.save();
    if(g.shake>0&&!reduced)ctx.translate(Math.sin(t*91)*g.shake,Math.cos(t*72)*g.shake);
    scenery(ctx,g,t);
    g.warnings.forEach(w=>warning(ctx,w));
    if(g.target){
      ctx.save();ctx.strokeStyle='#f3e5a5c0';ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(g.target.x,g.target.y,8,4,0,0,TAU);ctx.stroke();ctx.restore();
    }
    const objects=[...g.enemies.map(e=>({y:e.y,draw:()=>enemy(ctx,e,t)})),...g.drops.map(d=>({y:d.y,draw:()=>crystal(ctx,d,t)})),{y:g.player.y,draw:()=>hero(ctx,g,t)}];
    objects.sort((a,b)=>a.y-b.y);objects.forEach(o=>o.draw());
    g.bullets.forEach(b=>shot(ctx,b));
    for(const p of g.particles){
      ctx.globalAlpha=Math.min(1,p.life*3);
      if(p.text){ctx.font='bold 17px Georgia,serif';ctx.lineWidth=3;ctx.textAlign='center';ctx.strokeStyle='#27231e';ctx.strokeText(p.text,p.x,p.y);ctx.fillStyle=p.color;ctx.fillText(p.text,p.x,p.y);}
      else{ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,p.size,p.size);}
    }
    ctx.globalAlpha=1;motes(ctx,g.room,t);ctx.restore();
  }
  return {draw};
})();
