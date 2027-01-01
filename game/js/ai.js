// A skip chooses a release by playing candidate shots on copies of the sheet.
// Only the controls are returned. The actual delivery still starts at the hack.
const SkipAI = {
  trial(game,action){
    const {power,offset,spin,sweepUntil}=action;
    const shooter=IcePhysics.launch(power,offset,spin,game.team,game.number);
    const stones=[...game.stones.map(s=>({...s})),shooter];
    const world=new IcePhysics(stones);
    const brush=new Sweeping();
    while(world.moving){
      brush.held=world.time<sweepUntil;
      world.tick(shooter,brush.update(!shooter.hit && !shooter.out,IcePhysics.step));
      if(world.timedOut || world.limitHits) return null;
    }
    const result=Scoring.adjudicate(game.stones,stones,shooter,game.delivered);
    if(result.foul) return null;
    return {stones:result.stones,shooter};
  },
  choose(game){
    const us=game.team;
    const theirs=Scoring.opponent(us);
    const score=Scoring.measure(game.stones);
    const own=score.counting.filter(s=>s.team===us).sort((a,b)=>Scoring.distance(a)-Scoring.distance(b));
    const targets=game.stones.filter(s=>s.team===theirs && Scoring.inHouse(s))
      .sort((a,b)=>Scoring.distance(a)-Scoring.distance(b));
    const opening=game.delivered===0 && !(game.end>=8 && game.total[us]<game.total[theirs]);
    const protect=own.length>0 && game.delivered<15 && game.total[us]>=game.total[theirs];
    const options=[];
    const add=(kind,power,offset,spin=0,sweepUntil=0)=>{
      options.push({kind,power:Math.max(1,Math.min(100,power)),offset:Math.max(-150,Math.min(150,offset)),spin,sweepUntil});
    };
    const side=game.end%2 ? -1 : 1;
    const cover=own.length?(own[0].y-Sheet.mid)*.8:0;
    for(const dy of [0,side*22,-side*22]){
      add(protect?'防守':'占位',66.8,cover+dy);
      add('进营',82,dy);
      add('进营',80,dy+side*49,-side);
      add('进营',82,dy-side*50,side);
    }
    add('进营',78,0,0,.47);
    add('进营',84.5,0);
    for(const target of targets.slice(0,2)){
      const aim=(target.y-Sheet.mid)*Sheet.range/(target.x-Sheet.start);
      for(const delta of [0,-15,15]) add('击打',100,aim+delta);
      add('击打',96,aim*.96,0,.65);
    }
    // A small, repeatable release variation prevents laser-precise draws.
    // Every variation is checked for legality through exactly the same solver.
    const seed=game.end*43+game.delivered*13;
    const error=9*Math.sin(seed),weight=1.15*Math.cos(seed*1.6);
    let best=null, bestValue=-Infinity;
    for(const action of options){
      action.offset=Math.max(-150,Math.min(150,action.offset+error));
      action.power=Math.min(100,action.power+weight);
      const trial=this.trial(game,action);
      if(!trial) continue;
      const {shooter,stones}=trial;
      const end=Scoring.measure(stones);
      const swing=end.team===us?end.points:-end.points;
      const mine=stones.filter(s=>s.team===us && Scoring.inHouse(s));
      const opponents=stones.filter(s=>s.team===theirs && Scoring.inHouse(s));
      const distance=Math.min(140,...mine.map(s=>Scoring.distance(s)));
      let value=swing*100+mine.length*12-opponents.length*18-distance*.31;
      const guard=stones.includes(shooter) && Scoring.guard(shooter);
      if(opening && guard) value+=240-Math.abs(shooter.y-Sheet.mid);
      if(protect && guard && end.team===us){
        const miss=Math.abs(shooter.y-Sheet.mid-cover);
        value+=Math.max(0,145-5*miss);
      }
      if(action.kind==='击打' && shooter.hit && opponents.length<targets.length){
        value+=score.team===theirs?45:12;
      }
      if(action.kind==='击打' && !shooter.hit) value-=60;
      if(value>bestValue){
        bestValue=value;
        best={...action,kind:shooter.hit?'击打':guard?(protect?'防守':'占位'):'进营'};
      }
    }
    // Lower difficulties add execution error AFTER the tactical decision,
    // without selecting a better outcome. Reject only illegal releases.
    if(best && game.level!=='challenge'){
      const phase=game.end*21.17+game.delivered*9.28;
      const spread=game.level==='rookie'?1.52:1;
      const adjusted={...best,
        power:Math.min(100,best.power+spread*3.6*Math.cos(phase*1.7)),
        offset:Math.max(-150,Math.min(150,best.offset+spread*32*Math.sin(phase)))};
      if(this.trial(game,adjusted)) return adjusted;
    }
    // A harmless short release is preferable to an illegal guard removal.
    return best || {kind:'避让',power:40,offset:0,spin:0,sweepUntil:0};
  }
};
