'use strict';
const Chip = (() => {
  let ac, master, beat=0, nextBeat=0, enabled=true;
  try{enabled=localStorage.getItem('strike-vector-sound')!=='off'}catch{}
  function wake(){
    if(!enabled)return;
    try{if(!ac){const Audio=window.AudioContext||window.webkitAudioContext;ac=new Audio();master=ac.createGain();master.gain.value=.23;master.connect(ac.destination)}if(ac.state==='suspended')ac.resume().catch(()=>{})}catch{}
  }
  function tone(hz,duration,type='square',vol=.15,end=0,delay=0){
    if(!ac||!enabled||ac.state!=='running')return;
    const at=ac.currentTime+delay,osc=ac.createOscillator(),g=ac.createGain();
    osc.type=type;osc.frequency.setValueAtTime(hz,at);
    if(end)osc.frequency.exponentialRampToValueAtTime(Math.max(22,end),at+duration);
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+.007);
    g.gain.exponentialRampToValueAtTime(.0001,at+duration+.012);osc.connect(g);g.connect(master);osc.start(at);osc.stop(at+duration+.02);
    osc.onended=()=>{osc.disconnect();g.disconnect()};
  }
  const effects={
    shot:()=>tone(760,.07,'square',.055,220),hit:()=>tone(150,.09,'sawtooth',.16,35),
    pop:()=>{tone(115,.23,'sawtooth',.29,26);tone(210,.1,'square',.12,39)},
    bomb:()=>{tone(185,.65,'sawtooth',.34,22);tone(830,.5,'triangle',.27,38)},
    power:()=>[440,660,880,1320].forEach((f,i)=>tone(f,.10,'square',.13,0,i*.055)),
    start:()=>[330,495,660,990].forEach((f,i)=>tone(f,.12,'triangle',.43,0,i*.09)),
    warning:()=>{tone(260,.3,'square',.14);tone(208,.32,'square',.13,0,.34)}
  };
  function tick(dt,stage,boss){nextBeat-=dt;if(nextBeat>0)return;nextBeat=.137-(stage-1)*.005;const k=beat++%32,root=(boss?98:110)*[1,1.189,1.335][stage-1];
    const bass=[1,1,1.5,1,1.189,1.189,1.498,1.335][Math.floor(k/4)];
    if(k%2===0)tone(root*bass,.12,'triangle',.53);
    if(k%8===0||k%8===5)tone(96,.12,'sine',.73,32);
    if(k%4===2)tone(185,.055,'sawtooth',.13,45);
    if(k%2===1)tone(2300,.028,'square',.034,1250);
    if([0,3,6,10,12,15].includes(k%16))tone(root*4*[1,1.5,1.189,1.78,1.335,1.5,2,1.78][(k>>1)%8],.13,'square',.085);
  }
  return {get enabled(){return enabled},wake,tick,fx:name=>effects[name]?.(),toggle(){enabled=!enabled;if(enabled){wake();if(master)master.gain.value=.23}else if(master)master.gain.value=0;try{localStorage.setItem('strike-vector-sound',enabled?'on':'off')}catch{}},reset(){beat=0;nextBeat=.3}};
})();
