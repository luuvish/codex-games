'use strict';
const Art = (() => {
  const glyph = {
    S:['0111111','1111111','1100000','1100000','0111110','0000011','0000011','1111111','1111110'],
    T:['1111111','1111111','0011100','0011100','0011100','0011100','0011100','0011100','0011100'],
    R:['1111110','1111111','1100011','1100011','1111110','1111100','1101110','1100111','1100011'],
    I:['1111111','1111111','0011100','0011100','0011100','0011100','0011100','1111111','1111111'],
    K:['1100011','1100111','1101110','1111100','1111000','1111100','1101110','1100111','1100011'],
    E:['1111111','1111111','1100000','1100000','1111110','1111110','1100000','1111111','1111111'],
    V:['1100011','1100011','1100011','1100011','1100011','0110110','0110110','0011100','0001000'],
    C:['0111111','1111111','1100000','1100000','1100000','1100000','1100000','1111111','0111111'],
    O:['0111110','1111111','1100011','1100011','1100011','1100011','1100011','1111111','0111110']
  };
  function logo(canvas) {
    canvas.width=212; canvas.height=69;
    const c=canvas.getContext('2d');
    function row(word,y,colors){
      const shape=(dx,dy,palette)=>{
        for(let k=0;k<word.length;k++)for(let j=0;j<27;j++){
          const bits=glyph[word[k]][Math.floor(j/3)];
          c.fillStyle=typeof palette==='string'?palette:palette[Math.min(palette.length-1,Math.floor(j/27*palette.length))];
          for(let n=0;n<7;n++)if(bits[n]==='1')c.fillRect(6+k*32+n*4+Math.floor((26-j)*.36)+dx,y+j+dy,4,1);
        }
      };
      shape(2,5,'#16101f');shape(2,3,'#77332e');shape(-1,0,'#2a1c28');shape(1,1,'#2a1c28');shape(0,0,colors);
    }
    row('STRIKE',2,['#ffffff','#fff9e9','#fff0d7','#ffe6c3','#efc7ad','#d7a899']);
    row('VECTOR',35,['#ffe19b','#ffc575','#ffaa5d','#ff8d4c','#ff7544','#ee573a','#df4835']);
  }
  const colors={d:'#171528',s:'#53516a',h:'#9596a9',w:'#e4dfdd',l:'#fff3dc',r:'#e35b3b',o:'#ff9c58',c:'#48b7d9',a:'#cbfaff',b:'#6966aa',v:'#a076cc',g:'#65d9bb',p:'#fb86ac'};
  function sprite(rows,palette=colors){
    const cv=document.createElement('canvas');cv.width=rows[0].length;cv.height=rows.length;
    const ctx=cv.getContext('2d');rows.forEach((row,y)=>[...row].forEach((ch,x)=>{if(palette[ch]){ctx.fillStyle=palette[ch];ctx.fillRect(x,y,1,1)}}));return cv;
  }
  const player=sprite([
    '............d............',
    '...........dld...........',
    '...........dwd...........',
    '..........dhwhd..........',
    '..........dhwhd..........',
    '..........dwcwd..........',
    '.........dhcachd.........',
    '.....d...dscacsd...d.....',
    '.....rd..dscacsd..dr.....',
    '....drwd.hswcwsh.dwrd....',
    '....drwhdhlwwwlhdhwrd....',
    '...drwhslrrwwwrrlshwrd...',
    '..drwwshrrhwlwhrrhswwrd..',
    '.drwwhshrrhwwwhrrhshwwrd.',
    'drwwhsdhwwhslshwwhdshwwrd',
    'dohhdddwrrhslshrrwdddhhod',
    'dssdd..dsshwdwhssd..ddssd',
    'ddd....dhshwdwhshd....ddd',
    '.......drsdhdhdsrd.......',
    '.......dood...dood.......',
    '........dd.....dd........'
  ]);
  const scout=sprite(['d...........d','rd....d....dr','rwd..drd..dwr','drwddrsrddwrd','.drrhwhwhrrd.','..dsswcwssd..','...dswcwsd...','....dhwhd....','.....drd.....','......d......']);
  const dart=sprite(['...d.....d...','..dhd...dhd..','.dsvhd.dhvsd.','dvbssvsvssbvd','dbbvhvcvhvbbd','.dssvvcvvssd.','..ddhvcvhdd..','....dhvhd....','.....dhd.....','......d......']);
  const tank=sprite([
    '...ddd.....ddd...',
    '..drrsd...dsrrd..',
    '.dwwhhd.d.dhhwwd.',
    'dhshwsddrddswhshd',
    'dshwsdrwwwrdswhsd',
    'drrhhwwhchwwhhrrd',
    'drswhdwcacwdhwsrd',
    'dssdsdwcccwdsdssd',
    '.dd..dhwwwhd..dd.',
    '.....dhrrrhd.....',
    '......dwwwd......',
    '.......dhd.......',
    '........d........'
  ]);
  const boss=sprite([
    '.....ddd.................ddd.....',
    '....drrrd...............drrrd....',
    '...dhwwwhd.............dhwwwhd...',
    '...dsswhhd.....ddd.....dhhwssd...',
    '..dwrhhssd....drwrd....dsshhrwd..',
    '..drrhwhhdd..dwhwhwd..ddhhwhrrd..',
    '.dwrshhwhssddhwrwrwhddsshwhhsrwd.',
    'dwwrrsshhwwwwrrhwhrrwwwwhhssrrwwd',
    'dhwwrhhdsshhhwwcccwwhhhssdhhrwwhd',
    'dssdwrrhdddwwhcacachwwdddhrrwdssd',
    'ddd.dssshdddwhccacchwdddhsssd.ddd',
    '....dsrrhd.dwwhccchwwd.dhrrsd....',
    '....dohhod..dwhwwwhwd..dohhod....',
    '.....dddd...drrrwrrrd...dddd.....',
    '............dhhhwhhhd............',
    '.............ddrrrdd.............',
    '...............dwd...............',
    '................d................'
  ]);
  const bomb=sprite(['......ss....','.....hlhs...','....ssss....','...drrssd...','..drowwhsd..','.drrowwhssd.','.droorrhssd.','.drorrhhssd.','..drrhhssd..','...dssssd...','....dddd....']);
  const images={player,scout,dart,tank,boss,bomb};
  function draw(c,key,x,y,scale=1){
    const sp=images[key], w=sp.width*scale,h=sp.height*scale;
    c.drawImage(sp,Math.round(x-w/2),Math.round(y-h/2),w,h);
  }
  function inventory(id,key,size){const cv=document.getElementById(id),c=cv.getContext('2d');c.imageSmoothingEnabled=false;draw(c,key,cv.width/2,cv.height/2,size)}
  logo(document.getElementById('wordmark'));inventory('shipIcon','player',1.25);inventory('bombIcon','bomb',2);
  return {draw};
})();
