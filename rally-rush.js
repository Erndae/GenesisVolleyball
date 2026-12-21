// Three receiving lanes use the same coordinates for drawing and scoring.
(() => {
  const names = ['Left', 'Center', 'Right'];
  const lanes = [82, 180, 278];
  const ballsPerRound = 10;
  const bestKey = 'genesis-rally-rush-best';

  const games = {
    pass: {name:'Pass Rush', unit:'Passes', result:'passed', cue:'Move to the pink ring.', help:'Move onto the pink ring before the ball lands. Pass as many of the 10 balls as you can.'},
    set: {name:'Target Sets', unit:'Sets', result:'on target', cue:'Tap the target lane when the bar reaches gold.', help:'Watch the timing bar. When it reaches the gold zone, tap the lane with the gold target to set the ball.'},
    combo: {name:'Pass + Set', unit:'Rallies', result:'completed', cue:'Pass on pink, then aim and set on gold.', help:'Move to the pink ring to pass. Then tap the gold target’s lane when the timing bar reaches gold. Both touches earn one point.'}
  };
  const aimX = [102,180,258];
  const windowStart = 0.60, windowEnd = 0.90;
  const recordKey = game=>game==='pass'?bestKey:bestKey+'-'+game;
  function readBest(game){
    try{return Math.min(ballsPerRound,Math.max(0,Number(localStorage.getItem(recordKey(game)))||0))}
    catch{return 0}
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
          <path d="M-7-39q7-4 14 0l2 16H-9z" fill="#157b78"/>
          <path d="M-7-34l14 5" stroke="#ff95b2" stroke-width="3"/>
          <path opacity="var(--rr-pass-arms,1)" d="M-7-36l-5 9 11 3m8-12 5 9-11 3" fill="none" stroke="#c18563" stroke-width="4"/>
          <path opacity="var(--rr-set-arms,0)" d="M-7-36l-6-9 7-10m13 19 6-9-7-10" fill="none" stroke="#c18563" stroke-width="4"/>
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
      <use href="#rr-athlete" transform="translate(180 85) scale(.5)"/>
      <rect x="42" y="66" width="276" height="23" fill="url(#rr-net)"/>
      <path d="M41 64v48m278-48v48" stroke="#294851" stroke-width="5"/><path d="M42 66h276" stroke="#fcf7e7" stroke-width="3"/>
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
      this.game='pass';
      this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.innerHTML = `<div class="rr-title"><h2>Rally Rush</h2><button type="button" class="btn alt" data-a="tab" data-v="home">Back to workouts</button></div>
        <div class="rr-games" role="group" aria-label="Game mode">${Object.entries(games).map(([key,game])=>`<button type="button" data-game="${key}">${game.name}</button>`).join('')}</div>
        <p class="rr-help"></p>
        <div class="rr-board">
          <div class="rr-hud"><span>Ball <b data-part="number">– / 10</b></span><span><span data-part="unit">Passes</span> <b data-part="score">0</b></span><span>Best <b data-part="best">0 / 10</b></span></div>
          ${court()}
          <div class="rr-meter" hidden aria-hidden="true"><div class="rr-track"><i class="rr-zone"></i><i class="rr-needle"></i></div></div>
          <div class="rr-call" role="status" data-part="call">Choose Start round when you’re ready.</div>
        </div>
        <div class="rr-lanes" role="group" aria-label="Receiving lane">${names.map((name,i)=>`<button type="button" data-lane="${i}" disabled aria-pressed="${i===1}">${name}</button>`).join('')}</div>
        <button type="button" class="btn sun rr-action">Start round</button>`;
      this.parts = Object.fromEntries([...this.querySelectorAll('[data-part]')].map(el=>[el.dataset.part,el]));
      this.controls = [...this.querySelectorAll('[data-lane]')];
      this.action = this.querySelector('.rr-action');
      this.events = new AbortController();
      const options = {signal:this.events.signal};
      this.gameMenu=this.querySelector('.rr-games');
      this.help=this.querySelector('.rr-help');
      this.meter=this.querySelector('.rr-meter');
      this.needle=this.querySelector('.rr-needle');
      this.meter.style.setProperty('--rr-from',windowStart*100+'%');
      this.meter.style.setProperty('--rr-width',(windowEnd-windowStart)*100+'%');
      this.gameMenu.addEventListener('click',e=>{
        const button=e.target.closest('[data-game]');
        if(button)this.chooseGame(button.dataset.game);
      },options);
      this.chooseGame('pass');
      this.action.addEventListener('click',()=>{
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
        if(this.phase==='setting'&&['ArrowLeft','ArrowUp','ArrowRight'].includes(key)){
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
    chooseGame(game) {
      if(this.mode==='playing'||this.mode==='paused')return;
      this.game=game;this.mode='ready';this.lane=1;this.playerX=lanes[1];this.phase='ready';
      this.best=readBest(game);
      this.gameMenu.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.game===game));
      this.help.textContent=games[game].help;
      this.parts.unit.textContent=games[game].unit;
      this.parts.number.textContent='– / 10';this.parts.score.textContent='0';
      this.parts.best.textContent=this.best+' / 10';
      this.parts.call.textContent='Choose Start round when you’re ready.';
      this.parts.athlete.setAttribute('transform','translate(180 184)');
      this.parts.ball.setAttribute('transform','translate(180 47)');
      this.parts.target.setAttribute('transform','translate(180 182)');
      this.parts.target.setAttribute('visibility',game==='set'?'hidden':'visible');
      this.parts.hoop.setAttribute('visibility','hidden');
      this.meter.hidden=true;
      this.setControls();
    }
    start() {
      this.score=0; this.number=0; this.target=-1; this.lane=1; this.playerX=lanes[1];
      this.parts.score.textContent='0';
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
      if(this.game==='set'){this.beginSet();return}
      this.phase='incoming'; this.elapsed=0;
      this.parts.hoop.setAttribute('visibility','hidden');
      this.parts.target.setAttribute('visibility','visible');
      this.meter.hidden=true;
      this.duration=1850-(this.number-1)*85;
      this.parts.target.setAttribute('transform',`translate(${lanes[this.target]} 182)`);
      this.setControls();this.message='Incoming · '+names[this.target];
      this.parts.call.textContent=this.message;
      this.draw();
    }
    beginSet(){
      this.phase='setting';this.elapsed=0;this.elapsedWindow=false;
      this.duration=2000-(this.number-1)*55;
      this.origin=this.game==='combo'?lanes[this.target]:lanes[1];
      this.aim=Math.floor(Math.random()*names.length);
      this.parts.hoop.setAttribute('transform',`translate(${aimX[this.aim]} 86)`);
      this.parts.hoop.setAttribute('visibility','visible');this.parts.target.setAttribute('visibility','hidden');
      this.meter.hidden=false;
      this.message=(this.game==='combo'?'Pass up! ':'')+'Aim '+names[this.aim]+' · Wait for gold';
      this.parts.call.textContent=this.message;
      this.setControls();this.draw();
    }
    finishSet(choice){
      const fraction=this.elapsed/this.duration;
      this.hit=choice===this.aim&&fraction>=windowStart&&fraction<=windowEnd;
      this.shotX=choice===null?this.origin:aimX[choice];
      this.releaseX=this.ballX;this.releaseY=this.ballY;
      if(choice===null)this.message='Ball down';
      else if(fraction<windowStart)this.message='Too early';
      else if(fraction>windowEnd)this.message='Too late';
      else if(choice!==this.aim)this.message='Wide of the target';
      else this.message=this.game==='combo'?'Two touches · Rally complete!':'On target!';
      if(this.hit)this.parts.score.textContent=++this.score;
      this.phase='setFlight';this.duration=720;this.elapsed=0;
      this.meter.hidden=true;this.parts.call.textContent=this.message;this.setControls();
    }
    move(lane) {
      if(this.mode!=='playing')return;
      if(this.phase==='setting'){
        this.elapsed+=Math.max(0,performance.now()-this.last);this.last=performance.now();
        this.draw();this.finishSet(lane);return;
      }
      if(this.phase!=='incoming'&&this.game!=='pass')return;
      this.lane=lane;
      this.controls.forEach((b,i)=>b.setAttribute('aria-pressed',i===lane));
      if(this.reduced)this.playerX=lanes[lane];
    }
    setControls() {
      const setting=this.phase==='setting';
      this.dataset.state=this.mode;
      this.parts.athlete.style.setProperty('--rr-pass-arms',setting?'0':'1');
      this.parts.athlete.style.setProperty('--rr-set-arms',setting?'1':'0');
      this.gameMenu.hidden=this.mode==='playing'||this.mode==='paused';
      this.help.textContent=this.gameMenu.hidden?games[this.game].cue:games[this.game].help;
      this.querySelector('.rr-title h2').textContent=this.gameMenu.hidden?games[this.game].name:'Rally Rush';
      this.querySelector('.rr-lanes').setAttribute('aria-label',setting?'Set toward target':'Receiving lane');
      this.controls.forEach((b,i)=>{
        b.disabled=this.mode!=='playing'||this.phase==='setFlight'||(this.game==='combo'&&this.phase==='return');
        b.textContent=(setting?'Set ':'')+names[i];
        if(setting)b.removeAttribute('aria-pressed');else b.setAttribute('aria-pressed',i===this.lane);
      });
      this.action.textContent={playing:'Pause',paused:'Resume round',done:'Play again',ready:'Start round'}[this.mode];
    }
    pause() {
      if(this.mode!=='playing')return;
      cancelAnimationFrame(this.request);
      this.mode='paused';this.setControls();this.parts.call.textContent='Round paused';
    }
    resume() {
      this.mode='playing';this.setControls();this.parts.call.textContent=this.message;
      this.last=performance.now();this.request=requestAnimationFrame(this.frame);
    }
    draw() {
      const t=Math.min(1,this.elapsed/this.duration),x=lanes[this.target];
      let bx,by;
      if(this.phase==='setting'){
        const startX=this.game==='combo'?this.origin:180+((this.number%2)?-70:70);
        bx=startX+(this.origin-startX)*t;
        by=(this.game==='combo'?159:136)*(1-t)+176*t-44*Math.sin(Math.PI*t);
        this.needle.style.left=(100*t)+'%';
        if(t>=windowStart&&t<=windowEnd&&!this.elapsedWindow){
          this.elapsedWindow=true;this.message='Set now · '+names[this.aim];this.parts.call.textContent=this.message;
        }else if(t>windowEnd&&this.elapsedWindow){
          this.elapsedWindow=false;this.message='Window closed';this.parts.call.textContent=this.message;
        }
      }else if(this.phase==='setFlight'){
        bx=this.releaseX+(this.shotX-this.releaseX)*t;
        by=this.releaseY+((this.hit?86:175)-this.releaseY)*t-(this.shotX===this.origin&&!this.hit?0:66)*Math.sin(Math.PI*t);
      }else if(this.phase==='incoming'){
        bx=180+(x-180)*t;by=48+111*t-60*Math.sin(Math.PI*t);
      }else if(this.hit){
        bx=x+(180-x)*t;by=159-111*t-62*Math.sin(Math.PI*t);
      }else{
        bx=x;by=159+36*t-9*Math.abs(Math.sin(2*Math.PI*t));
      }
      this.parts.athlete.setAttribute('transform',`translate(${this.playerX} 184)`);
      this.ballX=bx;this.ballY=by;
      this.parts.ball.setAttribute('transform',`translate(${bx} ${Math.max(9,by)}) rotate(${this.reduced?0:200*t})`);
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
        }else if(this.phase==='incoming'){
          this.hit=Math.abs(this.playerX-lanes[this.target])<=24;
          if(this.hit&&this.game==='combo'){
            this.beginSet();this.request=requestAnimationFrame(this.frame);return;
          }
          if(this.hit)this.parts.score.textContent=++this.score;
          this.phase='return';this.duration=740;this.elapsed=0;
          this.setControls();this.message=this.hit?'Good pass!':'Ball down';
          this.parts.call.textContent=this.message;
        }else if(this.number===ballsPerRound){
          this.mode='done';
          this.message='Round complete · '+this.score+' of 10 '+games[this.game].result;
          this.best=Math.max(this.best,readBest(this.game));
          if(this.score>this.best){
            this.best=this.score;this.message+=' · New best!';
            try{localStorage.setItem(recordKey(this.game),String(this.best))}catch{}
          }
          this.parts.best.textContent=this.best+' / 10';
          this.parts.call.textContent=this.message;this.setControls();return;
        }else this.nextBall();
      }
      this.request=requestAnimationFrame(this.frame);
    }
  }
  customElements.define('rally-rush',RallyRush);
})();
