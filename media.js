'use strict';
const $=id=>document.getElementById(id),page=$('page'),audio=$('audio'),params=new URLSearchParams(location.search);
function read(k,f){try{return JSON.parse(localStorage.getItem('th2.'+k))??f}catch{return f}}
function save(k,v){try{localStorage.setItem('th2.'+k,JSON.stringify(v))}catch{}}
const safe=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let current='',timer,city=read('city',{name:'New York',latitude:40.71,longitude:-74}),fahrenheit=read('f',true),mil=read('mil',false),station=read('radio',0),seq=Date.now(),weatherSeq=0;
function notify(text){$('toast').hidden=false;$('toast').textContent=text;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2300)}
const presets=[['#e32a56',334],['#8850ed',278],['#137bd7',210],['#148a75',169],['#c16f38',23]];
function theme(i){document.documentElement.style.setProperty('--accent',presets[i][0]);document.documentElement.style.setProperty('--h',presets[i][1]);save('theme',i)}
theme(read('theme',0));
const apps=[
['YouTube','#ff4541','#db0019','<rect x="7" y="19" width="86" height="62" rx="17" fill="white"/><path fill="#ed1322" d="M42 34L69 50 42 66Z"/>'],
['Radio','#fd884d','#e41d67','<path d="M18 31L78 9M14 33H86V83H14Z M25 48H75M31 63H43M31 71H43" stroke-width="6" stroke-linejoin="round"/><circle cx="67" cy="66" r="9" stroke-width="5"/>'],
['Weather','#36bfff','#225ada','<circle cx="61" cy="35" r="23" fill="#ffe46e" stroke="none"/><path fill="white" stroke="none" d="M25 80C-2 80 2 46 23 47C31 19 68 23 71 49C97 46 102 80 78 80Z"/>'],
['Clock','#414759','#101321','<circle cx="50" cy="50" r="41" fill="white"/><path stroke="#20283b" stroke-width="6" d="M50 22V50L71 62"/><path stroke="#ff3858" stroke-width="3" d="M50 53L28 31"/><circle cx="50" cy="50" r="4" fill="#ff3858" stroke="none"/>'],
['Settings','#98a3be','#485575','<circle cx="50" cy="50" r="16" stroke-width="7"/><circle cx="50" cy="50" r="31" stroke-width="9"/><circle cx="50" cy="50" r="38" stroke-width="10" stroke-dasharray="6 13.9" stroke-linecap="butt"/>'],
['Now playing','#32dcac','#07888b','<path stroke-width="8" d="M14 41V59M32 20V80M50 31V69M68 12V88M86 37V63"/>']];
const stations=[['Radio Paradise','Main mix','https://stream.radioparadise.com/mp3-128'],['NTS 1','Underground','https://stream-relay-geo.ntslive.net/stream'],['FIP','Eclectic','https://icecast.radiofrance.fr/fip-midfi.mp3'],['FIP Jazz','Jazz','https://icecast.radiofrance.fr/fipjazz-midfi.mp3'],['I Love Radio','Hits','https://streams.ilovemusic.de/iloveradio1.mp3'],['Swiss Jazz','Jazz & blues','https://stream.srg-ssr.ch/m/rsj/mp3_128'],['Paradise Rock','Rock','https://stream.radioparadise.com/rock-128'],['Paradise Mellow','Acoustic','https://stream.radioparadise.com/mellow-128']];
const commands=[['Driver door','df'],['Passenger door','pf'],['Left rear door','dr'],['Right rear door','pr'],['Driver window','wdf'],['Passenger window','wpf'],['Left rear glass','wdr'],['Right rear glass','wpr'],['Driver seat','left'],['Passenger seat','right'],['Windows up','up'],['Windows down','down'],['Roof lights','lights'],['Close doors','close'],["Cabin Flow","p1"],["Cash Verse","p2"],["Selfie","p3"],["Door Cypher","p4"],["Park","pstop"],["Drive","pdrive"],["Forward","af"],["Back","ab"],["Left","al"],["Right","ar"],["Up","au"],["Down","ad"],["Turn left","ayl"],["Turn right","ayr"],["Reset","areset"],["Driver menu","pmenu"]];
const pad=(label,js,cls='')=>'<button class="pad '+cls+'" onclick="'+js+'">'+label+'</button>';
function home(){page.innerHTML='<div class="grid">'+apps.map(([name,a,b,path])=>'<button class="tile" onclick="go(\''+name+'\')"><span class="icon" style="--a:'+a+';--b:'+b+'"><svg viewBox="0 0 100 100" stroke="white" fill="none" stroke-linecap="round">'+path+'</svg></span>'+name+'</button>').join('')+'</div>'}
function go(name){
 current=name;page.scrollTop=0;$('caption').textContent=name==='Home'?'':name;
 ({Home:home,Radio:radio,YouTube:youtube,Settings:settings,Clock:clock,Weather:weather,'Now playing':playing})[name]();tick()
}
let controlMode=read('relay',false);
function relay(){controlMode=!controlMode;save('relay',controlMode);settings(3)}
function settings(tab=0){
 page.innerHTML='<div class="controls">'+[['Cabin',0],['Windows',1],['Animations',2],['Display',3],['Lights',5]].map(([t,i])=>pad(t,'settings('+i+')',i===tab?'active':'')).join('')+'</div><br>';
 if(tab===5){lightsTab();return}
 if(tab===2){
  const acts=['Cabin Flow','Cash Verse','Selfie','Door Cypher','Stop & park','Drive'];
  page.innerHTML+='<div class="cols">'+acts.map((t,i)=>pad(t,"send("+(14+i)+")",i<4?'action':'')).join('')+'</div><br><div class="controls">'+pad('Adjust seat','settings(4)')+pad('Driver menu','send(29)')+'</div>';return
 }
 if(tab===4){
  page.innerHTML+='<div class="cols">'+['Forward','Back','Left','Right','Up','Down','Turn left','Turn right'].map((t,i)=>pad(t,'send('+(20+i)+')')).join('')+'</div><div class="controls" style="margin-top:.6rem">'+pad('Reset','send(28)')+pad('Done','settings(2)','action')+'</div>';return
 }
 if(tab===3){
 page.innerHTML+='<div class="panel"><h2>Accent</h2><div class="row">'+presets.map(([c],i)=>'<button class="swatch" aria-label="Theme '+i+'" style="background:'+c+'" onclick="theme('+i+')"></button>').join('')+'</div></div><div class="cols">'+pad(mil?'24-hour time':'12-hour time','switchTime();settings(3)')+pad(fahrenheit?'Fahrenheit':'Celsius','units();settings(3)')+'</div><br>'+pad(controlMode?'Vehicle commands · Reload':'Vehicle commands · Quick','relay()');return}
 const ids=tab?[4,5,6,7,10,11]:[0,1,2,3,8,9,12,13];
 page.innerHTML+='<div class="cols">'+ids.map(i=>'<button class="item" onclick="send('+i+')"><b>›</b>'+commands[i][0]+'</button>').join('')+'</div>'
}
// Settings > Lights: exterior light mode and colours, sent to TH Lights in the car (lm/lh/lt/lp + choice)
const lightSets=[['Headlights','lh',[['White','#f2f7ff'],['Halogen','#ffdba1'],['Xenon','#d6e6ff'],['Ice blue','#9ecbff'],['Purple','#bd8cff'],['Gold','#ffcc66']]],
 ['Tail lamps','lt',[['Red','#ff1a26'],['Deep red','#c70014'],['Purple','#b333ff'],['Pink','#ff3d99']]],
 ['Plate lamp','lp',[['White','#ffffff'],['Warm','#ffd699'],['Ice blue','#9ecbff'],['Purple','#bd8cff'],['Pink','#ff66bf'],['Green','#66ff99']]]];
let lightPick=read('lights',{lm:0,lh:0,lt:0,lp:0});
function lightsTab(){
 const modes=['Auto','On','Off'];
 page.innerHTML+='<div class="panel"><div class="lrow"><h2>Exterior lights</h2><div class="controls">'+modes.map((m,i)=>pad(m,"light('lm',"+i+",'Lights "+m+"')",lightPick.lm===i?'active':'')).join('')+'</div></div>'+
  lightSets.map(([name,code,cols])=>'<div class="lrow"><span>'+name+' <small>'+cols[lightPick[code]||0][0]+'</small></span><div class="row">'+cols.map(([n,c],i)=>'<button class="swatch'+((lightPick[code]||0)===i?' on':'')+'" aria-label="'+name+' '+n+'" title="'+n+'" style="background:'+c+'" onclick="light(\''+code+'\','+i+',\''+name+' '+n+'\')"></button>').join('')+'</div></div>').join('')+
  '<p class="mini">Auto: lights come on with the engine. Remote start: hold the key fob for a second.</p></div>'
}
function light(code,i,label){lightPick[code]=i;save('lights',lightPick);sendCode(code+i,label);if(!controlMode)settings(5)}
function sendCode(code,label){
 if(params.get('sl')!=='1'){notify('Vehicle controls work inside the car');return}
 if(controlMode){location.replace(location.pathname+'?sl=1&th='+code+'&s='+(++seq));return}
 location.hash='th='+code+'&s='+(++seq);notify(label)
}
function send(i){
 if(params.get('sl')!=='1'){notify('Vehicle controls work inside the car');return}
 if(controlMode){location.replace(location.pathname+'?sl=1&th='+commands[i][1]+'&s='+(++seq));return}
 location.hash='th='+commands[i][1]+'&s='+(++seq);notify(commands[i][0]+' requested')
}
function radio(){page.innerHTML='<div class="cols">'+stations.map(([n,g],i)=>'<button class="item" onclick="playStation('+i+')"><b>▶</b><div>'+n+'<small>'+g+'</small></div></button>').join('')+'</div>'}
function playing(){page.innerHTML='<div class="center panel"><span class="tag">'+(audio.paused?'PAUSED':'LIVE RADIO')+'</span><div style="font-size:2.2rem;margin:.85rem 0">'+stations[station][0]+'</div><p>'+stations[station][1]+'</p><div class="controls">'+pad('Previous','step(-1)')+pad(audio.paused?'Play':'Pause','toggleRadio()','action')+pad('Next','step(1)')+'</div></div>'+pad('All stations',"go('Radio')")}
function step(d){playStation((station+d+stations.length)%stations.length)}
function syncRadio(){$('play').textContent=audio.paused?'▶':'Ⅱ';$('station').textContent=(audio.paused?'':'●  ')+stations[station][0];if(current==='Now playing')playing()}
function playStation(i){
 if(current==='YouTube')go('Now playing');
 station=i;save('radio',i);audio.src=stations[i][2];audio.play().catch(e=>{if(e.name!=='AbortError')notify('Unavailable. Try another station.')});syncRadio()
}
function toggleRadio(){if(audio.paused)playStation(station);else audio.pause()}
audio.onplaying=audio.onpause=syncRadio;audio.onerror=()=>notify('Stream unavailable. Try another station.');
$('level').value=read('vol',45);$('level').oninput=()=>{audio.volume=$('level').value/100;save('vol',+$('level').value)};$('level').oninput();syncRadio();
function youtube(){
 const picks=[['lTRiuFIWV54','Lofi Girl'],['4xDzrJKXOOY','Synthwave'],['5yx6BWlEVcY','Chillhop'],['Dx5qFachd3A','Jazz piano'],['L_LUpnjgPso','Fireplace'],['aAkMkVFwAoo','Christmas']];
 page.innerHTML='<form class="row" id="yt"><input id="link" type="text" placeholder="YouTube link, playlist or video ID" aria-label="YouTube link">'+pad('Play','void 0','action')+'</form><div id="player"><h2>Quick picks</h2><div class="cols">'+picks.map(([id,t])=>pad(t,"video('"+id+"')")).join('')+'</div></div>';
 $('yt').onsubmit=e=>{e.preventDefault();video($('link').value.trim())}
}
function video(raw){
 let id=raw,pl='';
 try{const u=new URL(raw.includes('://')?raw:'https://'+raw);
 if(/(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/.test(u.hostname)){id=u.searchParams.get('v')||u.pathname.split('/').filter(Boolean).pop()||'';pl=u.searchParams.get('list')||''}}catch{}
 const feed=/^[\w-]{11}$/.test(id)?id:/^[\w-]{12,80}$/.test(pl)?'videoseries?list='+pl:'';
 if(!feed)return notify('Enter a video or playlist link');
 audio.pause();
 $('player').innerHTML='<iframe title="YouTube player" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube-nocookie.com/embed/'+feed+(feed.includes('?')?'&':'?')+'playsinline=1&autoplay=1"></iframe>'
}
function units(){fahrenheit=!fahrenheit;save('f',fahrenheit)}
function switchTime(){mil=!mil;save('mil',mil);tick()}
function tick(){
 const d=new Date(),fmt=(tz,sec)=>d.toLocaleTimeString('en-US',{timeZone:tz,hour:'2-digit',minute:'2-digit',second:sec?'2-digit':undefined,hour12:!mil});
 $('time').textContent=fmt();if(current==='Clock'){$('local').textContent=fmt(undefined,true);$('slt').textContent=fmt('America/Los_Angeles',true);$('date').textContent=d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}
}
function clock(){page.innerHTML='<div class="panel center"><div id="date"></div><div class="clock" id="local"></div><div class="tag">Second Life time</div><h2 id="slt"></h2></div><div class="center">'+pad('12 / 24 hours','switchTime()')+'</div>'}
setInterval(tick,1000);
function sky(c){return c===0?'Clear':c<3?'Partly cloudy':c===3?'Overcast':c<50?'Fog':c<60?'Drizzle':c<70?'Rain':c<80?'Snow':c<85?'Showers':c<90?'Snow showers':'Thunderstorms'}
async function weather(){
 page.innerHTML='<form id="search" class="row"><input type="text" id="city" aria-label="City" placeholder="Search city" required>'+pad('Search','void 0','action')+'</form><div id="forecast"></div><small class="tag">Weather data by Open-Meteo.com</small>';
 $('search').onsubmit=e=>{e.preventDefault();forecast($('city').value.trim())};await forecast()
}
async function json(url){const r=await fetch(url,{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error();return r.json()}
async function forecast(search){
 const n=++weatherSeq,out=$('forecast');out.textContent='Loading weather…';
 try{
 let place=city;
 if(search){const result=await json('https://geocoding-api.open-meteo.com/v1/search?count=1&name='+encodeURIComponent(search));if(!result.results?.length){out.textContent='City not found. Try a nearby city.';return}
 const r=result.results[0];place={name:r.name+', '+r.country_code,latitude:r.latitude,longitude:r.longitude}}
 const r=await json('https://api.open-meteo.com/v1/forecast?latitude='+place.latitude+'&longitude='+place.longitude+'&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4&temperature_unit='+(fahrenheit?'fahrenheit':'celsius'));
 if(n!==weatherSeq)return;city=place;save('city',place);
 const f=r.daily;out.innerHTML='<div class="row space"><div><h2>'+safe(city.name)+'</h2>'+sky(r.current.weather_code)+'</div><button class="hero" onclick="units();forecast()">'+Math.round(r.current.temperature_2m)+'°'+(fahrenheit?'F':'C')+'</button></div>'+f.time.map((t,i)=>'<div class="weatherday"><span>'+(i?new Date(t+'T12:00:00').toLocaleDateString('en-US',{weekday:'short'}):'Today')+'</span><span>'+sky(f.weather_code[i])+'</span><span>'+Math.round(f.temperature_2m_min[i])+'° / '+Math.round(f.temperature_2m_max[i])+'°</span></div>').join('')
 }catch{out.textContent='Weather service unavailable. Try again.'}
}
go('Home');
if(params.get('sl')==='1'&&params.has('th')){
 go('Settings');const op=params.get('th');settings(/^l[mhtp]\d$/.test(op)?5:op[0]==='p'?2:op[0]==='a'?4:op[0]==='w'||op==='up'||op==='down'?1:0)
}

