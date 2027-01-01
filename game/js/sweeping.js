// Input is sampled on physics ticks. Raising and lowering the brush takes
// time, so a short click never grants a full-strength sweep.
class Sweeping {
  constructor(){
    this.held=false;
    this.strength=0;
    this.phase=0;
    this.trail=[];
  }
  update(enabled,dt){
    if(!enabled){
      this.held=false;
      this.strength=0;
    } else {
      this.strength=Math.min(1,Math.max(0,this.strength+dt*(this.held?7:-10)));
    }
    this.phase+=dt*22*this.strength;
    return this.strength;
  }
  record(s,time){
    const speed=Math.hypot(s.vx,s.vy);
    if(this.strength>0 && speed>0 && !s.out && !s.hit){
      const x=s.x+32*s.vx/speed, y=s.y+32*s.vy/speed;
      const previous=this.trail.at(-1);
      if(!previous || Math.hypot(x-previous.x,y-previous.y)>2){
        this.trail.push({x,y,time,phase:this.phase,strength:this.strength,
          angle:Math.atan2(s.vy,s.vx)});
      }
    }
    while(this.trail.length && time-this.trail[0].time>1.35) this.trail.shift();
  }
}
