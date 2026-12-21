// Three receiving lanes use the same coordinates for drawing and scoring.
(() => {
  const names = ['Left', 'Center', 'Right'];
  const lanes = [82, 180, 278];
  const ballsPerRound = 10;
  const maxPoints = ballsPerRound * 3;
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
      return Number.isInteger(score)&&score>=0&&score<=maxPoints?score:0;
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
      <g data-part="open" visibility="hidden"><ellipse rx="15" ry="5" fill="#b6efd7" stroke="#205954" stroke-width="2" stroke-dasharray="3 2"/></g>
      <g data-part="server" style="--jersey:#4058a4;--stripe:#ecdebf" transform="translate(116 72) scale(.54)"><use href="#rr-athlete"/></g>
      <g data-part="blocker" style="--jersey:#4058a4;--stripe:#ecdebf" transform="translate(244 89) scale(.63)"><use href="#rr-athlete"/></g>
      <rect x="42" y="77" width="276" height="22" fill="url(#rr-net)"/>
      <path d="M41 75v42m278-42v42" stroke="#294851" stroke-width="5"/><path d="M42 77h276" stroke="#fcf7e7" stroke-width="3"/>
      <g data-part="setter" style="--stripe:#fff4c7;--jersey:#b54a74" transform="translate(138 139) scale(.82)"><use href="#rr-athlete"/></g>
      <g data-part="target" transform="translate(180 182)"><ellipse rx="27" ry="8" fill="#ffa9c4" stroke="#843553" stroke-width="2" stroke-dasharray="4 3"/></g>
      <g data-part="hoop" visibility="hidden"><ellipse rx="16" ry="7" fill="#ffe298" stroke="#4d3412" stroke-width="2"/><ellipse rx="9" ry="3.5" fill="#286568"/><path d="m-11 4 5 8h12l5-8" fill="none" stroke="#ffde84" stroke-width="2"/></g>
      <g data-part="athlete" transform="translate(180 184)"><use href="#rr-athlete"/></g>
      <g data-part="ball" transform="translate(180 47)"><circle r="8" fill="#fff5cf" stroke="#193c43" stroke-width="1.6"/>
        <path d="M-7-3q8-1 11 9m-3-14q-4 5-8 6m8-6q1 5 7 6" fill="none" stroke="#b25871" stroke-width="1.9"/></g>
    </svg>`;
  }

  class RallyRush extends HTMLElement {
    connectedCallback() {
      this.mode = 'ready';
      this.lane = 1;
      this.playerX = lanes[1];
      this.phase='ready';
      this.modeKey=(rstate()?.mode)||'easy';this.best=this.bestFor(this.modeKey);
      this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.innerHTML = `<div class="rr-title"><h2>Rally Rush</h2><button type="button" class="btn alt" data-a="tab" data-v="home">Back to workouts</button></div>
        <p class="rr-help">Ten rallies, two against two. Pass, set, then hit the open lane. One point per good touch.</p>
        <div class="rr-board">
          <div class="rr-hud"><span>Rally <b data-part="number">– / ${ballsPerRound}</b></span><span>Points <b data-part="score">0 / ${maxPoints}</b></span><span>Best <b data-part="best">${this.best} / ${maxPoints}</b></span></div>
          ${court()}
          <div class="rr-meter" hidden aria-hidden="true"><div class="rr-track"><i class="rr-zone"></i><i class="rr-needle"></i></div></div>
          <div class="rr-call" role="status" data-part="call">Move to the pink ring to receive the first ball.</div>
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
        if(this.mode==='between'){this.mode='playing';this.nextBall();this.setControls();this.last=performance.now();this.request=requestAnimationFrame(this.frame);return}
        if(this.mode==='playing') this.pause();
        else if(this.mode==='paused') this.resume();
        else this.start();
      },options);
      this.controls.forEach((button,i)=>button.addEventListener('click',()=>this.move(i),options));
      this.querySelector('.rr-court').addEventListener('click',e=>{
        const rect=e.currentTarget.getBoundingClientRect();
        this.move(Math.min(2,Math.max(0,Math.floor((e.clientX-rect.left)*3/rect.width))));
      },options);
      document.addEventListener('keydown',e=>{
        if(this.mode!=='playing'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
        const key=e.key;
        if((this.phase==='setting'||this.phase==='attacking')&&['ArrowLeft','ArrowUp','ArrowRight'].includes(key)){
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
    bestFor(k){const r=rstate();if(r)return Number(r.best[k])||0;return k==='normal'?readBestLegacy():0}
    pickMode(k,quiet){if(this.mode==='playing'||this.mode==='between'||this.mode==='paused')return;if(!MODES[k])k='easy';this.modeKey=k;
      const r=rstate();if(r&&r.mode!==k){r.mode=k;if(!quiet)app()?.save()}
      this.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-checked',b.dataset.mode===k));
      this.best=this.bestFor(k);this.parts.best.textContent=this.best+' / '+maxPoints;
      this.parts.modenote.textContent=k==='easy'?'Easy: more time, bigger timing windows, no speed-up.':k==='normal'?'Normal: speeds up a little every rally.':'Hard: less time and smaller windows.'}
    start() {
      const D=this.D=MODES[this.modeKey]||MODES.easy;[windowStart,windowEnd]=D.ws;[hitStart,hitEnd]=D.hs;
      this.passes=0;this.sets=0;this.hits=0;this.number=0; this.target=-1; this.lane=1; this.playerX=lanes[1];
      this.showScore();
      this.mode='playing';
      this.nextBall();
      this.setControls();
      this.last=performance.now();
      this.request=requestAnimationFrame(this.frame);
    }
    nextBall() {
      this.number++;
      // Each new ball requires a read and a move after a successful pass.
      const choices=[0,1,2].filter(i=>i!==this.target);
      this.target=choices[Math.floor(Math.random()*choices.length)];
      this.parts.number.textContent=this.number+' / '+ballsPerRound;
      this.phase='incoming'; this.elapsed=0;
      this.parts.open.setAttribute('visibility','hidden');
      this.serverX=this.number%2===1?farX[0]:farX[2];
      this.blockerX=360-this.serverX;
      this.setterX=this.target===0?215:145;
      this.place('server',this.serverX,72,.54);this.place('blocker',this.blockerX,89,.63);
      this.place('setter',this.setterX,139,.82);
      this.parts.hoop.setAttribute('visibility','hidden');
      this.parts.target.setAttribute('visibility','visible');
      this.meter.hidden=true;
      this.duration=this.D.pass-(this.number-1)*85*this.D.ramp;
      this.parts.target.setAttribute('transform',`translate(${lanes[this.target]} 182)`);
      this.setControls();this.message='Pass '+names[this.target].toLowerCase()+'!';speak('Pass '+names[this.target].toLowerCase());
      this.parts.call.textContent=this.message;
      this.draw();
    }
    beginSet(){
      this.phase='setting';this.elapsed=0;this.elapsedWindow=false;
      this.duration=this.D.set-(this.number-1)*55*this.D.ramp;
      this.origin=lanes[this.target];
      const options=[0,1,2].filter(i=>Math.abs(aimX[i]-this.setterX)>48);
      this.aim=options[Math.floor(Math.random()*options.length)];
      this.parts.hoop.setAttribute('transform',`translate(${aimX[this.aim]} 125)`);
      this.parts.hoop.setAttribute('visibility','visible');this.parts.target.setAttribute('visibility','hidden');
      this.meter.hidden=false;
      this.message='Good pass! Set '+names[this.aim].toLowerCase()+' on gold';speak('Set '+names[this.aim].toLowerCase());
      this.parts.call.textContent=this.message;
      this.setControls();this.draw();
    }
    finishSet(choice){
      const fraction=this.elapsed/this.duration;
      this.hit=choice===this.aim&&fraction>=windowStart&&fraction<=windowEnd;
      this.shotX=choice===null?this.origin:aimX[choice];
      this.releaseX=this.ballX;this.releaseY=this.ballY;
      if(this.hit){
        this.sets++;this.showScore();this.beginAttack();return;
      }
      this.message=choice===null?'Ball down':fraction<windowStart?'Too early':fraction>windowEnd?'Too late':'Wrong lane';speak(this.message);
      this.phase='setFlight';this.duration=720;this.elapsed=0;
      this.meter.hidden=true;this.parts.call.textContent=this.message;this.setControls();
    }
    place(part,x,y,scale){
      this.parts[part].setAttribute('transform',`translate(${x} ${y}) scale(${scale})`);
    }
    beginAttack(){
      this.phase='attacking';this.elapsed=0;this.elapsedWindow=false;
      this.duration=this.D.hit-(this.number-1)*47*this.D.ramp;
      this.openLane=Math.floor(Math.random()*names.length);
      const covered=[0,1,2].filter(i=>i!==this.openLane);
      if(this.serverX>this.blockerX)covered.reverse();
      this.covered=covered;
      this.parts.open.setAttribute('visibility','visible');
      this.parts.open.setAttribute('transform',`translate(${farX[this.openLane]} 75)`);
      this.parts.hoop.setAttribute('visibility','hidden');
      this.message='Good set! Hit '+names[this.openLane].toLowerCase()+' on green';speak('Hit '+names[this.openLane].toLowerCase());
      this.parts.call.textContent=this.message;this.setControls();this.draw();
    }
    finishAttack(choice){
      const t=this.elapsed/this.duration;
      const timed=t>=hitStart&&t<=hitEnd;
      this.hit=timed&&choice===this.openLane;
      this.blocked=timed&&choice!==null&&choice!==this.openLane;
      this.defenderIndex=this.covered.indexOf(choice);
      this.releaseX=this.ballX;this.releaseY=this.ballY;
      this.releasePlayerY=this.playerY;
      this.shotX=choice===null?this.releaseX:farX[choice];
      if(this.hit){this.hits++;this.showScore();this.message='Kill! Three-point rally!';speak('Kill!')}
      else if(choice===null)this.message='Ball down';
      else if(this.blocked)this.message='Blocked!';
      else this.message=t<hitStart?'Too early':'Too late';
      if(!this.hit)speak(this.message);
      this.phase='hitFlight';this.elapsed=0;this.duration=820;
      this.meter.hidden=true;this.parts.call.textContent=this.message;this.setControls();
    }
    move(lane) {
      if(this.mode!=='playing')return;
      if(this.phase==='setting'||this.phase==='attacking'){
        this.elapsed+=Math.max(0,performance.now()-this.last);this.last=performance.now();
        this.draw();
        if(this.phase==='setting')this.finishSet(lane);else this.finishAttack(lane);
        return;
      }
      if(this.phase!=='incoming')return;
      this.lane=lane;
      this.controls.forEach((b,i)=>b.setAttribute('aria-pressed',i===lane));
      if(this.reduced)this.playerX=lanes[lane];
    }
    showScore(){
      this.parts.score.textContent=(this.passes+this.sets+this.hits)+' / '+maxPoints;
    }
    setControls() {
      const setting=this.phase==='setting',attacking=this.phase==='attacking';
      this.dataset.state=this.mode;
      this.dataset.touch=attacking?'hit':setting?'set':'pass';
      this.parts.setter.style.setProperty('--rr-pass-arms',setting?'0':'1');
      this.parts.setter.style.setProperty('--rr-set-arms',setting?'1':'0');
      this.parts.athlete.style.setProperty('--rr-pass-arms',attacking?'0':'1');
      this.parts.athlete.style.setProperty('--rr-hit-arms',attacking?'1':'0');
      const from=attacking?hitStart:windowStart,to=attacking?hitEnd:windowEnd;
      this.meter.style.setProperty('--rr-from',from*100+'%');
      this.meter.style.setProperty('--rr-width',(to-from)*100+'%');
      if(this.mode==='done'){
        this.help.textContent='One point per good touch. A perfect game is 30 points.';
      }else if(this.mode==='playing'||this.mode==='between')this.help.textContent='Pass → Set → Hit. Tap a lane button or the court.';
      const action=attacking?'Hit ':setting?'Set ':'';
      this.querySelector('.rr-lanes').setAttribute('aria-label',attacking?'Hit toward lane':setting?'Set toward target':'Receiving lane');
      this.controls.forEach((b,i)=>{
        b.disabled=this.mode!=='playing'||(this.phase!=='incoming'&&!setting&&!attacking);
        b.textContent=action+names[i];
        if(action)b.removeAttribute('aria-pressed');else b.setAttribute('aria-pressed',i===this.lane);
      });
      this.action.textContent={playing:'Pause',paused:'Resume game',done:'Play again',ready:'Start game',between:'Serve next ball'}[this.mode];
    }
    pause() {
      if(this.mode!=='playing')return;
      cancelAnimationFrame(this.request);
      this.mode='paused';this.setControls();this.parts.call.textContent='Game paused';
    }
    resume() {
      this.mode='playing';this.setControls();this.parts.call.textContent=this.message;
      this.last=performance.now();this.request=requestAnimationFrame(this.frame);
    }
    draw() {
      const t=Math.min(1,this.elapsed/this.duration),x=lanes[this.target];
      let bx,by;
      let athleteX=this.playerX,athleteY=184,scale=1;
      if(this.phase==='setting'){
        // Pass travels from the receiver's forearms to the setter's hands.
        const travel=Math.min(1,t/windowStart);
        bx=mix(this.origin,this.setterX,travel);
        by=mix(159,94,travel)-37*Math.sin(Math.PI*travel);
        if(t>windowStart)by+=12*(t-windowStart);
        this.showTiming(t,windowStart,windowEnd,'Set now!');
      }else if(this.phase==='attacking'){
        const approach=Math.min(1,t/hitStart);
        athleteX=mix(this.origin,aimX[this.aim],approach);
        const jump=Math.sin(Math.PI*Math.max(0,(t-.26)/.74));
        athleteY=mix(184,141,approach)-25*jump;scale=mix(1,.87,approach);
        const travel=Math.min(1,t/hitStart);
        bx=mix(this.releaseX,aimX[this.aim]+10,travel);
        by=mix(this.releaseY,65,travel)-34*Math.sin(Math.PI*travel)+Math.max(0,t-hitStart)*25;
        const slide=Math.min(1,t/.42);
        this.place('server',mix(this.serverX,farX[this.covered[0]],slide),72,.54);
        this.place('blocker',mix(this.blockerX,farX[this.covered[1]],slide),89,.63);
        this.showTiming(t,hitStart,hitEnd,'Hit now!');
      }else if(this.phase==='hitFlight'){
        athleteX=aimX[this.aim];athleteY=mix(this.releasePlayerY,141,Math.min(1,t*2));scale=.87;
        bx=mix(this.releaseX,this.shotX,t);
        by=mix(this.releaseY,this.hit||this.blocked?75:144,t)-10*Math.sin(Math.PI*t);
        if(this.blocked){
          const front=this.defenderIndex===1;
          const reach=Math.sin(Math.PI*Math.min(1,t/.95))*7;
          this.place(front?'blocker':'server',this.shotX,(front?89:72)-reach,front ? .63 : .54);
          const contactY=front?65:52;
          const flight=Math.min(1,t/.65);
          bx=mix(this.releaseX,this.shotX,flight);
          by=mix(this.releaseY,contactY,flight)-8*Math.sin(Math.PI*flight)-24*Math.max(0,(t-.65)/.35);
        }
      }else if(this.phase==='setFlight'){
        bx=mix(this.releaseX,this.shotX,t);
        by=mix(this.releaseY,175,t)-28*Math.sin(Math.PI*t);
      }else if(this.phase==='incoming'){
        bx=mix(this.serverX,x,t);by=47+112*t-60*Math.sin(Math.PI*t);
      }else{
        bx=x;by=159+36*t-9*Math.abs(Math.sin(2*Math.PI*t));
      }
      this.place('athlete',athleteX,athleteY,scale);
      this.playerY=athleteY;
      this.ballX=bx;this.ballY=by;
      this.parts.ball.setAttribute('transform',`translate(${bx} ${Math.max(9,by)}) rotate(${this.reduced?0:200*t})`);
    }
    showTiming(t,from,to,cue){
      this.needle.style.left=(100*t)+'%';
      if(t>=from&&t<=to&&!this.elapsedWindow){
        this.elapsedWindow=true;this.message=cue;this.parts.call.textContent=cue;if(this.modeKey!=='hard')speak('Now!');
      }else if(t>to&&this.elapsedWindow){
        this.elapsedWindow=false;this.message='Too late';this.parts.call.textContent=this.message;
      }
    }
    tick(time) {
      if(this.mode!=='playing'||!this.isConnected)return;
      const dt=Math.max(0,time-this.last);this.last=time;this.elapsed+=dt;
      const dx=lanes[this.lane]-this.playerX;
      this.playerX+=Math.sign(dx)*Math.min(Math.abs(dx),dt*1.3);
      this.draw();
      if(this.elapsed>=this.duration){
        if(this.phase==='setting'){
          this.finishSet(null);
        }else if(this.phase==='attacking'){
          this.finishAttack(null);
        }else if(this.phase==='incoming'){
          if(Math.abs(this.playerX-lanes[this.target])<=24){
            this.passes++;this.showScore();this.beginSet();
          }else{
            this.phase='miss';this.duration=740;this.elapsed=0;
            this.message='Ball down';speak('Ball down');this.parts.call.textContent=this.message;this.setControls();
          }
        }else if(this.number===ballsPerRound){
          this.mode='done';
          const score=this.passes+this.sets+this.hits;
          this.message=`Game complete · ${this.passes} passes + ${this.sets} sets + ${this.hits} hits = ${score} points`;
          const r=rstate();
          if(score>this.best){this.best=score;this.message+=' · New best!'}
          if(r){r.best[this.modeKey]=Math.max(Number(r.best[this.modeKey])||0,score);
            r.games.push({at:app().today(),mode:this.modeKey,score});r.games=r.games.slice(-40);app().save()}
          else if(this.modeKey==='normal'){try{localStorage.setItem(bestKey,String(this.best))}catch{}}
          speak(`Game over. ${score} points!`+(this.message.includes('New best')?' New best!':''));
          try{app()?.badges()}catch{}
          this.parts.best.textContent=this.best+' / '+maxPoints;
          this.parts.call.textContent=this.message;this.setControls();return;
        }else{this.mode='between';this.setControls();this.parts.call.textContent=this.message+' · Tap Serve when ready';return}
      }
      this.request=requestAnimationFrame(this.frame);
    }
  }
  customElements.define('rally-rush',RallyRush);
})();
