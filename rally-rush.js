// Three receiving lanes use the same coordinates for drawing and scoring.
(() => {
  const names = ['Left', 'Center', 'Right'];
  const lanes = [82, 180, 278];
  const ballsPerRound = 10;
  const bestKey = 'genesis-rally-rush-best';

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
          <path d="M-7-36l-5 9 11 3m8-12 5 9-11 3" fill="none" stroke="#c18563" stroke-width="4"/>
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
      this.best = 0;
      try { this.best = Math.min(10, Math.max(0, Number(localStorage.getItem(bestKey)) || 0)); } catch {}
      this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.innerHTML = `<div class="rr-title"><h2>Rally Rush</h2><button type="button" class="btn alt" data-a="tab" data-v="home">Back to workouts</button></div>
        <p class="rr-help">Move onto the pink ring before the ball lands. Pass as many of the 10 balls as you can.</p>
        <div class="rr-board">
          <div class="rr-hud"><span>Ball <b data-part="number">– / 10</b></span><span>Passes <b data-part="score">0</b></span><span>Best <b data-part="best">${this.best} / 10</b></span></div>
          ${court()}
          <div class="rr-call" role="status" data-part="call">Choose Start round when you’re ready.</div>
        </div>
        <div class="rr-lanes" role="group" aria-label="Receiving lane">${names.map((name,i)=>`<button type="button" data-lane="${i}" disabled aria-pressed="${i===1}">${name}</button>`).join('')}</div>
        <button type="button" class="btn sun rr-action">Start round</button>`;
      this.parts = Object.fromEntries([...this.querySelectorAll('[data-part]')].map(el=>[el.dataset.part,el]));
      this.controls = [...this.querySelectorAll('[data-lane]')];
      this.action = this.querySelector('.rr-action');
      this.events = new AbortController();
      const options = {signal:this.events.signal};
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
        if(this.mode!=='playing'||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
        const key=e.key;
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
      this.phase='incoming'; this.elapsed=0;
      this.duration=1850-(this.number-1)*85;
      this.parts.number.textContent=this.number+' / '+ballsPerRound;
      this.parts.target.setAttribute('transform',`translate(${lanes[this.target]} 182)`);
      this.message='Incoming · '+names[this.target];
      this.parts.call.textContent=this.message;
      this.draw();
    }
    move(lane) {
      if(this.mode!=='playing')return;
      this.lane=lane;
      this.controls.forEach((b,i)=>b.setAttribute('aria-pressed',i===lane));
      if(this.reduced)this.playerX=lanes[lane];
    }
    setControls() {
      this.controls.forEach((b,i)=>{b.disabled=this.mode!=='playing';b.setAttribute('aria-pressed',i===this.lane)});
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
      if(this.phase==='incoming'){
        bx=180+(x-180)*t;by=48+111*t-60*Math.sin(Math.PI*t);
      }else if(this.hit){
        bx=x+(180-x)*t;by=159-111*t-62*Math.sin(Math.PI*t);
      }else{
        bx=x;by=159+36*t-9*Math.abs(Math.sin(2*Math.PI*t));
      }
      this.parts.athlete.setAttribute('transform',`translate(${this.playerX} 184)`);
      this.parts.ball.setAttribute('transform',`translate(${bx} ${Math.max(9,by)}) rotate(${this.reduced?0:200*t})`);
    }
    tick(time) {
      if(this.mode!=='playing'||!this.isConnected)return;
      const dt=Math.max(0,time-this.last);this.last=time;this.elapsed+=dt;
      const dx=lanes[this.lane]-this.playerX;
      this.playerX+=Math.sign(dx)*Math.min(Math.abs(dx),dt*1.3);
      this.draw();
      if(this.elapsed>=this.duration){
        if(this.phase==='incoming'){
          this.hit=Math.abs(this.playerX-lanes[this.target])<=24;
          if(this.hit)this.parts.score.textContent=++this.score;
          this.phase='return';this.duration=740;this.elapsed=0;
          this.message=this.hit?'Good pass!':'Ball down';
          this.parts.call.textContent=this.message;
        }else if(this.number===ballsPerRound){
          this.mode='done';
          this.message='Round complete · '+this.score+' of 10 passed';
          if(this.score>this.best){
            this.best=this.score;this.message+=' · New best!';
            try{localStorage.setItem(bestKey,String(this.best))}catch{}
            this.parts.best.textContent=this.best+' / 10';
          }
          this.parts.call.textContent=this.message;this.setControls();return;
        }else this.nextBall();
      }
      this.request=requestAnimationFrame(this.frame);
    }
  }
  customElements.define('rally-rush',RallyRush);
})();
