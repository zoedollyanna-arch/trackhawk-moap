'use strict';
// Trackhawk live instrument cluster. The car's TH Performance script writes its state into the URL hash
// (about once a second, sooner on gear changes and events); this page animates between updates.
const $=id=>document.getElementById(id);
const modes=[['VALET',300,'#9aa6b8'],['STREET',707,'#f3f9ff'],['SPORT',850,'#ffd24a'],['TRACK','1,000','#ff8a2a'],['DEMON','1,200','#ff3348']];
const tcText=['TC OFF','TC TRACK','TC SPORT',''];
const rowWide={P:949.5,R:998,N:1048,D:1098},rowTight={P:937,R:975,N:1013,D:1051}; // tight row: centred with the gear badge
const said={};
function put(id,text,max){ // set text, squeezing it only if it would spill out of its window
  const el=$(id),key=text+'|'+!el.closest('.hidden');if(said[id]===key)return;said[id]=key; /* re-measured once it is visible */el.textContent=text;el.removeAttribute('textLength');el.removeAttribute('lengthAdjust');
  if(max&&text&&el.getComputedTextLength()>max){el.setAttribute('textLength',max);el.setAttribute('lengthAdjust','spacingAndGlyphs')}
}
let st={on:0,s:0,a:0,r:0,g:'P',m:1,d:0,t:0,tc:3,lc:0,ll:0,p:0,sl:0,lm:0,st:0,odo:8216,rt:0,e:0,et:0,ev:''};
let got=performance.now(),lastHash=null,seenEvent=null,sweepStart=0,countAt=0,goUntil=0;
let banner={text:'',color:'#ffb02e',until:0};
const disp={s:0,r:0,temp:203};
const ease=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
function arc(cx,cy,r,a0,a1){
  if(a1-a0<.4)return '';
  const p=t=>[cx+r*Math.cos(t*Math.PI/180),cy+r*Math.sin(t*Math.PI/180)];
  const [x0,y0]=p(a0),[x1,y1]=p(a1);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${a1-a0>180?1:0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}
function turn(id,deg){$(id).firstElementChild.setAttribute('transform',`rotate(${deg.toFixed(2)})`)}
function show(id,on){$(id).classList.toggle('hidden',!on)}
function say(text,color,seconds){banner={text,color,until:performance.now()+seconds*1000}}
function handle(ev,age){
  if(!ev)return;
  const now=performance.now(),[kind,a,b]=ev.split(':');
  if(kind==='m'){const m=modes[st.m]||modes[1];say(`${m[0]} MODE`,m[2],2.6)}
  else if(kind==='c3'){countAt=now-age*1000;say('LAUNCH CONTROL','#ffb02e',3.4)}
  else if(kind==='go'){if(!countAt||now-countAt>3600)goUntil=now+700}
  else if(kind==='ab'){countAt=0;say('CANCELLED','#9aa6b8',1.6)}
  else if(kind==='ll')say('LINE LOCK','#ffb02e',2.2);
  else if(kind==='t60')say(`0-60  ${a} s${b==='1'?'  PB':''}`,b==='1'?'#3dff8a':'#f3f9ff',5);
  else if(kind==='top')say(`TOP  ${a} MPH`,'#3dff8a',4);
}
function apply(h){
  if(h===lastHash)return;lastHash=h;
  const q=new URLSearchParams(h),n={...st};
  for(const [k,v] of q)n[k]=(k==='g'||k==='ev'||v===''||isNaN(+v))?v:+v;
  const wasOn=st.on;st=n;got=performance.now();
  if(st.on&&!wasOn&&st.rt<4)sweepStart=got;
  else if(st.on&&lastHash!==null&&seenEvent===null){disp.s=+st.s||0;disp.r=+st.r||0;disp.temp=203-45*Math.exp(-(+st.rt||0)/40)} // opened mid-drive: no slow climb
  if(!st.on){countAt=0;banner.until=0}
  if(seenEvent===null){seenEvent=st.e;if(st.on&&st.ev&&st.rt-st.et<=3)handle(st.ev,st.rt-st.et)}
  else if(st.e!==seenEvent){seenEvent=st.e;handle(st.ev,0)}
}
function read(){apply(location.hash.slice(1))}
addEventListener('hashchange',read);setInterval(read,120);read();

function frame(now){
  const dt=Math.min(.1,(now-(frame.last||now))/1000);frame.last=now;
  const age=Math.min(1.2,(now-got)/1000);
  let ts=0,tr=0;
  if(st.on){
    let a=Math.max(-30,Math.min(25,+st.a||0));
    if(!st.p&&a>0)a=0;
    ts=st.s<.5&&!st.p?st.s:Math.max(0,st.s+a*age);
    tr=+st.r||0;
    if(/^[1-8]$/.test(String(st.g))&&st.s>3&&!st.lm&&st.sl!==1)tr=Math.min(6450,Math.max(750,tr*ts/st.s));
    if(st.lm)tr=6150+Math.random()*350;
  }
  const sw=sweepStart?(now-sweepStart)/1000:9;
  if(sw<1.7){const k=ease(sw<.85?sw/.85:Math.max(0,1-(sw-.85)/.85));ts=Math.max(ts,200*k);tr=Math.max(tr,8000*k)}
  disp.s+=(ts-disp.s)*(1-Math.exp(-dt*(sw<1.7?14:7)));
  disp.r+=(tr-disp.r)*(1-Math.exp(-dt*(sw<1.7?14:10)));
  const sa=89+179*Math.min(disp.s,200)/200,ra=136+268*Math.min(disp.r,8000)/8000;
  turn('spdNeedle',sa);turn('rpmNeedle',ra);
  const live=st.on||sw<1.7;
  for(const id of ['spdNeedle','rpmNeedle','fuelNeedle','tempNeedle'])show(id,live);
  $('spdFill').setAttribute('d',st.on?arc(369,415,284,89,sa):'');
  $('rpmFill').setAttribute('d',st.on?arc(1024,377,229,136,ra):'');
  $('rpmFill').setAttribute('stroke',disp.r>6200?'#ff2335':'#9cc8ff');
  // coolant warms up after a start
  const run=(+st.rt||0)+age;
  const temp=st.on?203-45*Math.exp(-run/40):203;
  disp.temp+=(temp-disp.temp)*(1-Math.exp(-dt*2));
  $('coolant').textContent=Math.round(disp.temp)+'°F';
  turn('fuelNeedle',-82+109*(1-.74));                                  // fuel a little under 3/4
  turn('tempNeedle',-26+106*Math.max(0,Math.min(1,(disp.temp-100)/160))); // rises as the coolant warms
  // launch countdown replaces the speed digits
  let count='';
  if(countAt){const c=(now-countAt)/1000;if(c<3)count=String(3-Math.floor(c));else if(c<3.8)count='GO';else countAt=0}
  if(!count&&now<goUntil)count='GO';
  show('count',!!count);show('speed',!count);
  if(count){$('count').textContent=count;$('count').setAttribute('fill',count==='GO'?'#3dff8a':'#ffb02e')}
  $('speed').textContent=Math.round(Math.max(0,disp.s));
  // gear selector
  const g=String(st.g),letters=$('prnd').children;
  const active=!st.on?'':g==='R'?'R':g==='N'?'N':/^[1-8]$/.test(g)&&!st.t?'D':g==='P'?'P':'';
  const num=/^[1-8]$/.test(g)&&st.on,row=num?rowTight:rowWide;
  $('prnd').setAttribute('font-size',num?30:34);
  for(const el of letters){const on=!st.on||el.textContent===active;el.setAttribute('fill',on?'#f3f9ff':'#6f7c90');el.setAttribute('x',row[el.textContent])}
  show('prndMark',!!active);
  if(active){const mk=$('prndMark'),w=num?27:31;mk.setAttribute('width',w);mk.setAttribute('x',row[active]-w/2)}
  show('gearBox',num);if(num)put('gearNum',(st.t?'M':'')+g,40);
  // AUTO keeps the cover's size; MANUAL is smaller so it fits the same window
  $('box').setAttribute('font-size',st.t?22:32);$('box').setAttribute('y',st.t?397.48:400.88);
  put('box',st.t?'MANUAL':'AUTO',86);
  $('drive').textContent=st.d?'RWD':'AWD';
  $('volts').textContent=st.on?(14.1+.1*((now/2300|0)%3)).toFixed(1)+' V':'14.2 V';
  $('odo').textContent=String(Math.floor(+st.odo||0)).padStart(6,'0')+' mi';
  // mode line, banners and lamps
  const m=modes[st.m]||modes[1],talk=st.on&&now<banner.until;
  show('banner',talk);show('srt',!talk);
  if(talk){put('banner',banner.text,230);$('banner').setAttribute('fill',banner.color)}
  show('modeName',!!st.on);show('modeHp',!!st.on);
  put('modeName',m[0],96);put('modeHp',m[1]+' HP',96);
  $('modeName').setAttribute('fill',m[2]);$('modeHp').setAttribute('fill',m[2]);
  const left=st.ll?'LINE LOCK':st.lc?'LAUNCH':'';
  show('lampL',st.on&&!!left);put('lampL',left,104);
  let right=tcText[st.tc]??'';
  if(st.sl===1&&st.tc>0)right=(now/125|0)%2?'TC':'';
  show('lampR',st.on&&!!right);put('lampR',right,100);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
function clock(){
  const t=new Date().toLocaleTimeString('en-US',{timeZone:'America/Los_Angeles',hour:'numeric',minute:'2-digit'});
  $('clock').textContent=t.replace(/\s?[AP]M$/,'');
}
clock();setInterval(clock,5000);

// ?demo=1 plays a short drive so the page can be checked in an ordinary browser
if(new URLSearchParams(location.search).has('demo')){
  const tops=[8,12.5,17.5,23,29,35.5,42,52];let t=0,v=0,g=1,e=0,stage='off';
  setInterval(()=>{
    t+=.1;const s={...st};
    if(t<1.5){stage='off'}
    else if(t<4){if(stage==='off'){s.on=1;s.rt=0;stage='idle';s.m=3;s.e=++e;s.ev='m'}}
    else if(t<4.2&&stage==='idle'){stage='count';s.lc=1;s.e=++e;s.ev='c3';s.et=s.rt}
    else if(t>7.2&&stage==='count'){stage='run';s.e=++e;s.ev='go'}
    if(stage==='run'){
      const a=v<26.8?12:8;v=Math.min(45,v+a*.1);
      let r=6500*v/tops[g-1];if(r>6000&&g<8){g++;r=6500*v/tops[g-1]}
      s.s=v*2.237;s.a=a*2.237;s.r=Math.round(Math.max(r,2200));s.g=String(g);s.p=1;
      if(v*2.237>=60&&!s.done60){s.done60=1;s.e=++e;s.ev='t60:2.79:1';s.et=s.rt}
      if(v>=45){stage='coast';}
    }else if(stage==='coast'){v=Math.max(0,v-1.5*.1);s.s=v*2.237;s.a=-3.4;s.p=0;s.r=Math.round(Math.max(750,6500*v/tops[g-1]));if(v<=0)stage='done'}
    else if(stage==='count'){s.r=3800;s.g='1';s.p=1}
    else if(stage==='idle'){s.r=780;s.g='1'}
    s.rt=t-1.5;s.odo=8216+t/30;
    const q=Object.entries(s).filter(([k])=>k!=='done60').map(([k,x])=>k+'='+encodeURIComponent(x)).join('&');
    st.done60=s.done60;location.hash=q;
  },100);
}
