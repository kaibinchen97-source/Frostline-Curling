const rink=document.querySelector('canvas');
const view=new RinkRenderer(rink);
let game=new Match();
let drag=null;
let frame;
let brushInput=null;
let aiDelay=0;
let aiClock=0;
let paused=false;

function refresh(message=hint,aimOnly=false){
  showControls(game,message,aimOnly);
  view.draw(game);
}

function startTurn(message=hint){
  if(game.ready && game.computer){
    game.plan=SkipAI.choose(game);
    const plan=game.plan;
    game.aim(plan.power,plan.offset,plan.spin);
    aiDelay=1050;
    aiClock=performance.now();
    frame=requestAnimationFrame(waitForAI);
    refresh((message===hint?'':message+'　·　')+'蓝湾 AI 准备'+plan.kind);
  }else refresh(message);
}
function waitForAI(time){
  if(paused || !game.ready || !game.computer) return;
  aiDelay-=Math.max(0,time-aiClock);
  aiClock=time;
  if(aiDelay<=0) launch(true);
  else frame=requestAnimationFrame(waitForAI);
}
function restart(vsAI=game.vsAI,hammer=game.initialHammer,level=game.level){
  cancelAnimationFrame(frame);
  stopSweep();
  drag=null;
  game=new Match(vsAI,hammer,level);
  startTurn();
}

function animate(time){
  if(paused || !game.flight) return;
  const couldSweep=game.canSweep;
  const held=game.brush.held;
  const result=game.advance(time);
  if(couldSweep && !game.canSweep){
    stopSweep();
  }
  if(result){
    brushInput=null;
    startTurn(result+(game.playable?'　·　轮到'+teamName(game.team)+'投壶':''));
    return;
  }
  if(held!==game.brush.held) showFlight(game);
  view.draw(game);
  frame=requestAnimationFrame(animate);
}

function launch(cpu=false){
  if(paused || !game.ready || game.computer!==cpu) return;
  game.release(performance.now());
  refresh();
  frame=requestAnimationFrame(animate);
}

function startSweep(input){
  if(paused || game.computer || !game.canSweep || brushInput!==null) return;
  brushInput=input;
  game.brush.held=true;
  showFlight(game);
}
function stopSweep(){
  brushInput=null;
  if(game.computer) return;
  game.brush.held=false;
  if(game.flight) showFlight(game);
}
function pressBrush(e){
  if(paused || game.computer || e.button!==0 || !game.canSweep || brushInput!==null) return;
  e.preventDefault();
  e.currentTarget.setPointerCapture(e.pointerId);
  startSweep(e.pointerId);
}
byId('sweep').addEventListener('pointerdown',pressBrush);
for(const name of ['pointerup','pointercancel','lostpointercapture']){
  window.addEventListener(name,e=>{
    if(brushInput===e.pointerId) stopSweep();
  });
}
window.addEventListener('keyup',e=>{
  if(e.code==='Space' && brushInput==='keyboard') stopSweep();
});
window.addEventListener('blur',stopSweep);

function pointerPosition(e){
  const rect=rink.getBoundingClientRect();
  return [(e.clientX-rect.left)*Sheet.width/rect.width,(e.clientY-rect.top)*Sheet.height/rect.height];
}
function track(e){
  if(e.pointerId!==drag?.id) return;
  game.positionPointer(...pointerPosition(e));
  const mark=game.guide;
  const text=mark.hit?'预计碰撞':mark.out?'预计出界':mark.short?'力度不足':'松开投壶';
  refresh(text+'　·　虚线为不刷冰路径　·　Esc 取消',true);
}
function cancelAim(){
  if(!drag) return;
  const {power,offset,id}=drag;
  drag=null;
  if(rink.hasPointerCapture(id)) rink.releasePointerCapture(id);
  game.aim(power,offset);
  refresh();
}
rink.addEventListener('pointerdown',e=>{
  if(game.flight) return pressBrush(e);
  if(paused || e.button!==0 || drag || !game.playable) return;
  const [x,y]=pointerPosition(e);
  if(x<22 || x>1178 || y<Sheet.top || y>Sheet.bottom) return;
  drag={id:e.pointerId,power:game.power,offset:game.offset};
  rink.setPointerCapture(e.pointerId);
  track(e);
});
rink.addEventListener('pointermove',track);
rink.addEventListener('pointerup',e=>{
  if(e.pointerId!==drag?.id || e.button!==0) return;
  const [x,y]=pointerPosition(e);
  if(x<22 || x>1178 || y<Sheet.top || y>Sheet.bottom) return cancelAim();
  track(e);
  drag=null;
  launch();
});
rink.addEventListener('pointercancel',cancelAim);
rink.addEventListener('lostpointercapture',cancelAim);
window.addEventListener('blur',cancelAim);
function adjust(power,offset){
  if(!game.playable) return;
  game.aim(game.power+power,game.offset+offset);
  refresh(hint,true);
}
byId('power').oninput=e=>{game.aim(Number(e.target.value),game.offset);refresh(hint,true)};
byId('up').onclick=()=>adjust(0,-2);
byId('down').onclick=()=>adjust(0,2);
function setSpin(spin){
  if(!game.playable || drag) return;
  game.aim(game.power,game.offset,spin);
  refresh(['逆时针向上弯','直线投掷','顺时针向下弯'][spin+1]+'　·　虚线预估不刷冰路径');
}
for(const button of document.querySelectorAll('[data-spin]')){
  button.onclick=()=>setSpin(Number(button.dataset.spin));
}
byId('throw').onclick=()=>launch();
byId('continue').onclick=()=>{
  if(game.winner) return restart();
  if(game.fault) game.retry();
  else if(game.done) game.nextEnd();
  else return;
  startTurn();
};
function suspend(kind){
  if(paused || (kind==='pause' && (game.done || game.fault))) return;
  paused=true;
  cancelAim();
  stopSweep();
  cancelAnimationFrame(frame);
  openPanel(kind,game,(confirm,value)=>{
    paused=false;
    if(value==='exit') return suspend('mode');
    if(confirm && kind==='mode'){
      const mode=byId('players').value;
      return restart(mode!=='local',byId('firstHammer').value,mode);
    }
    if(confirm && kind==='reset') return restart();
    if(game.flight){
      game.lastTime=performance.now();
      frame=requestAnimationFrame(animate);
    }else if(game.ready && game.computer){
      aiClock=performance.now();
      frame=requestAnimationFrame(waitForAI);
    }
  });
}
for(const kind of ['help','mode','reset','pause']) byId(kind).onclick=()=>suspend(kind);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && (game.flight || game.computer)) suspend('pause');
});
window.addEventListener('keydown',e=>{
  const panel=document.querySelector('dialog');
  if(panel.open){
    if(!e.repeat && ((e.code==='KeyP' && panel.dataset.kind==='pause') ||
      (e.code==='KeyH' && panel.dataset.kind==='help'))){
      e.preventDefault();
      panel.close('cancel');
    }
    return;
  }
  // Closing a dialog restores focus to its launcher. Space belongs to the
  // delivery controls and must not reactivate that button during AI play.
  if(e.code==='Space' && (game.computer || paused || drag || e.repeat)) e.preventDefault();
  if(paused || e.ctrlKey || e.metaKey || e.altKey) return;
  if(!e.repeat && e.code==='KeyH') return suspend('help');
  if(!e.repeat && e.code==='KeyR') return suspend('reset');
  if(e.key==='Escape' && drag) return cancelAim();
  if(e.key==='Escape' || e.code==='KeyP'){
    e.preventDefault();
    if(!e.repeat) suspend('pause');
    return;
  }
  if(game.computer) return;
  if(e.code==='Space' && game.flight){
    e.preventDefault();
    if(!e.repeat) startSweep('keyboard');
    return;
  }
  if(!game.playable || drag) return;
  const spinKey=['KeyQ','KeyW','KeyE'].indexOf(e.code);
  if(spinKey!==-1) return setSpin(spinKey-1);
  const moves={ArrowUp:[0,-2],ArrowDown:[0,2],ArrowLeft:[-.5,0],ArrowRight:[.5,0]};
  if(Object.hasOwn(moves,e.key)){
    e.preventDefault();
    adjust(...moves[e.key]);
  } else if(e.code==='Space' && !e.repeat){
    e.preventDefault();
    launch();
  }
});
startTurn();
