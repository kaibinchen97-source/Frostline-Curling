// World Curling R2, R6 and R12, expressed in the game's sheet coordinates.
// A dead tie within numerical tolerance never depends on delivery order.
const Scoring = {
  epsilon:1e-7,
  opponent(team){ return team==='red'?'blue':'red' },
  distance(s){ return Math.hypot(s.x-Sheet.target,s.y-Sheet.mid) },
  outside(s){
    return s.out || s.y-Sheet.radius<=Sheet.top || s.y+Sheet.radius>=Sheet.bottom ||
      s.x-Sheet.radius>Sheet.target+Sheet.house || s.x<Sheet.radius;
  },
  short(s){
    return !s.hit && s.x-Sheet.radius<=Sheet.hogEdge;
  },
  inHouse(s){
    return !this.outside(s) && this.distance(s)<=Sheet.house+Sheet.radius+this.epsilon;
  },
  guard(s){
    return !this.outside(s) && !this.short(s) && s.x<Sheet.target && !this.inHouse(s);
  },
  measure(stones){
    const house=stones.filter(s=>this.inHouse(s));
    const closest={red:Infinity,blue:Infinity};
    for(const s of house) closest[s.team]=Math.min(closest[s.team],this.distance(s));
    const team=closest.red<closest.blue?'red':'blue';
    const cutoff=closest[this.opponent(team)];
    const counting=house.filter(s=>s.team===team && this.distance(s)+this.epsilon<cutoff);
    return {team:counting.length?team:null,points:counting.length,counting,
      tied:house.length>0 && !counting.length};
  },
  // Array positions are stable until adjudication. Compare the protected
  // stones from the pre-shot snapshot with their final positions, even if
  // the delivered stone never hit them directly.
  adjudicate(before,after,shooter,delivered){
    const foul=delivered<5 && before.some((s,i)=>
      s.team!==shooter.team && this.guard(s) && this.outside(after[i]));
    if(foul) return {foul,stones:before,knocked:0};
    const stones=after.filter(s=>!this.outside(s) && !this.short(s));
    const knocked=before.length-stones.length+Number(stones.includes(shooter));
    return {foul,stones,knocked};
  }
};
