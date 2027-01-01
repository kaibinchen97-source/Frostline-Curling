class Practice {
  constructor(){
    this.hammer='blue';
    this.delivered=0;
    this.stones=[];
    this.flight=null;
    this.brush=new Sweeping();
    this.spin=0;
    this.aim(82,0);
  }
  get team(){ return this.delivered%2 ? this.hammer : Scoring.opponent(this.hammer) }
  get number(){ return Math.floor(this.delivered/2)+1 }
  get done(){ return this.delivered===16 }
  get ready(){ return !this.flight && !this.done && !this.fault }
  get canSweep(){
    const s=this.flight;
    return !!s && !s.out && !s.hit && (s.vx!==0 || s.vy!==0);
  }
  aim(power,offset,spin=this.spin){
    if(!this.ready) return;
    this.power=Math.max(1,Math.min(100,power));
    this.offset=Math.max(-150,Math.min(150,offset));
    this.spin=Math.sign(spin);
    this.guide=this.predict();
  }
  positionPointer(x,y){
    this.aim((x-Sheet.start)*100/Sheet.range,y-Sheet.mid);
  }
  newStone(){
    return IcePhysics.launch(this.power,this.offset,this.spin,this.team,this.number);
  }
  // Project to first touch if no more brushing is applied. During rookie
  // play, include the brief falloff after lifting the current brush.
  predict(current=null){
    const s=current?{...current}:this.newStone();
    const brush=new Sweeping();
    if(current) brush.strength=this.brush.strength;
    const rest=this.stones.filter(other=>other!==current);
    const preview=new IcePhysics([...rest.map(other=>({...other})),s]);
    const path=[{x:s.x,y:s.y}];
    let tick=0;
    while(preview.moving && !s.hit){
      preview.tick(s,brush.update(true,IcePhysics.step));
      if(++tick%6===0) path.push({x:s.x,y:s.y});
    }
    const hit=preview.contacts.find(c=>c.first===s || c.second===s);
    const end=hit ? (hit.first===s ? {x:hit.ax,y:hit.ay} : {x:hit.bx,y:hit.by}) : {x:s.x,y:s.y};
    path.push(end);
    return {path,end,hit:!!hit,out:s.out,short:!hit && end.x-Sheet.radius<=Sheet.hogEdge};
  }
  release(now){
    if(!this.ready) return;
    this.before=this.stones.map(s=>({...s}));
    this.flight=this.newStone();
    this.stones.push(this.flight);
    this.world=new IcePhysics(this.stones);
    this.brush=new Sweeping();
    this.impacts=[];
    this.traces=new Map();
    this.lastTime=now;
    this.remainder=0;
    this.hits=0;
    this.assist=null;
  }
  step(){
    const dt=IcePhysics.step;
    if(this.plan) this.brush.held=this.world.time<this.plan.sweepUntil;
    const amount=this.brush.update(this.canSweep,dt);
    this.world.tick(this.flight,amount);
    const now=this.world.time;
    if(!this.canSweep) this.brush.update(false,0);
    this.brush.record(this.flight,now);
    if(this.level==='rookie' && !this.computer && this.canSweep && this.world.ticks%8===1){
      this.assist=this.predict(this.flight);
    }
    for(const c of this.world.contacts){
      if(c.normal>1) this.hits++;
      if(c.normal>6) this.impacts.push(c);
    }
    while(this.impacts.length && now-this.impacts[0].time>.36) this.impacts.shift();
    for(const s of this.stones){
      const points=this.traces.get(s) || [];
      if(!s.out && (s.vx || s.vy)) points.push({x:s.x,y:s.y,time:now});
      while(points.length && now-points[0].time>.32) points.shift();
      if(points.length) this.traces.set(s,points);
      else this.traces.delete(s);
    }
  }
  advance(now){
    if(!this.flight) return;
    // Cap catch-up work after a suspended tab. No variable-size physics steps.
    this.remainder+=Math.max(0,Math.min(0.25,(now-this.lastTime)/1000));
    this.lastTime=Math.max(now,this.lastTime);
    while(this.remainder+1e-12>=IcePhysics.step){
      this.remainder-=IcePhysics.step;
      this.step();
      if(!this.world.moving || this.world.limitHits) return this.finish();
    }
  }
  finish(){
    const s=this.flight;
    this.flight=null;
    this.plan=null;
    if(this.world.timedOut || this.world.limitHits){
      this.stones=this.before;
      this.fault=this.world.timedOut?'模拟超时':'碰撞计算达到上限';
      return this.fault+'，本投不计，已恢复原位。请重投。';
    }
    const {stones,foul,knocked}=Scoring.adjudicate(this.before,this.stones,s,this.delivered);
    this.stones=stones;
    this.foul=foul;
    this.delivered++;
    this.aim(82,0,0);
    let result;
    if(foul) result='自由防守区犯规，本壶移除，其余壶复位';
    else if(Scoring.outside(s)) result='投出壶出界';
    else if(Scoring.short(s)) result='未完全越过前掷线，已移除';
    else if(this.hits) result='碰撞后停稳';
    else result=Scoring.inHouse(s)
      ? '冰壶停在大本营内' : '冰壶留在冰道上';
    if(knocked) result+='，击出 '+knocked+' 壶';
    return result;
  }
}

class Match extends Practice {
  constructor(vsAI=true,initialHammer='blue',level='standard'){
    super();
    this.vsAI=vsAI;
    this.level=level;
    this.hammer=this.initialHammer=initialHammer;
    this.end=1;
    this.total={red:0,blue:0};
    this.history=[];
    this.winner=null;
    this.fault=null;
    this.plan=null;
  }
  get computer(){ return this.vsAI && this.team==='blue' && !this.done }
  get playable(){ return this.ready && !this.computer }
  remaining(team){
    return 8-Math.floor((this.delivered+(team===this.hammer?0:1))/2);
  }
  finish(){
    const message=super.finish();
    if(!this.done || this.fault) return message;
    const {team,points,tied}=Scoring.measure(this.stones);
    if(team) this.total[team]+=points;
    this.nextHammer=team ? Scoring.opponent(team) : this.hammer;
    this.history.push({end:this.end,team,points,tied,hammer:this.hammer,nextHammer:this.nextHammer});
    if(this.end>=8 && this.total.red!==this.total.blue){
      this.winner=this.total.red>this.total.blue?'red':'blue';
    }
    return message;
  }
  nextEnd(){
    if(!this.done || this.winner) return;
    this.end++;
    this.hammer=this.nextHammer;
    this.delivered=0;
    this.stones=[];
    this.foul=false;
    this.aim(82,0,0);
  }
  retry(){
    if(!this.fault) return;
    this.fault=null;
    this.aim(82,0,0);
  }
}
