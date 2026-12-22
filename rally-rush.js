// Three receiving lanes use the same coordinates for drawing and scoring.
(() => {
  const names = ['Left', 'Center', 'Right'];
  const lanes = [82, 180, 278];
  const ballsPerRound = 10;
  const bestKey = 'genesis-rally-rush-best-doubles-30';
  const aimX = [102,180,258];
  const farX = [116,180,244];
  let hitStart=0.52, hitEnd=0.80;
  const mix=(from,to,t)=>from+(to-from)*t;
  let windowStart = 0.60, windowEnd = 0.90;
  // Difficulty: Easy gives more time, wider windows and no speed-up.
  const MODES={easy:{label:'Easy',pass:2600,set:2600,hit:2400,ramp:0,ws:[0.48,0.95],hs:[0.40,0.88]},
    normal:{label:'Normal',pass:1850,set:2000,hit:1760,ramp:1,ws:[0.60,0.90],hs:[0.52,0.80]},
    hard:{label:'Hard',pass:1650,set:1800,hit:1600,ramp:1.3,ws:[0.64,0.88],hs:[0.56,0.78]}};
  const app=()=>window.GVB||null;
  const speak=t=>{try{app()?.say(t)}catch{}};
  function rstate(){const S=app()?.state();if(!S)return null;
    if(!S.rally){S.rally={mode:'easy',best:{},games:[]};const legacy=readBestLegacy();if(legacy)S.rally.best.normal=legacy}
    S.rally.best=S.rally.best||{};S.rally.games=S.rally.games||[];return S.rally}

  function readBestLegacy(){
    try {
      const score=Number(localStorage.getItem(bestKey));
      return Number.isInteger(score)&&score>=0&&score<=30?score:0;
    } catch {return 0}
  }

  function court() {
    return `<svg class="rr-court" viewBox="0 0 360 220" aria-hidden="true">
      <defs>
        <linearGradient id="rr-wall" x2="0" y2="1">
          <stop stop-color="#112e39"/><stop offset="1" stop-color="#285863"/>
        </linearGradient>
        <linearGradient id="rr-floor" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#bf8663"/><stop offset="1" stop-color="#ecc596"/></linearGradient>
        <pattern id="rr-net" patternUnits="userSpaceOnUse" width="7" height="6"><path d="M0 6V0h7" fill="none" stroke="#d5e8e4" stroke-width=".7"/></pattern>
        <g id="rr-athlete" stroke-linejoin="round" stroke-linecap="round">
          <ellipse cy="2" rx="17" ry="3" fill="#153e4545"/>
          <path d="M-5-18l-7 9 -1 9m17-18 8 9 1 9" fill="none" stroke="#ac7051" stroke-width="5"/>
          <path d="M-14 0h-4m31 0h4" stroke="#fffbef" stroke-width="4"/>
          <path d="M-8-24H8l2 10-7 1-3-5-3 5-7-1z" fill="#213446"/>
          <path d="M-7-39q7-4 14 0l2 16H-9z" fill="var(--jersey,#157b78)"/>
          <path d="M-7-34l14 5" stroke="var(--stripe,#ff95b2)" stroke-width="3"/>
          <path opacity="var(--rr-pass-arms,1)" d="M-7-36l-5 9 11 3m8-12 5 9-11 3" fill="none" stroke="#c18563" stroke-width="4"/>
          <path opacity="var(--rr-set-arms,0)" d="M-7-36l-6-9 7-10m13 19 6-9-7-10" fill="none" stroke="#c18563" stroke-width="4"/>
          <path opacity="var(--rr-hit-arms,0)" d="M-7-36l-9-8 -4-8m26 16 9-13-3-12" fill="none" stroke="#c18563" stroke-width="4"/>
          <circle cy="-46" r="6.5" fill="#c18563"/><path d="M-6-44q-4-13 7-9 7 2 5 9l-4-6z" fill="#263641"/>
          <circle cx="-6" cy="-51" r="4" fill="#263641"/>
        </g>
      </defs>
      <rect width="360" height="90" fill="url(#rr-wall)"/>
      <path d="M0 18h360M0 22h360" stroke="#4d7178" stroke-width="2"/>
      <g stroke="#ffe2af" stroke-width="3" stroke-linecap="round"><path d="M27 13h29m111 0h29m111 0h29"/></g>
      <g fill="#e4a979"><path d="M0 55h89v7H0zm271 0h89v7h-89z"/><path d="M0 67h98v7H0zm262 0h98v7h-98z"/></g>
      <rect y="79" width="360" height="141" fill="#33817f"/>
      <path d="M91 79h178l96 141H-5z" fill="url(#rr-floor)" stroke="#fff2d5" stroke-width="2"/>
      <path d="M78 98h204M55 132h250M10 204h340" stroke="#fff0d8" stroke-width="2"/>
      <path d="M150 118l-22 92m83-92 23 92" stroke="#fff4db" stroke-width="1" stroke-dasharray="3 5"/>
      <path d="M91 60h178l28 45H63z" fill="#c99e79" stroke="#fff0d8" stroke-width="2"/>
      <ellipse data-part="shadow" cx="116" cy="72" rx="5" ry="2" fill="#513c42" opacity=".35"/>
      <g data-part="aimSpot" visibility="hidden"><ellipse rx="15" ry="5" fill="#b6efd7" stroke="#205954" stroke-width="2" stroke-dasharray="3 2"/></g>
      <g data-part="server" style="--jersey:#4058a4;--stripe:#ecdebf" transform="translate(116 72) scale(.54)"><use href="#rr-athlete"/></g>
      <g data-part="blocker" style="--jersey:#4058a4;--stripe:#ecdebf" transform="translate(244 89) scale(.63)"><use href="#rr-athlete"/></g>
      <rect data-part="net" x="42" y="77" width="276" height="22" fill="url(#rr-net)"/>
      <path d="M41 75v42m278-42v42" stroke="#294851" stroke-width="5"/><path d="M42 77h276" stroke="#fcf7e7" stroke-width="3"/>
      <g data-part="setter" style="--stripe:#fff4c7;--jersey:#b54a74" transform="translate(138 139) scale(.82)"><use href="#rr-athlete"/></g>
      <g data-part="target" transform="translate(180 182)"><ellipse rx="27" ry="8" fill="#ffa9c4" stroke="#843553" stroke-width="2" stroke-dasharray="4 3"/></g>
      <g data-part="hoop" visibility="hidden"><ellipse rx="16" ry="7" fill="#ffe298" stroke="#4d3412" stroke-width="2"/><ellipse rx="9" ry="3.5" fill="#286568"/><path d="m-11 4 5 8h12l5-8" fill="none" stroke="#ffde84" stroke-width="2"/></g>
      <g data-part="athlete" transform="translate(180 184)"><use href="#rr-athlete"/></g>
      <g data-part="ball" transform="translate(116 49) scale(.61)"><circle r="8" fill="#fff5cf" stroke="#193c43" stroke-width="1.6"/>
        <path d="M-7-3q8-1 11 9m-3-14q-4 5-8 6m8-6q1 5 7 6" fill="none" stroke="#b25871" stroke-width="1.9"/></g>
    </svg>`;
  }

  class RallyRush extends HTMLElement {
    connectedCallback() {
      this.mode = 'ready';
      this.lane = 1;
      this.playerX = lanes[1];
      this.phase='ready';
      this.modeKey=rstate()?.mode||'easy';this.best=this.bestFor(this.modeKey);
      this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.innerHTML = `<div class="rr-title"><h2>Rally Rush</h2><button type="button" class="btn alt" data-a="tab" data-v="home">Back to workouts</button></div>
        <p class="rr-help">Play ten rallies. Hit the floor across the net to score. Win the rally to serve the next ball.</p>
        <div class="rr-board">
          <div class="rr-hud"><span>Rally <b data-part="number">– / ${ballsPerRound}</b></span><span>Genesis<span data-part="homeServe" aria-label="serving" role="img" hidden> 🏐</span> <b data-part="score">0</b></span><span>Opponents<span data-part="awayServe" aria-label="serving" role="img" hidden> 🏐</span> <b data-part="away">0</b></span><span>Best <b data-part="best">${this.best} / ${ballsPerRound}</b></span></div>
          ${court()}
          <div class="rr-meter" hidden aria-hidden="true"><div class="rr-track"><i class="rr-zone"></i><i class="rr-needle"></i></div></div>
          <div class="rr-call" role="status" data-part="call">Opponents serve first. Move to the pink ring to receive.</div>
        </div>
        <div class="rr-lanes" role="group" aria-label="Receiving lane">${names.map((name,i)=>`<button type="button" data-lane="${i}" disabled aria-pressed="${i===1}">${name}</button>`).join('')}</div>
        <button type="button" class="btn sun rr-action">Start game</button>
        <div class="rr-modes" role="radiogroup" aria-label="Difficulty">${Object.entries(MODES).map(([k,m])=>`<button type="button" role="radio" data-mode="${k}" aria-checked="${k===this.modeKey}">${m.label}</button>`).join('')}</div>
        <p class="rr-modenote" data-part="modenote"></p>`;
      this.parts = Object.fromEntries([...this.querySelectorAll('[data-part]')].map(el=>[el.dataset.part,el]));
      this.controls = [...this.querySelectorAll('[data-lane]')];
      this.action = this.querySelector('.rr-action');
      this.events = new AbortController();
      const options = {signal:this.events.signal};
      this.help=this.querySelector('.rr-help');
      this.meter=this.querySelector('.rr-meter');
      this.needle=this.querySelector('.rr-needle');
      this.meter.style.setProperty('--rr-from',windowStart*100+'%');
      this.meter.style.setProperty('--rr-width',(windowEnd-windowStart)*100+'%');
      this.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>this.pickMode(b.dataset.mode),options));
      this.pickMode(this.modeKey,true);
      this.setControls();
      this.action.addEventListener('click',()=>{
        if(this.mode==='playing') this.pause();
        else if(this.mode==='paused') this.resume();
        else this.start();
      },options);
      this.controls.forEach((button,i)=>button.addEventListener('click',()=>this.move(i),options));
      this.querySelector('.rr-court').addEventListener('click',e=>{
        const rect=e.currentTarget.getBoundingClientRect();
        const x=(e.clientX-rect.left)*360/rect.width;
        const lane=Math.min(2,Math.max(0,Math.floor(x/120)));
        this.move(lane,Math.min(260,Math.max(100,x)));
      },options);
      document.addEventListener('keydown',e=>{
        if(this.mode!=='playing'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
        const key=e.key;
        if((this.phase==='setting'||this.phase==='attacking'||this.phase==='serveToss')&&['ArrowLeft','ArrowUp','ArrowRight'].includes(key)){
          e.preventDefault();this.move(['ArrowLeft','ArrowUp','ArrowRight'].indexOf(key));return;
        }
        if(!['1','2','3','ArrowLeft','ArrowRight'].includes(key))return;
        e.preventDefault();
        this.move(key==='ArrowLeft'?Math.max(0,this.lane-1):key==='ArrowRight'?Math.min(2,this.lane+1):Number(key)-1);
      },options);
      document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pause()},options);
      window.addEventListener('pagehide',()=>this.pause(),options);
      this.frame = time=>this.tick(time);
    }
    disconnectedCallback() {
      cancelAnimationFrame(this.request);
      this.events?.abort();
    }
    bestFor(k){const r=rstate();return Number(r?.groundBest?.[k])||0}
    pickMode(k,quiet){if(this.mode==='playing'||this.mode==='between'||this.mode==='paused')return;if(!MODES[k])k='easy';this.modeKey=k;
      const r=rstate();if(r&&r.mode!==k){r.mode=k;if(!quiet)app()?.save()}
      this.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-checked',b.dataset.mode===k));
      this.best=this.bestFor(k);this.parts.best.textContent=this.best+' / '+ballsPerRound;
      this.parts.modenote.textContent=k==='easy'?'Easy: more time, bigger timing windows, no speed-up.':k==='normal'?'Normal: speeds up a little every rally.':'Hard: less time and smaller windows.'}
    start() {
      const D=this.D=MODES[this.modeKey]||MODES.easy;[windowStart,windowEnd]=D.ws;[hitStart,hitEnd]=D.hs;
      this.servingTeam='away';
      this.home=0;this.away=0;this.number=0;this.target=-1;
      this.lane=1;this.playerX=lanes[1];this.playerDepth=184;
      this.serverX=farX[0];this.blockerX=farX[2];this.setterX=145;this.setterGoal=145;this.jump=0;
      this.angle=0;
      this.ball={x:this.serverX,depth:72,height:18};
      this.parts.score.textContent='0';this.parts.away.textContent='0';
      this.mode='playing';
      this.newServe();
      this.draw(0,0);
      this.last=performance.now();
      this.request=requestAnimationFrame(time=>this.tick(time));
    }
    // Depth is the projected floor position; height is the clearance under the ball.
    // Every flight starts at the current ball position, including digs and dead balls.
    fly(phase,end,duration,lift,message){
      this.phase=phase;this.elapsed=0;this.duration=duration;this.queuedLane=null;
      this.from={...this.ball};this.to=end;this.lift=lift;
      if(phase!=='toDefender'&&phase!=='landing'){
        this.chase=null;
        this.parts.aimSpot.setAttribute('visibility','hidden');
      }
      this.timingCue='';this.message=message;this.parts.call.textContent=message;
      this.setControls();
    }
    newServe(){
      this.number++;this.exchanges=0;
      this.parts.number.textContent=this.number+' / '+ballsPerRound;
      this.showServer();
      if(this.servingTeam==='away'){
        this.startReceive(true);
        return;
      }
      this.serveAim=1;
      speak('Genesis serve. Choose a lane.');
      this.fly('serveToss',{x:this.ball.x,depth:210,height:53},this.D.pass*.8,16,'Genesis serves · Aim your serve');
    }
    showServer(){
      this.parts.homeServe.hidden=this.mode==='done'||this.servingTeam!=='home';
      this.parts.awayServe.hidden=this.mode==='done'||this.servingTeam!=='away';
    }
    serveAcross(){
      const x=farX[this.serveAim];
      this.digger=Math.abs(this.serverX-x)<=Math.abs(this.blockerX-x)?0:1;
      this.receiveStart=this.digger===0?this.serverX:this.blockerX;
      const depth=this.digger===0?73:90;
      this.fly('serveFlight',{x,depth,height:15},1150,27,'Genesis serves '+names[this.serveAim].toLowerCase());
    }
    startReceive(serve){
      const choices=[0,1,2].filter(i=>i!==this.target);
      this.target=choices[Math.floor(Math.random()*choices.length)];
      this.parts.target.setAttribute('transform',`translate(${lanes[this.target]} 184)`);
      this.parts.target.setAttribute('visibility','visible');
      this.parts.aimSpot.setAttribute('visibility','hidden');this.parts.hoop.setAttribute('visibility','hidden');
      const duration=Math.max(1050,this.D.pass-((this.number-1)*85+45*this.exchanges)*this.D.ramp);
      speak('Pass '+names[this.target]);
      this.fly('incoming',{x:lanes[this.target],depth:184,height:19},duration,40,(serve?'Opponents serve':'Return')+' · Pass '+names[this.target]);
    }
    beginSet(){
      this.setterGoal=this.target===0?215:145;
      const options=[0,1,2].filter(i=>Math.abs(aimX[i]-this.setterGoal)>48);
      this.aim=options[Math.floor(Math.random()*options.length)];
      this.parts.target.setAttribute('visibility','hidden');this.parts.hoop.setAttribute('visibility','visible');
      this.parts.hoop.setAttribute('transform',`translate(${aimX[this.aim]} 137)`);
      speak('Set '+names[this.aim]);
      this.fly('setting',{x:this.setterGoal,depth:139,height:41},this.D.set-(this.number-1)*55*this.D.ramp,36,'Pass up · Set '+names[this.aim]+' on gold');
    }
    finishSet(choice){
      const t=this.elapsed/this.duration;
      if(choice!==this.aim||t<windowStart||t>windowEnd){
        const cue=choice===null?'Missed set':choice!==this.aim?'Set wide':t<windowStart?'Set too early':'Set too late';
        this.drop(cue);return;
      }
      this.queueContact(choice,'Set ready');
    }
    beginAttack(){
      this.approachX=this.playerX;this.approachDepth=this.playerDepth;
      const gap=Math.floor(Math.random()*names.length);
      this.covered=[0,1,2].filter(i=>i!==gap);
      if(this.serverX>this.blockerX)this.covered.reverse();
      this.backStart=this.serverX;this.frontStart=this.blockerX;

      this.parts.hoop.setAttribute('visibility','hidden');
      speak('Choose your shot');
      this.fly('attacking',{x:aimX[this.aim]+9,depth:141,height:56},this.D.hit-(this.number-1)*47*this.D.ramp,30,'Set up · Choose where to hit');
    }
    finishAttack(choice,shotX){
      const t=this.elapsed/this.duration;
      if(choice===null||t<hitStart||t>hitEnd){
        this.drop(choice===null?'Missed swing':t<hitStart?'Swing too early':'Swing too late');return;
      }
      this.shotX=shotX;
      this.parts.aimSpot.setAttribute('transform',`translate(${shotX} 69)`);
      this.parts.aimSpot.setAttribute('visibility','visible');
      this.queueContact(choice,'Swing ready');
    }
    queueContact(lane,message){
      this.queuedLane=lane;
      this.message=message;this.parts.call.textContent=message;
      this.setControls();
    }
    sendAttack(){
      const x=this.shotX;
      // A player already behind the shot can pass it. At a distance, the
      // outcome depends on how much ground each defender can cover in time.
      const defenders=[this.serverX,this.blockerX].map((start,index)=>{
        const distance=Math.abs(x-start);
        const reach=22+Math.random()*54;
        const arrives=distance<=reach;
        const travel=arrives?distance:Math.min(reach,Math.max(0,distance-12));
        return {index,start,end:start+Math.sign(x-start)*travel,arrival:distance/reach,arrives};
      });
      const receiver=defenders[0].arrival<=defenders[1].arrival?defenders[0]:defenders[1];
      this.chase=receiver;
      this.digger=receiver.index;
      if(receiver.arrives){
        this.fly('toDefender',{x,depth:this.digger===0?73:90,height:15},780,14,'Attack across the net');
      }else{
        this.toFloor(x,69,990,15,'Attack across the net');
      }
    }
    drop(message){
      this.parts.hoop.setAttribute('visibility','hidden');this.parts.aimSpot.setAttribute('visibility','hidden');
      const drift=(this.ball.x-180)*.09;
      this.toFloor(this.ball.x+drift,Math.min(200,this.ball.depth+12),430+this.ball.height*4,1,message);
    }
    toFloor(x,depth,duration,lift,message){
      this.fly('landing',{x,depth,height:0},duration,lift,message);
    }
    groundContact(){
      // All point changes occur here, after rendering the endpoint with zero clearance.
      const ours=this.ball.depth<105;
      if(ours)this.home++;else this.away++;
      this.servingTeam=ours?'home':'away';
      this.showServer();
      this.parts.score.textContent=this.home;this.parts.away.textContent=this.away;
      this.parts.target.setAttribute('visibility','hidden');
      const drift=(this.ball.x-this.from.x)*.07;
      speak(ours?'Point Genesis':'Point opponents');
      this.fly('bounce',{x:this.ball.x+drift,depth:this.ball.depth+2,height:0},540,8,ours?'Ball down · Genesis scores!':'Ball down · Opponents score');
    }
    nextPhase(){
      switch(this.phase){
        case 'incoming':
          if(Math.abs(this.playerX-lanes[this.target])<=24)this.beginSet();
          else this.toFloor(this.ball.x+(this.ball.x-this.from.x)*.08,197,310,0,'Just out of reach');
          break;
        case 'setting':
          if(this.queuedLane===null)this.finishSet(null);else this.beginAttack();
          break;
        case 'attacking':
          if(this.queuedLane===null)this.finishAttack(null);else this.sendAttack();
          break;
        case 'serveToss': this.serveAcross();break;
        case 'serveFlight':
        case 'toDefender': {
          const backSets=this.digger===1;
          this.fly('opponentSet',{x:backSets?this.serverX:this.blockerX,depth:backSets?73:90,height:backSets?24:29},710,28,this.phase==='serveFlight'?'Serve received · Opponents setting':'Dug up · Opponents setting');
          break;
        }
        case 'opponentSet': {
          const backHits=this.digger===0;
          this.fly('opponentHit',{x:backHits?this.serverX:this.blockerX,depth:backHits?73:90,height:backHits?28:33},680,23,'Set up · Get ready to pass');
          break;
        }
        case 'opponentHit': this.exchanges++;this.startReceive(false);break;
        case 'landing': this.groundContact();break;
        case 'bounce':
          if(this.number===ballsPerRound)this.finishMatch();
          else {
            const home=this.servingTeam==='home';
            const hand=home?{x:lanes[this.lane]+10,depth:210,height:20}:{x:this.serverX,depth:73,height:18};
            this.fly('retrieval',hand,840,30,home?'Next serve · Genesis':'Next serve · Opponents');
          }
          break;
        case 'retrieval': this.newServe();break;
      }
    }
    finishMatch(){
      this.mode='done';this.showServer();
      this.best=Math.max(this.best,this.bestFor(this.modeKey),this.home);
      const records=rstate();
      if(records){
        records.groundBest=records.groundBest||{};
        records.groundBest[this.modeKey]=this.best;
        records.games.push({at:app().today(),mode:this.modeKey,score:this.home,max:ballsPerRound});
        records.games=records.games.slice(-40);
        app().save();
        app().badges();
      }
      this.parts.best.textContent=this.best+' / '+ballsPerRound;
      const result=this.home===this.away?'Draw':this.home>this.away?'Genesis wins!':'Opponents win';
      this.message=result+' · '+this.home+'–'+this.away;
      speak(result);
      this.parts.call.textContent=this.message;this.setControls();
    }
    move(lane,shotX=farX[lane]){
      if(this.mode!=='playing')return;
      if(this.phase==='serveToss'){
        this.serveAim=lane;this.setControls();
        return;
      }
      if(this.phase==='incoming'){
        this.lane=lane;
        if(this.reduced)this.playerX=lanes[lane];
        this.controls.forEach((b,i)=>b.setAttribute('aria-pressed',i===lane));
        return;
      }
      if(this.queuedLane!==null||(this.phase!=='setting'&&this.phase!=='attacking'))return;
      const phase=this.phase;
      const now=performance.now();
      this.update(Math.min(100,Math.max(0,now-this.last)));this.last=now;
      if(this.phase!==phase)return;
      if(this.phase==='setting')this.finishSet(lane);
      else if(this.phase==='attacking')this.finishAttack(lane,shotX);
    }
    place(part,x,y,scale){
      this.parts[part].setAttribute('transform',`translate(${x} ${y}) scale(${scale})`);
    }
    setControls(){
      const setting=this.phase==='setting',attacking=this.phase==='attacking';
      const serving=this.phase==='serveToss';
      this.dataset.state=this.mode;this.dataset.touch=attacking?'hit':setting?'set':'pass';
      this.parts.setter.style.setProperty('--rr-pass-arms',setting?'0':'1');
      this.parts.setter.style.setProperty('--rr-set-arms',setting?'1':'0');
      this.parts.athlete.style.setProperty('--rr-pass-arms',attacking||serving?'0':'1');
      this.parts.athlete.style.setProperty('--rr-hit-arms',attacking||serving?'1':'0');
      ['server','blocker'].forEach((part,i)=>{
        const sets=this.phase==='opponentSet'&&this.digger!==i;
        const hits=this.phase==='opponentHit'&&this.digger===i;
        this.parts[part].style.setProperty('--rr-pass-arms',sets||hits?'0':'1');
        this.parts[part].style.setProperty('--rr-set-arms',sets?'1':'0');
        this.parts[part].style.setProperty('--rr-hit-arms',hits?'1':'0');
      });
      this.meter.hidden=!attacking&&!setting;
      const from=attacking?hitStart:windowStart,to=attacking?hitEnd:windowEnd;
      this.meter.style.setProperty('--rr-from',from*100+'%');
      this.meter.style.setProperty('--rr-width',(to-from)*100+'%');
      if(this.mode==='done')this.help.textContent='One point per landing. Best is your most points in ten rallies.';
      else if(serving)this.help.textContent='Tap a lane to aim. Genesis serves when the toss comes down.';
      else if(this.phase==='retrieval'||this.phase==='bounce')this.help.textContent='The team that wins the point serves next.';
      else if(this.phase==='serveFlight'||this.phase.startsWith('opponent'))this.help.textContent='Watch their return and get ready to pass.';
      else if(attacking)this.help.textContent='On green, tap a spot across the net or choose a lane. Look for space between or beyond the defenders.';
      else if(setting)this.help.textContent='Tap the target lane on gold to set for Genesis.';
      else if(this.phase==='incoming')this.help.textContent='Move Genesis onto the pink ring to receive the ball.';
      const action=serving?'Serve ':attacking?'Hit ':setting?'Set ':'';
      this.querySelector('.rr-lanes').setAttribute('aria-label',serving?'Serve toward lane':attacking?'Hit toward lane':setting?'Set toward target':'Receiving lane');
      this.controls.forEach((b,i)=>{
        b.disabled=this.mode!=='playing'||this.queuedLane!==null||(this.phase!=='incoming'&&!setting&&!attacking&&!serving);
        b.textContent=action+names[i];
        if(serving)b.setAttribute('aria-pressed',i===this.serveAim);
        else if(action)b.removeAttribute('aria-pressed');else b.setAttribute('aria-pressed',i===this.lane);
      });
      this.action.textContent={playing:'Pause',paused:'Resume game',done:'Play again',ready:'Start game'}[this.mode];
    }
    pause(){
      if(this.mode!=='playing')return;
      cancelAnimationFrame(this.request);this.mode='paused';this.setControls();this.parts.call.textContent='Game paused';
    }
    resume(){
      this.mode='playing';this.setControls();this.parts.call.textContent=this.message;
      this.last=performance.now();this.request=requestAnimationFrame(this.frame);
    }
    posePlayers(t,dt){
      if(this.chase){
        const move=Math.min(1,Math.max(0,(t-.12)/.86));
        const x=mix(this.chase.start,this.chase.end,move);
        if(this.chase.index===0)this.serverX=x;else this.blockerX=x;
      }
      if(this.phase==='serveFlight'){
        const x=mix(this.receiveStart,this.to.x,Math.min(1,t/.85));
        if(this.digger===0)this.serverX=x;else this.blockerX=x;
      }
      if(this.phase==='attacking'){
        const step=Math.min(1,t/hitStart),slide=Math.min(1,t/.42);
        this.playerX=mix(this.approachX,aimX[this.aim],step);
        this.playerDepth=mix(this.approachDepth,141,step);
        this.serverX=mix(this.backStart,farX[this.covered[0]],slide);
        this.blockerX=mix(this.frontStart,farX[this.covered[1]],slide);
      }else if(this.phase!=='setting'){
        // Recover into receiving position while the opponents play the ball.
        const dx=lanes[this.lane]-this.playerX;
        this.playerX+=Math.sign(dx)*Math.min(Math.abs(dx),dt*1.2);
        const atBaseline=this.servingTeam==='home'&&(this.phase==='retrieval'||this.phase==='serveToss');
        const depthDelta=(atBaseline?210:184)-this.playerDepth;
        this.playerDepth+=Math.sign(depthDelta)*Math.min(Math.abs(depthDelta),dt*.13);
      }
      const setterStep=this.setterGoal-this.setterX;
      this.setterX+=Math.sign(setterStep)*Math.min(Math.abs(setterStep),dt*.32);
      this.jump=this.phase==='attacking'?11*Math.min(1,Math.max(0,(t-.72)/.28)):Math.max(0,this.jump-dt*.07);
      this.place('athlete',this.playerX,this.playerDepth-this.jump,mix(.87,1,(this.playerDepth-141)/43));
      this.place('setter',this.setterX,139,.82);
      this.place('server',this.serverX,73,.54);this.place('blocker',this.blockerX,90,.63);
    }
    draw(t,dt){
      const b=this.ball;
      b.x=mix(this.from.x,this.to.x,t);b.depth=mix(this.from.depth,this.to.depth,t);
      b.height=mix(this.from.height,this.to.height,t)+4*this.lift*t*(1-t);
      const radius=mix(4.6,8,Math.min(1,Math.max(0,(b.depth-60)/135)));
      const shadow=this.parts.shadow;
      shadow.setAttribute('cx',b.x);shadow.setAttribute('cy',b.depth);
      shadow.setAttribute('rx',radius*(1.08+b.height*.005));
      shadow.setAttribute('ry',radius*.34);
      shadow.setAttribute('opacity',Math.max(.13,.45-b.height*.004));
      this.angle=(this.angle+dt*(this.phase==='bounce' ? .16 : .30))%360;
      this.parts.ball.setAttribute('transform',`translate(${b.x} ${b.depth-b.height-radius}) scale(${radius/8}) rotate(${this.reduced?0:this.angle})`);
      // Draw behind the net on the far court and in front on the near court.
      if(this.farLayer!==(b.depth<105)){
        this.farLayer=b.depth<105;
        const svg=this.parts.ball.parentNode;
        if(this.farLayer)svg.insertBefore(this.parts.ball,this.parts.net);else svg.appendChild(this.parts.ball);
      }
      this.posePlayers(t,dt);
      if(this.phase==='setting'||this.phase==='attacking'){
        this.needle.style.left=(100*t)+'%';
        const set=this.phase==='setting',start=set?windowStart:hitStart,end=set?windowEnd:hitEnd;
        const cue=t<start?'wait':t<=end?'now':'late';
        if(this.queuedLane===null&&cue!==this.timingCue&&cue!=='wait'){
          if(cue==='now'&&this.modeKey!=='hard')speak('Now!');
          this.message=cue==='late'?'Window closed':set?'Set now · '+names[this.aim]:'Hit now · Aim across the net';
          this.parts.call.textContent=this.message;
        }
        this.timingCue=cue;
      }
    }
    update(dt){
      // Carry leftover frame time into the next flight; never restart at a new origin.
      while(dt>0&&this.mode==='playing'){
        const slice=Math.min(dt,this.duration-this.elapsed);
        this.elapsed+=slice;dt-=slice;
        this.draw(this.elapsed/this.duration,slice);
        if(this.elapsed>=this.duration)this.nextPhase();
      }
    }
    tick(time){
      if(this.mode!=='playing'||!this.isConnected)return;
      const dt=Math.min(100,Math.max(0,time-this.last));this.last=time;
      this.update(dt);
      if(this.mode==='playing')this.request=requestAnimationFrame(this.frame);
    }
  }
  customElements.define('rally-rush',RallyRush);
})();
