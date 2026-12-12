(() => {
  'use strict';
  const $=id=>document.getElementById(id), sound=window.SlowlaneAudio;
  const art={
    play:'<path fill="currentColor" stroke="none" d="M5 4.7A1.6 1.6 0 0 1 7.5 3.3L21 11a1.2 1.2 0 0 1 0 2L7.5 20.7A1.6 1.6 0 0 1 5 19.3Z"/>',
    pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
    left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',
    up:'<path d="m5 15 7-7 7 7"/>',down:'<path d="m5 9 7 7 7-7"/>',
    car:'<path d="M3 10 5.2 5.5Q5.6 4.5 7 4.5h10q1.4 0 1.8 1L21 10l1 2v5H2v-5ZM3 10h18M5 13.5h2M17 13.5h2M4 17v2.5h2V17M18 17v2.5h2V17M1 8.5h2M21 8.5h2"/>',
    land:'<path d="m1 20 7-13 4 7 3.5-6L23 20ZM6 11l2 1.5 2-1.5M12 14l2 3"/><circle cx="12.5" cy="4.6" r="2"/>',
    note:'<path d="M9 17.5V5l12-2v12.5M9 9l12-2"/><ellipse cx="5.8" cy="17.8" rx="3.2" ry="2.8"/><ellipse cx="17.8" cy="15.8" rx="3.2" ry="2.8"/>',
    exit:'<path d="M10 3H4q-1 0-1 1v16q0 1 1 1h6M9 12h13m-5-5 5 5-5 5"/>',
    pin:'<path d="M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
    help:'<circle cx="12" cy="12" r="9.4"/><path d="M9 9a3 3 0 1 1 5 2.3c-1.4 1-2 1-2 2.5M12 17h.01"/>',
    sound:'<path d="M3 9h4l5-4v14l-5-4H3ZM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    quiet:'<path d="M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6"/>',
    full:'<path d="M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6"/>',
    shrink:'<path d="M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6"/>',
    close:'<path d="m5 5 14 14M19 5 5 19"/>',check:'<path d="m4 12 5 5L20 6"/>',
    speed:'<path d="M3 18a10 10 0 1 1 18 0ZM12 15l5-6M5 11l1 .5m6-6V7"/>',
    wheel:'<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="2.7"/><path d="m3 9 6.4 2m11.6-2-6.4 2M12 15v6"/>',
    view:'<path d="m2 9 10-6 10 6-10 6Zm0 6 10 6 10-6"/>',
    waves:'<path d="M3 12v2m4-7v10m5-14v18m5-14v10m4-7v4"/>'
  };
  const icon=k=>'<i aria-hidden="true"><svg viewBox="0 0 24 24">'+art[k]+'</svg></i>';
  document.querySelectorAll('[data-icon]').forEach(e=>e.outerHTML=icon(e.dataset.icon));
  const places=[['Amalfi Coast','Italy','Golden hour'],['Cascade Pines','Pacific Northwest','Morning mist'],['Copper Mesa','Arizona','Blue hour']];
  const names=Cars.names.concat(Bikes.names), types=['Vintage fastback','Supercharged muscle','Street tuner','Sport hatch','Open-top roadster','Rally coupé','Pony car','Sport bike','Café racer','Trail bike'];
  const panel=$('panel'),canvas=$('game'),options=$('options'),keys=new Set();
  const clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
  const smooth=a=>{a=clamp(a,0,1);return a*a*(3-2*a);};
  const mod=(a,n)=>(a%n+n)%n;
  let saved={},storedBest=0;
  try{
    saved=JSON.parse(localStorage.getItem('slowlane-settings')||localStorage.getItem('sundrift-settings'))||{};
    storedBest=Math.max(Number(localStorage.getItem('slowlane-best-score'))||0,Number(localStorage.getItem('sundrift-best-score'))||0);
  }catch{}
  let theme=places[saved.scene]?Number(saved.scene):0,vehicle=names[saved.vehicle]?Number(saved.vehicle):0;
  let track=sound.tracks[saved.track]?Number(saved.track):0,muted=!!saved.muted,playing=false;
  const views=['Chase','Cockpit','Top-down'];
  let viewMode=views[saved.camera]?Number(saved.camera):0;
  let runMode=saved.runMode!==false;
  const records=places.map((_,i)=>Number(saved.records?.[i])||0);
  let bestScore=Math.max(0,storedBest,Number(saved.bestScore)||0,...records);
  const best=()=>Math.max(bestScore,...records);
  let demo=null,demoFailed=false;
  let ride=null,renderer,garage=null,screen='',lastDriver=-1,prev=performance.now();
  function bestUI(){
    const el=$('homeBest');
    if(!el)return;
    el.hidden=!runMode;
    $('homeBestScore').textContent=best().toLocaleString();
    $('homeRouteBest').textContent=places[theme][0]+' · '+records[theme].toLocaleString();
  }
  function save(){
    try{
      const prevSettings=JSON.parse(localStorage.getItem('slowlane-settings')||localStorage.getItem('sundrift-settings'))||{};
      const prevBest=Math.max(Number(localStorage.getItem('slowlane-best-score'))||0,Number(localStorage.getItem('sundrift-best-score'))||0,Number(prevSettings.bestScore)||0);
      records.forEach((n,i)=>records[i]=Math.max(n,Number(prevSettings.records?.[i])||0));
      bestScore=Math.max(bestScore,prevBest,...records);
      localStorage.setItem('slowlane-best-score',String(bestScore));
      localStorage.setItem('slowlane-settings',JSON.stringify({scene:theme,vehicle,track,muted,runMode,records,bestScore,camera:viewMode}));
    }catch{}
  }
  function setMode(on){
    runMode=on;
    $('run').setAttribute('aria-pressed',String(on));
    $('free').setAttribute('aria-pressed',String(!on));
    save();
    bestUI();
  }
  $('free').onclick=()=>setMode(false);
  $('run').onclick=()=>setMode(true);
  setMode(runMode);
  function configure(id,key,label){
    const button=$(id);button.innerHTML=icon(key);button.setAttribute('aria-label',label);button.title=label;
  }
  function audioUI(){
    sound.mute(muted);
    $('songTitle').textContent=sound.tracks[track].name;
    configure('mute',muted?'quiet':'sound',muted?'Enable sound':'Mute sound');
    configure('playTrack',playing&&!muted?'pause':'play',playing&&!muted?'Pause music':'Play music');
    document.body.classList.toggle('playing',playing&&!muted);
    save();
  }
  function play(audible=false){if(audible)muted=false;sound.start(track);playing=true;audioUI();}
  $('wave').innerHTML=[8,14,24,12,19,32,17,24,11,18,9,15,6].map((h,i)=>'<b style="--h:'+h+'px;--d:-'+(i*211%930)+'ms"></b>').join('');
  $('playTrack').onclick=()=>{if(playing&&!muted){playing=false;sound.stop();audioUI();}else play(true);};
  $('mute').onclick=()=>{muted=!muted;if(!muted&&!playing)play();audioUI();};
  audioUI();
  function scenery(index) {
    stopDemo();theme=mod(index,places.length);save();
    [...$('covers').children].forEach((img,i)=>img.classList.toggle('active',i===theme));
    $('place').textContent=places[theme][0];$('country').textContent=places[theme][1];
    bestUI();
  }
  scenery(theme);
  $('prevScene').onclick=()=>scenery(theme-1);$('nextScene').onclick=()=>scenery(theme+1);
  $('full').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{notice('Full screen is unavailable in this browser.');}
  };
  if(!document.fullscreenEnabled)$('full').hidden=true;
  document.addEventListener('fullscreenchange',()=>configure('full',document.fullscreenElement?'shrink':'full',document.fullscreenElement?'Exit full screen':'Full screen'));
  function notice(text){$('error').textContent=text;$('error').hidden=false;setTimeout(()=>$('error').hidden=true,4500);}
  function ready(){
    try{if(!renderer)renderer=new Renderer(canvas);return true;}
    catch(e){notice(e.message);return false;}
  }
  function open(kind,title,body,kicker='Slowlane'){
    keys.clear();screen=kind;panel.className=kind;$('heading').textContent=title;$('kicker').textContent=kicker;
    options.innerHTML=body;
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
    if(ride)sound.drive(0,false);
  }
  function close(){
    if(screen==='results'){finish();return;}
    if(garage) {
      renderer.free(garage.model);garage=null;canvas.hidden=true;$('shade').before(canvas);
      canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=null;
    }
    screen='';panel.close();keys.clear();prev=performance.now();
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  }
  panel.oncancel=e=>{e.preventDefault();close();};
  $('close').onclick=close;
  panel.onclick=e=>{if(e.target===panel){const b=panel.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close();}};
  $('scenery').onclick=$('location').onclick=()=>{
    open('scenes','Scenery',places.map(([name,country,light],i)=>'<button class="row '+(i===theme?'selected':'')+'"><img alt="" src="'+$('covers').children[i].src+'"><span><strong>'+name+'</strong><small>'+country+' · '+light+'</small></span>'+icon(i===theme?'check':'right')+'</button>').join(''),'Choose a landscape');
    [...options.children].forEach((b,i)=>b.onclick=()=>{scenery(i);close();});
  };
  function music(){
    open('songs','Music',sound.tracks.map(({name,description},i)=>'<button class="row '+(i===track?'selected':'')+'">'+icon(i===track&&playing&&!muted?'waves':'play')+'<span><strong>'+name+'</strong><small>'+description+'</small></span>'+icon(i===track?'check':'note')+'</button>').join('')+'<button class="mainBtn" id="done">Done</button>','Nature soundtracks');
    options.querySelectorAll('.row').forEach((b,i)=>b.onclick=()=>{track=i;play(true);music();options.children[i].focus({preventScroll:true});});
    $('done').onclick=close;
  }
  $('song').onclick=$('music').onclick=$('soundRide').onclick=music;
  $('help').onclick=()=>{
    const lines=[['Build throttle','Hold W / ↑'],['Rev while parked','Space + W'],['Brake, then reverse','S / ↓'],['Steer','A D / ← →'],['Stop','Space'],['Cruise control','C'],['Auto-steering','H'],['Return to road','R'],['Chase / Cockpit / Top-down','V'],['Music','M'],['Pause or resume','Esc / P']];
    open('guide','Controls','<p>Follow the gold trail in Coin Run. Every five consecutive pickups increase your next reward, up to ×5. Missing a coin resets your streak. Hitting any obstacle ends your ride. Free Drive clears the road. Hold W to set off. For a hands-free drive, turn on both cruise control and auto-steering. Steer or change speed to take that control back.</p>'+lines.map(([name,key])=>'<div class="pair">'+name+'<b>'+key+'</b></div>').join('')+'<button class="mainBtn" id="done">Got it</button>');
    $('done').onclick=close;
  };
  function pause(){
    if(!ride||panel.open)return;
    open('pause','Ride paused','<button class="mainBtn" id="resume">Resume</button><button class="row" id="chooseTrack">'+icon('note')+'<span>Music</span>'+icon('right')+'</button><button class="row" id="back">'+icon('exit')+'<span>End Ride</span>'+icon('right')+'</button>',places[theme][0]);
    const run=ride.run;
    if(run)options.insertAdjacentHTML('afterbegin','<div class="pair">Coins · Best streak<b>'+run.coins+' · '+run.bestStreak+'</b></div><div class="pair">Score · Best score<b>'+run.score.toLocaleString()+' · '+best().toLocaleString()+'</b></div>');
    $('resume').onclick=close;$('back').onclick=finish;$('chooseTrack').onclick=music;
  }
  $('pause').onclick=pause;
  $('exit').onclick=()=>{
    stopDemo();
    sound.stop();playing=false;audioUI();$('home').hidden=$('tools').hidden=true;$('end').hidden=false;
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  };
  $('return').onclick=()=>{$('home').hidden=$('tools').hidden=false;$('end').hidden=true;};
  function model(i,brake=false,door=0,rider=null,old=null){
    const mesh=new Mesh();
    if(i<7)Cars.build(i,mesh,brake,door);else Bikes.build(i-7,mesh,brake,rider);
    if(i===4&&rider){
      mesh.box(-.39,.94,.04,.41,.41,.32,rider.shirt);
      mesh.box(-.39,1.24,.06,.26,.29,.27,rider.skin);
      mesh.box(-.39,1.38,.02,.30,.14,.32,rider.hair);
    }
    return renderer.upload(mesh,old);
  }
  function browse(i){
    const g=garage;g.i=i;g.angle=-.9;g.model=model(i,false,0,null,g.model);
    const bike=i>=7,base=bike?7:0,count=bike?3:7;
    $('autos').classList.toggle('active',!bike);$('bikes').classList.toggle('active',bike);
    $('modelName').textContent=names[i];$('type').textContent=types[i];
    $('dots').innerHTML=names.slice(base,base+count).map((name,j)=>'<button title="'+name+'" aria-label="'+name+'" class="'+(j+base===i?'active':'')+'"></button>').join('');
    [...$('dots').children].forEach((b,j)=>b.onclick=()=>browse(j+base));
    $('use').textContent=i===vehicle?'Keep '+names[i]:'Select '+names[i];
  }
  function cycle(step){const base=garage.i<7?0:7;browse(base+mod(garage.i-base+step,base?3:7));}
  $('vehicles').onclick=()=>{
    if(!ready())return;
    stopDemo();
    open('garage','Change Vehicle','<div class="tabs"><button id="autos">Cars · 7</button><button id="bikes">Bikes · 3</button></div><div id="stage"><button class="circle" id="previous" aria-label="Previous vehicle">'+icon('left')+'</button><button class="circle" id="next" aria-label="Next vehicle">'+icon('right')+'</button></div><div class="selectHead"><small id="type"></small><strong id="modelName"></strong></div><div id="dots"></div><button id="use" class="mainBtn">Select</button>','The garage');
    $('stage').prepend(canvas);canvas.hidden=false;
    garage={};browse(vehicle);
    $('bikes').onclick=()=>browse(7);$('autos').onclick=()=>browse(0);
    $('previous').onclick=()=>cycle(-1);$('next').onclick=()=>cycle(1);
    $('use').onclick=()=>{vehicle=garage.i;save();$('vehicles').title=names[vehicle];close();};
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);garage.drag=e.clientX;};
    canvas.onpointermove=e=>{if(garage.drag!=null){garage.angle+=(e.clientX-garage.drag)*.012;garage.drag=e.clientX;}};
    canvas.onpointerup=canvas.onpointercancel=()=>garage.drag=null;
  };
  const travelers=[
    ['Mira','#be7348','#281a22','#ff9c32','#265275'],['Jonah','#754636','#211e26','#55c5bd','#33414d'],
    ['Ari','#f3be91','#bb6236','#f6ede0','#2a5873'],['Dev','#a76946','#261f2b','#e76143','#253950'],
    ['Nina','#e2a576','#503228','#f3c95a','#515578'],['Eli','#784b36','#191927','#a99bee','#263547'],
    ['Yuki','#e6af83','#272533','#dd4e67','#343e59'],['Theo','#d4895c','#62332b','#58a0e0','#373554']
  ];
  function driver(){
    lastDriver=lastDriver<0?Math.floor(Math.random()*travelers.length):mod(lastDriver+1+Math.floor(Math.random()*(travelers.length-1)),travelers.length);
    const [name,skin,hair,shirt,pants]=travelers[lastDriver];return {name,skin,hair,shirt,pants};
  }
  function walker(person,phase,old) {
    const m=new Mesh(),step=Math.sin(phase)*.21;
    for(const d of [-1,1]){
      m.box(.116*d,.44,.5*d*step,.18,.68,.19,person.pants);
      m.box(.116*d,.091,d*step+.06,.18,.165,.295,'#fcf6e8');
      m.box(.28*d,1.16,-d*step*.65,.137,.38,.2,person.shirt);
      m.box(.28*d,.893,-d*step,.121,.27,.158,person.skin);
    }
    m.box(0,1.07,0,.465,.64,.32,person.shirt);
    m.box(0,1.54,0,.336,.37,.34,person.skin);
    m.box(0,1.72,-.031,.365,.17,.384,person.hair);
    m.box(0,1.57,-.155,.362,.3,.12,person.hair);
    if(lastDriver%2===0)m.box(0,1.45,-.23,.26,.42,.19,person.hair);
    m.box(0,1.09,-.20,.34,.48,.15,'#a25435');m.box(0,1.17,-.29,.33,.048,.042,'#edbc76');
    return renderer.upload(m,old);
  }
  function cruise(value){
    if(!ride)return;
    ride.auto=value;$('cruise').classList.toggle('active',value);
    $('cruise').querySelector('span').textContent='Cruise '+(value?'on':'off');
    $('cruise').setAttribute('aria-pressed',String(value));
  }
  $('cruise').onclick=()=>cruise(!ride.auto);
  function assist(value){
    ride.assist=value;
    $('assist').classList.toggle('active',value);
    $('assist').setAttribute('aria-pressed',String(value));
    $('assist').setAttribute('aria-label',value?'Disable auto-steering':'Enable auto-steering');
    $('assist').querySelector('span').textContent=value?'Auto-steer':'Manual';
  }
  $('assist').onclick=()=>assist(!ride.assist);
  $('reset').onclick=()=>{
    if(!ride)return;
    ride.lane=1.86;ride.speed=0;Motion.align(ride,theme);ride.yaw=ride.direction;
  };
  function cameraName(){
    $('viewLabel').textContent=views[viewMode]+' · V';
    $('view').title=views[viewMode]+' view · Press V to switch';
  }
  $('view').onclick=()=>{viewMode=(viewMode+1)%3;cameraName();save();};
  cameraName();
  $('new').onclick=()=>{
    if(!ready())return;
    stopDemo();play();keys.clear();
    World.setSeed(Math.floor(Math.random()*2147483647));
    const person=driver();
    ride={person,vehicle,previousBest:best(),run:runMode?new Challenge.Run(theme,renderer):null,time:0,z:0,lane:1.9,speed:0,distance:0,steer:0,yaw:Math.atan(World.slope(0,theme)),scene:new World.Landscape(renderer,theme),vehicleKey:'',braking:false};
    Motion.align(ride,theme);assist(false);cruise(false);$('driver').textContent=person.name;$('carName').textContent=names[vehicle];
    $('rideScene').textContent=places[theme][0];$('rideCountry').textContent=places[theme][1];
    $('feedback').textContent='';$('scoreboard').hidden=!runMode;
    if(runMode){
      $('coins').textContent='0';$('points').textContent='0';$('mult').textContent='×1';
      $('bestPoints').textContent=best().toLocaleString();$('bestPoints').classList.remove('newRecord');
    }
    $('reset').hidden=true;$('tips').style.opacity='0';
    $('home').hidden=$('covers').hidden=$('help').hidden=true;
    canvas.hidden=$('hud').hidden=$('pause').hidden=false;
    document.body.classList.add('driving');prev=performance.now();
  };
  function finish(){
    screen='';close();ride.run?.destroy();ride.scene.destroy();renderer.free(ride.model);renderer.free(ride.walker);
    ride=null;$('cockpit').hidden=true;sound.drive(0,false);keys.clear();
    document.body.classList.remove('driving');canvas.hidden=$('hud').hidden=$('pause').hidden=true;
    $('home').hidden=$('covers').hidden=$('help').hidden=false;
    bestUI();
  }
  const down=(...codes)=>codes.some(c=>keys.has(c));
  const hazardNames={barrier:'road barrier',crate:'cargo crate',rock:'fallen rock',logs:'timber stack'};
  function results(){
    const run=ride.run;
    if(run.score>records[theme])records[theme]=run.score;
    bestScore=Math.max(bestScore,run.score);
    save();bestUI();
    const isNewBest=run.score>0&&run.score>ride.previousBest&&run.score>=best();
    const label=isNewBest?'New best score!':'Final score';
    const cause=run.hitKind?'Hit '+(hazardNames[run.hitKind]||'obstacle'):'Coin Run';
    open('results','Ride over',
      '<div class="finalScore'+(isNewBest?' isNewBest':'')+'"><small>'+label+'</small><strong>'+run.score.toLocaleString()+'</strong></div>'+
      '<div class="pair">Best score<b>'+best().toLocaleString()+'</b></div>'+
      '<div class="pair">'+places[theme][0]+' best<b>'+records[theme].toLocaleString()+'</b></div>'+
      '<div class="pair">Coins collected<b>'+run.coins+'</b></div>'+
      '<div class="pair">Longest streak<b>'+run.bestStreak+'</b></div>'+
      '<div class="pair">Distance<b>'+(ride.distance/1000).toFixed(2)+' km</b></div>'+
      '<button class="mainBtn" id="retry">'+icon('play')+'Ride Again</button>'+
      '<button id="menuBack">Main Menu</button>',places[theme][0]+' · '+cause);
    $('retry').onclick=()=>{finish();$('new').click();};
    $('menuBack').onclick=finish;
    setTimeout(()=>{if(screen==='results')$('retry')?.focus({preventScroll:true});},260);
  }
  function feedback(event,value){
    const run=ride.run;
    const el=$('feedback');
    if(event==='hit'){
      sound.hit();
      el.textContent='Obstacle hit!';
      el.style.color='#ffa187';
      el.getAnimations().forEach(a=>a.cancel());
      el.animate([{opacity:1,transform:'translate(-50%,0)'},{opacity:0,transform:'translate(-50%,-28px)'}],{duration:520});
      return;
    }
    sound.collect(run.streak);
    if(run.score>records[theme])records[theme]=run.score;
    if(run.score>bestScore)bestScore=run.score;
    save();
    el.textContent='+'+value;
    el.style.color='#ffdb73';
    el.getAnimations().forEach(a=>a.cancel());
    el.animate([{opacity:1,transform:'translate(-50%,0)'},{opacity:0,transform:'translate(-50%,-34px)'}],{duration:630});
  }
  function update(dt) {
    const r=ride,bike=vehicle>=7,t=r.time+=dt;
    const pad=navigator.getGamepads?.()?.[0];
    const trigger=i=>pad?.buttons[i]?.value||0;
    const axis=pad?.axes[0]||0;
    const a=down('ArrowUp','KeyW')?1:trigger(7),b=down('ArrowDown','KeyS')||trigger(6)>.12,stop=down('Space');
    const steer=Number(down('ArrowRight','KeyD'))-Number(down('ArrowLeft','KeyA'))||(Math.abs(axis)>.13?axis:0);
    const board=2.6, seated=t>=board, driving=t>3.15;
    if(driving){
      if((a||b||stop)&&r.auto)cruise(false);
      if(steer&&r.assist)assist(false);
      const input={throttle:a>.03?a:0,brake:b,stop,turn:steer};
      const steps=Math.max(1,Math.ceil(dt*100));
      for(let i=0;i<steps;i++){
        r.grade=World.grade(r.z,theme)*Math.cos(r.direction-Math.atan(World.slope(r.z,theme)));
        Motion.advance(r,input,dt/steps,theme,bike);
        r.run?.step(r,bike,feedback);
        if(r.run?.ended)break;
      }
    }
    const heading=r.direction,x=r.x;
    $('reset').hidden=!r.edge;
    const ground=World.elevation(r.z,theme);
    const pos=[x,ground+.065,r.z];
    const door=bike?0:Math.round(16*smooth((t-1.36)/.56)*(1-smooth((t-2.6)/.49)))/16;
    const braking=b||stop;
    const id=[door,braking,seated].join('/');
    if(r.vehicleKey!==id){r.model=model(vehicle,braking,door,seated?r.person:null,r.model);r.vehicleKey=id;}
    const aspect=innerWidth/innerHeight;
    const perspective=seated&&t>3.1&&viewMode!==2,inside=perspective&&viewMode===1;
    const widen=smooth((t-2.12)/2.35);
    const span=(bike?7.4:9.5)*(1-widen)+widen*((bike?15.5:22.2)+Math.abs(r.speed)*.17);
    const scale=span*Math.max(1,.81/aspect);
    const range=Math.min(135,scale*(.85+aspect*.49)+10);
    const behind=perspective&&Math.cos(heading)<.38?110:range;
    const items=r.scene.around(r.z,behind,viewMode===2?0:110);
    const nearby=r.run?.draw(items,r)||[];
    items.push({model:r.model,pos,shadowOnly:inside,angle:heading,incline:Math.atan(r.grade||0)});
    if(!seated) {
      const u=smooth((t-.15)/2.43);
      const side=-(bike?3.1:4.1)*(1-u)-(bike?.27:.91)*u;
      r.walker=walker(r.person,t*10,r.walker);
      items.push({model:r.walker,angle:heading+Math.PI/2,pos:[x+side*Math.cos(heading),ground+.05+.028*Math.sin(t*20),r.z-side*Math.sin(heading)+.25]});
    }
    r.yaw+=(heading-r.yaw)*(1-Math.exp(-dt*5.4));
    const yaw=r.yaw+(1-widen)*.57,lead=scale*(.125*widen),lateral=-(1-widen)*1.18-r.lane*.40*widen;
    const camera={span:scale,pitch:.65+.39*widen,yaw,theme,time:t,center:[x+Math.sin(yaw)*lead+lateral*Math.cos(yaw),ground+.65*(1-widen),r.z+Math.cos(yaw)*lead-lateral*Math.sin(yaw)]};
    if(perspective) {
      const follow=inside?heading:heading+(r.yaw-heading)*.70;
      const offset=inside?(bike?0:-.38):0;
      const back=inside?-.34:(bike?5.15:7.2)*Math.max(1,.68/aspect);
      camera.center=[x-Math.sin(follow)*back+offset*Math.cos(follow),
        inside?(bike?1.52:1.23):(bike?2.57:3.31),r.z-Math.cos(follow)*back-offset*Math.sin(follow)];
      camera.yaw=follow;
      camera.pitch=inside?.077:(bike?.17:.183);
      camera.lens=(inside?1.61:1.86)*Math.min(1,Math.max(.76,aspect));
      camera.center[1]+=World.elevation(camera.center[2],theme);
      camera.pitch-=Math.atan((World.elevation(r.z+Math.cos(follow)*8,theme)-World.elevation(r.z-Math.cos(follow)*6,theme))/14)*.86;
      camera.lens*=1-Math.min(.12,Math.abs(r.speed)*.003);
      camera.span=25;
    }
    renderer.render(items,camera);
    $('cockpit').hidden=!inside;
    if(inside)window.drawCockpit($('cockpit'),vehicle,Math.abs(r.speed)*3.6,r.steer,t,braking,r);
    const spec=Motion.profile(vehicle);
    sound.drive(Math.abs(r.speed)/spec.topSpeed,driving,r);
    drawNavigator($('gps'),r,theme,nearby);
    $('section').textContent=World.section(r.z,theme)+'  ·  '+Math.round((r.grade||0)*100)+'%';
    if(r.run){
      $('coins').textContent=r.run.coins;
      $('points').textContent=r.run.score.toLocaleString();
      const liveBest=Math.max(best(),r.run.score);
      $('bestPoints').textContent=liveBest.toLocaleString();
      $('bestPoints').classList.toggle('newRecord',r.run.score>0&&r.run.score>r.previousBest);
      $('mult').textContent='×'+r.run.multiplier;
    }
    $('gear').textContent=r.gear<0?'R':r.gear||'N';
    $('revs').textContent=Math.round(r.rpm/50)*50+' RPM';
    $('bar').firstElementChild.style.transform='scaleX('+clamp(r.rpm/spec.redline,0,1)+')';
    $('traveler').style.opacity=t>3?'0':'1';
    $('tips').style.opacity=t>3.15&&r.distance<32?'1':'0';
    $('velocity').textContent=(r.speed<0?'R ':'')+Math.round(Math.abs(r.speed)*3.6);
    $('distance').textContent=(r.distance/1000).toFixed(2)+' km';
    if(r.run?.ended)results();
  }
  // The title loop owns only its road buffers and vehicle. It never advances
  // ride physics, records, sound or the player's chosen starting landscape.
  function stopDemo(){
    if(!demo)return;
    demo.scene.destroy();renderer.free(demo.car);demo=null;
    canvas.style.opacity='';canvas.hidden=true;
    document.body.classList.remove('preview');
  }
  const previewFrameMs=1000/60;
  function preview(now){
    if(document.hidden||demoFailed||$('home').hidden)return;
    if(!demo){
      if(!ready()){demoFailed=true;return;}
      World.setSeed(421);
      demo={scene:new World.Landscape(renderer,theme),car:model(vehicle,false,0,{
        shirt:'#e7a041',skin:'#bc7855',hair:'#291c27',pants:'#283542'
      }),last:now,nextFrame:now,time:0,theme};
      canvas.hidden=false;
      document.body.classList.add('preview');
    }
    const d=demo;
    // Allow 1 ms of refresh jitter. Skip missed slots without shifting the cadence.
    const lead=now+1-d.nextFrame;
    if(lead<0)return;
    d.nextFrame+=(1+Math.floor(lead/previewFrameMs))*previewFrameMs;
    const elapsed=Math.min(.09,(now-d.last)/1000);
    d.last=now;
    if(!screen)d.time+=elapsed;
    const duration=14, shot=Math.floor(d.time/duration)%3;
    const t=d.time%duration, landscape=(theme+shot)%3;
    if(d.theme!==landscape){
      d.scene.destroy();d.scene=new World.Landscape(renderer,landscape);d.theme=landscape;
    }
    const z=[106,130,96][landscape]+t*10.2;
    const x=World.atLane(z,1.84,landscape);
    const grade=World.grade(z,landscape),angle=Math.atan(World.slope(z,landscape));
    const objects=d.scene.around(z,32,110);
    objects.push({model:d.car,pos:[x,World.elevation(z,landscape)+.065,z],
      angle,incline:Math.atan(grade)});
    const rise=(1-Math.cos(t*Math.PI*2/duration))*.5;
    const yaw=angle+.24*Math.cos(t*.26)-.075;
    const bike=vehicle>=7;
    const back=(bike?4.1:6.5)+rise*2.6;
    const cameraZ=z-Math.cos(yaw)*back;
    const ratio=innerWidth/innerHeight;
    const cam={center:[x-Math.sin(yaw)*back,World.elevation(cameraZ)+(bike?1.8:2.42)+rise*3.7,cameraZ],
      yaw,pitch:.11+rise*.295-Math.atan(grade)*.85,lens:1.89*Math.min(1,Math.max(.66,ratio)),
      span:26,theme:landscape,time:t,framing:ratio<.9?.36:.35};
    renderer.render(objects,cam);
    canvas.style.opacity=String(Math.min(smooth((duration-t)/.72),d.time<duration?1:smooth(t/.72)));
  }
  function frame(now) {
    const dt=clamp((now-prev)/1000,0,.085);prev=now;
    if(garage) {
      const g=garage,bike=g.i>=7;
      if(g.drag==null&&!matchMedia('(prefers-reduced-motion: reduce)').matches)g.angle+=dt*.19;
      const aspect=canvas.clientWidth/canvas.clientHeight;
      renderer.render([{model:g.model}],{center:[0,bike?.65:.74,0],yaw:g.angle,pitch:.39,span:Math.max(bike?2.33:3.95,(bike?3.83:7.85)/aspect),time:now*.001,theme:0,garage:true});
    }else if(ride&&!screen)update(dt);
    else if(!ride)preview(now);
    requestAnimationFrame(frame);
  }
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    const k=e.code;
    if(panel.open){
      if(garage&&['ArrowLeft','ArrowRight'].includes(k)){e.preventDefault();cycle(k==='ArrowRight'?1:-1);}
      if(k==='KeyP'&&screen==='pause'&&!e.repeat)close();
      return;
    }
    if(!$('end').hidden)return;
    if(!ride){
      if(k==='ArrowLeft'||k==='ArrowRight'){e.preventDefault();scenery(theme+(k==='ArrowLeft'?-1:1));}
      if(k==='Enter'&&document.activeElement===document.body&&!e.repeat)$('new').click();
      return;
    }
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyW','KeyS','KeyA','KeyD'].includes(k)){e.preventDefault();keys.add(k);}
    if(ride.assist&&['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(k))assist(false);
    if(ride.auto&&['ArrowUp','ArrowDown','Space','KeyW','KeyS'].includes(k))cruise(false);
    if(e.repeat)return;
    if(k==='Escape'||k==='KeyP'){e.preventDefault();pause();}
    if(k==='KeyH')$('assist').click();
    if(k==='KeyR')$('reset').click();
    if(k==='KeyC')$('cruise').click();
    if(k==='KeyV')$('view').click();
    if(k==='KeyM')music();
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>{keys.clear();if(ride&&!panel.open)pause();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();if(ride&&!screen)pause();sound.mute(true);}else sound.mute(muted);});
  for(const b of $('pad').children){
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);};
    b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>keys.delete(b.dataset.key);
  }
  requestAnimationFrame(frame);
})();
