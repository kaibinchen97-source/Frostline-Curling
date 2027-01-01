// Sheet units, seconds and radians. The screen's positive y points down.
// Stones have unit mass and the inertia of a uniform disc.
const Sheet = Object.freeze({
  width:1200, height:372, mid:186, top:36, bottom:336,
  start:67, home:202, target:998, house:120, hog:763, radius:16,
  get hogEdge(){ return this.hog+4 }, // playing-end edge of the 8-unit stripe
  get range(){ return (this.target-this.start)/0.82 }
});

class IcePhysics {
  static step=1/120;
  static maxTime=12;
  static drag=168;
  static rotation=5.2;
  static restitution=0.92;
  static diameter=2*Sheet.radius;

  static stone(x,y,team,number){
    return {x,y,team,number,vx:0,vy:0,angle:0,omega:0,out:false,hit:false};
  }

  static launch(power,offset,spin,team,number){
    const stone=this.stone(Sheet.start,Sheet.mid,team,number);
    const dx=power*Sheet.range/100;
    const distance=Math.hypot(dx,offset);
    // v² = 2 a d keeps the original power scale calibrated to straight draws.
    const rate=Math.sqrt(2*this.drag/distance);
    stone.vx=dx*rate;
    stone.vy=offset*rate;
    stone.omega=spin*this.rotation;
    return stone;
  }

  constructor(stones){
    this.stones=stones;
    this.time=0;
    this.contacts=[];
    this.limitHits=0;
    this.ticks=0;
    this.timedOut=false;
  }
  get moving(){
    return this.stones.some(s=>!s.out && (s.vx!==0 || s.vy!==0));
  }

  // Split the drag/turn around each drift. Curl changes heading only.
  // The turn becomes more visible as the stone slows down.
  decelerate(s,brush){
    const speed=Math.hypot(s.vx,s.vy);
    if(!speed){
      s.omega=0;
      return;
    }
    const dt=IcePhysics.step/2;
    const next=speed-IcePhysics.drag*dt*(1-0.17*brush);
    if(next<=0){
      s.vx=s.vy=s.omega=0;
      return;
    }
    const turn=dt*0.21*(s.omega/IcePhysics.rotation)*(1-0.68*brush)/
      (1+(speed/265)**2);
    const cos=Math.cos(turn)*next/speed, sin=Math.sin(turn)*next/speed;
    const vx=s.vx*cos-s.vy*sin;
    s.vy=s.vy*cos+s.vx*sin;
    s.vx=vx;
    s.angle+=s.omega*dt;
    s.omega*=Math.exp(-0.30*dt);
  }

  // Solve |relative position + t * relative velocity|² = diameter².
  // The smaller root is written as a quotient to retain near-contact accuracy.
  static timeOfImpact(a,b,remaining){
    const x=b.x-a.x, y=b.y-a.y;
    const u=b.vx-a.vx, v=b.vy-a.vy;
    if(Math.abs(x)>this.diameter+Math.abs(u)*remaining ||
       Math.abs(y)>this.diameter+Math.abs(v)*remaining) return Infinity;
    const approach=-(x*u+y*v);
    if(approach<=1e-7) return Infinity;
    const gap=x*x+y*y-this.diameter**2;
    if(gap<=0) return 0;
    const disc=approach*approach-(u*u+v*v)*gap;
    if(disc<=0) return Infinity;
    const t=gap/(approach+Math.sqrt(disc));
    return t<=remaining ? t : Infinity;
  }

  // Side contact is out. The back line is crossed only by the whole stone.
  static exitTime(s){
    const r=Sheet.radius, high=Sheet.top+r, low=Sheet.bottom-r;
    const back=Sheet.target+Sheet.house+r;
    if(s.y<=high || s.y>=low || s.x>back || s.x<r) return 0;
    const along=s.vx>0 ? (back-s.x)/s.vx : s.vx<0 ? (r-s.x)/s.vx : Infinity;
    const across=s.vy>0 ? (low-s.y)/s.vy : s.vy<0 ? (high-s.y)/s.vy : Infinity;
    return Math.min(along,across);
  }

  nextEvent(remaining){
    let first=null, time=remaining;
    for(let i=0;i<this.stones.length;i++){
      const a=this.stones[i];
      if(a.out) continue;
      const exit=IcePhysics.exitTime(a);
      if(exit<=time){
        time=exit;
        first={time,a,b:null};
      }
      for(let j=i+1;j<this.stones.length;j++){
        const b=this.stones[j];
        if(b.out || !(a.vx || a.vy || b.vx || b.vy)) continue;
        const hit=IcePhysics.timeOfImpact(a,b,time);
        if(hit<time || (!first && hit===time)){
          time=hit;
          first={time,a,b};
        }
      }
    }
    return first;
  }

  strike(a,b){
    const distance=Math.hypot(b.x-a.x,b.y-a.y);
    const nx=(b.x-a.x)/distance, ny=(b.y-a.y)/distance;
    const dx=a.vx-b.vx, dy=a.vy-b.vy;
    const closing=dx*nx+dy*ny;
    if(closing<=0) return;
    // A fixed separating speed ratio avoids inelastic collapse in touching
    // rows. The ice, not the collision, brings slow stones to rest.
    const normal=(1+IcePhysics.restitution)*closing/2;
    const r=Sheet.radius;
    const slip=-dx*ny+dy*nx+(a.omega+b.omega)*r;
    const cap=0.025*normal;
    const tangent=Math.max(-cap,Math.min(cap,slip/6));
    const jx=nx*normal-ny*tangent, jy=ny*normal+nx*tangent;
    a.vx-=jx; a.vy-=jy;
    b.vx+=jx; b.vy+=jy;
    const torque=2*tangent/r;
    a.omega-=torque;
    b.omega-=torque;
    a.hit=b.hit=true;
    this.contacts.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,normal,time:this.time,
      first:a,second:b,ax:a.x,ay:a.y,bx:b.x,by:b.y});
  }

  // Position projection never contributes velocity. Normally only roundoff
  // remains after the continuous collision pass.
  separate(){
    const d=IcePhysics.diameter;
    for(let pass=0;pass<1024;pass++){
      let changed=false;
      for(let i=0;i<this.stones.length;i++){
        const a=this.stones[i];
        if(a.out) continue;
        for(let j=i+1;j<this.stones.length;j++){
          const b=this.stones[j];
          if(b.out) continue;
          const x=b.x-a.x,y=b.y-a.y;
          if(x*x+y*y>=d*d) continue;
          const length=Math.hypot(x,y);
          const move=(d-length+1e-7)/2;
          const mx=length ? x*move/length : move, my=length ? y*move/length : 0;
          a.x-=mx; a.y-=my;
          b.x+=mx; b.y+=my;
          changed=true;
        }
      }
      if(!changed) break;
    }
  }

  tick(shooter=null,sweep=0){
    this.contacts.length=0;
    this.separate();
    const strength=Math.max(0,Math.min(1,sweep));
    const applyDrag=()=>{
      for(const s of this.stones){
        if(!s.out) this.decelerate(s,s===shooter && !s.hit ? strength : 0);
      }
    };
    applyDrag();
    let remaining=IcePhysics.step;
    // Recompute all candidate times after each impulse, including t=0 chains.
    // Never advance unchecked if a pathological contact cluster exhausts the cap.
    for(let i=0;remaining>0 && i<512;i++){
      const event=this.nextEvent(remaining);
      const dt=event ? event.time : remaining;
      for(const s of this.stones){
        if(s.out) continue;
        s.x+=s.vx*dt;
        s.y+=s.vy*dt;
      }
      remaining-=dt;
      if(!event) break;
      if(event.b) this.strike(event.a,event.b);
      else {
        event.a.out=true;
        event.a.vx=event.a.vy=event.a.omega=0;
      }
    }
    if(remaining>0) this.limitHits++;
    this.separate();
    applyDrag();
    this.time=++this.ticks*IcePhysics.step;
    // A fault must not leave a delivery or its prediction running forever.
    if(this.time>=IcePhysics.maxTime && this.moving){
      this.timedOut=true;
      for(const s of this.stones) s.vx=s.vy=s.omega=0;
    }
  }
}
