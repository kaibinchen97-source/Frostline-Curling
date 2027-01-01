class RinkRenderer {
  constructor(canvas){
    this.canvas=canvas;
    this.ctx=canvas.getContext('2d',{alpha:false});
    this.ice=document.createElement('canvas');
    this.ice.width=canvas.width=Sheet.width*2;
    this.ice.height=canvas.height=Sheet.height*2;
    this.ctx.scale(2,2);
    const g=this.ice.getContext('2d');
    g.scale(2,2);
    this.drawArena(g);
  }
  disc(g,x,y,r,fill){
    g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fillStyle=fill; g.fill();
  }
  box(g,x,y,w,h,r,fill){
    g.fillStyle=fill;
    g.beginPath(); g.roundRect(x,y,w,h,r); g.fill();
  }
  line(g,x1,y1,x2,y2,width,color){
    g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2);
    g.strokeStyle=color; g.lineWidth=width; g.stroke();
  }
  label(g,word,x,y,size,color,italic=false){
    g.font=(italic?'italic ':'')+'bold '+size+'px Arial, sans-serif';
    g.textAlign='center'; g.textBaseline='middle';
    g.fillStyle=color; g.fillText(word,x,y);
  }
  gradient(g,x1,y1,x2,y2,...colors){
    const shade=g.createLinearGradient(x1,y1,x2,y2);
    colors.forEach((color,i)=>shade.addColorStop(i/(colors.length-1),color));
    return shade;
  }
  drawArena(g){
    const {width:w,height:h,home,target,top,bottom,mid,house,hog}=Sheet;
    this.box(g,0,0,w,h,0,'#3c566e');
    this.box(g,1,1,w-2,h-2,12,this.gradient(g,0,0,0,h,'#19374e','#08182c','#183752'));
    for(const y of [16,h-16]){
      for(let x=18;x<w-10;x+=97){
        this.line(g,x,y-9,x,y+9,1,'#344e67');
      }
      for(const x of [202,998]){
        this.box(g,x-85,y-10,170,21,4,y<mid?'#19374e':'#183752');
        const caption=y<mid?'FROSTLINE':x<600?'DELIVERY':'HOUSE';
        this.label(g,caption,x,y+1,14,'#d6edf6',true);
        for(const side of [-1,1]) for(let i=0;i<3;i++){
          const a=x+(57+i*7)*side;
          this.line(g,a-3,y+5,a+3,y-5,4,i===2?'#4289ad':'#74dbfa');
        }
      }
      for(const x of [385,815]){
        for(let i=-8;i<=8;i++){
          g.shadowColor='#8ddfff'; g.shadowBlur=11;
          this.box(g,x+i*9-3,y-2,6,4,1,'#c8f3ff');
          g.shadowBlur=0;
        }
      }
      this.box(g,493,y-11,214,22,4,'#102b43');
      this.label(g,y<mid?'S H E E T    /    0 1':'F R O S T L I N E    •    C U R L I N G',600,y+.5,11,'#bfe4fb');
    }
    this.box(g,13,29,1174,314,12,'#081525');
    this.box(g,16,31,1168,310,10,'#7e9ab2');
    this.box(g,19,33,1162,306,9,'#fff');
    g.save();
    g.beginPath();g.roundRect(22,top,1156,bottom-top,7);g.clip();
    this.box(g,22,top,1156,300,0,this.gradient(g,0,top,0,bottom,'#b6d7eb','#e8f7ff','#f7fcff','#e1f2fb','#b3d4e6'));
    // Frosted mountain silhouettes are painted beneath the playing surface.
    for(let layer=0;layer<2;layer++){
      const baseline=bottom+10;
      g.beginPath();g.moveTo(22,baseline);
      for(let i=0;i<=80;i++){
        const x=22+i*15;
        const ridge=15+Math.abs(Math.sin(i*.37+layer))*36+Math.sin(i*2.25)*10;
        g.lineTo(x,bottom-ridge*(layer?.67:1));
      }
      g.lineTo(1190,baseline);g.closePath();
      g.fillStyle=layer?'#6cadd01c':'#4e96bd13';g.fill();
    }
    for(const x of [home,target]){
      const blue=this.gradient(g,x-90,mid-103,x+92,mid+90,'#428cdc','#186acd','#1252ad');
      const red=this.gradient(g,x-27,mid-23,x+25,mid+23,'#ff6070','#f23953','#d02443');
      for(const [r,c] of [[house,'#124c9c'],[118,blue],[81,'#0d559e'],[80,'#f4fcff'],[41,'#d22b47'],[40,red],[14,'#f6fcff']]){
        this.disc(g,x,mid,r,c);
      }
      for(const a of [x+(x===target?house:-house),x]){
        this.line(g,a,top,a,bottom,1.45,'#19497788');
      }
      for(let i=0;i<24;i++){
        const theta=i*Math.PI/12;
        const cos=Math.cos(theta),sin=Math.sin(theta),r=i%3===0?109:114;
        this.line(g,x+r*cos,mid+r*sin,x+117*cos,mid+117*sin,1.4,'#ffffff88');
      }
    }
    this.line(g,22,mid,1178,mid,1.5,'#224f7f85');
    for(const x of [w-hog,hog]){
      this.line(g,x,top,x,bottom,8,'#de4255');
      for(const y of [top+11,bottom-11]){
        for(let i=-5;i<=5;i++){
          this.line(g,x+i*18,y,x+i*18,y+(y<mid?1:-1)*(i%5?5:10),1.4,'#355b7e80');
        }
      }
    }
    for(const x of [Sheet.start-14,w-Sheet.start+14]){
      for(const d of [-1,1]){
        this.box(g,x-6,mid+d*22-12,12,24,3,'#243e56');
        this.box(g,x-3,mid+d*22-9,6,18,2,'#49637a');
      }
    }
    // Under-ice markings and skate scratches are cached with the sheet.
    g.save(); g.translate(600,mid); g.globalAlpha=.22;
    g.fillStyle='#236694';
    g.fill(new Path2D('M-74 -26 L-34 -64 L-21 -55 L8 -88 L69 -26 L25 -50 L31 -35 L8 -64 L-27 -26 L-17 -44 L-34 -48 Z'));
    this.label(g,'FROSTLINE',0,-11,31,'#174d76',true);
    this.label(g,'C U R L I N G',0,24,14,'#174d76');
    g.restore();
    let seed=42;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    for(let i=0;i<38000;i++){
      const x=random()*w, y=random()*h;
      g.fillStyle=i%2?'#ffffff50':'#00497417';
      g.fillRect(x,y,1,1);
    }
    for(let i=0;i<540;i++){
      const x=random()*w,y=random()*h;
      this.line(g,x,y,x+random()*174-50,y+random()*54-27,.6,i%3?'#ffffff40':'#46729b13');
    }
    for(let i=0;i<7;i++){
      const x=60+i*182;
      const light=g.createRadialGradient(x,top,0,x,top,115);
      light.addColorStop(0,'#fff9');light.addColorStop(1,'#fff0');
      this.disc(g,x,top,115,light);
    }
    for(const y of [top,bottom]){
      const sign=y===top?1:-1;
      this.box(g,20,y,1160,sign*21,0,this.gradient(g,0,y,0,y+sign*21,'#092c5655','#234e7100'));
      this.line(g,21,y,1179,y,2,'#366f98');
    }
    g.restore();
  }
  drawStone(g,{x,y,team,number,angle=0}){
    const red=team==='red';
    const edge=red?'#890f28':'#092967';
    const tint=red?'#ff3647':'#1265ee';
    g.save(); g.translate(x,y);
    g.shadowColor='#052342a6';g.shadowBlur=10;g.shadowOffsetY=7;
    this.disc(g,0,0,Sheet.radius,'#152a42');
    g.shadowColor='transparent';
    this.disc(g,0,-.5,15.2,this.gradient(g,-8,-14,7,14,'#fff','#a3b4c1','#2d405b','#899fb2'));
    this.disc(g,0,-1,13.5,edge);
    this.disc(g,0,-1,12.5,this.gradient(g,0,-14,0,10,red?'#ff9b98':'#6edaff',tint,edge));
    g.beginPath();g.arc(0,-1,11.8,-2.84,-.85);
    g.strokeStyle='#ffffffb0';g.lineWidth=1;g.stroke();
    g.save();g.rotate(angle);
    this.box(g,-9,-12,18,5,2.5,edge);
    this.box(g,-9,-12.5,18,4,2,tint);
    this.line(g,-6,-11.5,5,-11.5,1,'#ffffffdd');
    g.restore();
    this.label(g,number,0,1.6,15,'#071328');
    this.label(g,number,0,.5,15,'white');
    g.restore();
  }
  drawGuide(g,game){
    const {path,end,hit,out,short}=game.guide;
    const accent=hit?'#70f6ff':out || short?'#ff6759':'#ffdc66';
    g.save();
    g.setLineDash([10,8]);
    g.beginPath();
    for(const p of path) g.lineTo(p.x,p.y);
    g.lineWidth=4; g.strokeStyle='#ffffffce'; g.stroke();
    g.lineWidth=2.25; g.strokeStyle='#0d314f'; g.stroke();
    g.setLineDash([]);
    g.translate(end.x,end.y);
    this.disc(g,0,0,16,accent+'6b');
    for(const [width,color] of [[5,'#122d49'],[2.5,accent]]){
      g.strokeStyle=color; g.lineWidth=width;
      g.beginPath();g.arc(0,0,16,0,2*Math.PI);g.stroke();
      for(let i=0;i<4;i++){
        this.line(g,12,0,23,0,width,color);g.rotate(Math.PI/2);
      }
    }
    this.disc(g,0,0,3,'#162e48');
    g.restore();
  }
  drawSweep(g,game){
    const brush=game.brush;
    g.save();
    // Fine broom marks follow the real stroke samples. Separate passes so
    // lifting the brush leaves an actual gap in the trail.
    for(const p of brush.trail){
      const life=1-(game.world.time-p.time)/1.35;
      g.save();
      g.translate(p.x,p.y); g.rotate(p.angle);
      g.globalAlpha=Math.sqrt(life)*p.strength;
      const shift=Math.sin(p.phase)*9;
      const tilt=5*Math.cos(p.phase);
      this.line(g,-tilt,shift-16,tilt,shift+16,6,'#009dbe7d');
      this.line(g,-tilt,shift-14,tilt,shift+14,2.5,'#a8ffffbd');
      this.line(g,1-tilt,shift-12,1+tilt,shift+12,.95,'#ffffffeb');
      for(const side of [-1,1]){
        this.disc(g,side*tilt,shift+side*16,2.8,'#048bae64');
        this.disc(g,side*tilt,shift+side*(18+Math.sin(p.x)*5),1.8,'#ffffff');
        this.disc(g,side*tilt+2,shift+side*(23+Math.sin(p.y+p.x)*7),1.1,'#71d7eb');
      }
      g.restore();
    }
    const s=game.flight;
    if(game.canSweep && brush.strength>0){
      g.translate(s.x,s.y); g.rotate(Math.atan2(s.vy,s.vx));
      g.translate(32,Math.sin(brush.phase)*12);
      // The shaft stays on the ice even for deliveries near the side board.
      const sign=game.offset>0 || (game.offset===0 && game.spin>0) ? -1 : 1;
      g.rotate(.12*Math.cos(brush.phase));
      const dx=32+Math.cos(brush.phase)*6,dy=sign*65;
      g.shadowColor='#05264790';g.shadowBlur=6;g.shadowOffsetY=4;
      this.line(g,0,0,dx,dy,7,'#082841');
      g.shadowColor='transparent';
      this.line(g,0,0,dx,dy,3,'#6aeaff');
      this.line(g,dx*.76,dy*.76,dx,dy,7,'#132c47');
      this.box(g,-8,-20,16,40,4,'#102941');
      this.box(g,-6,-18,12,36,3,'#ffd14a');
      for(let y=-11;y<=11;y+=5) this.line(g,-5,y,-1,y,2,'#dd7c12');
      this.disc(g,1,0,4,'#224564');
      this.disc(g,1,0,2,'#fff');
    }
    g.restore();
  }
  drawMovement(g,game){
    if(game.assist && game.canSweep){
      const {end,hit}=game.assist;
      g.save();
      g.setLineDash([5,3]);
      g.beginPath();g.arc(end.x,end.y,Sheet.radius,0,2*Math.PI);
      g.strokeStyle='#07294d';g.lineWidth=4;g.stroke();
      g.strokeStyle=hit?'#84faff':'#ffdc66';g.lineWidth=2;g.stroke();
      g.restore();
    }
    this.drawSweep(g,game);
    for(const [s,points] of game.traces){
      if(points.length<2) continue;
      const start=points[0], end=points.at(-1);
      const color=s.team==='red'?'#ea2044':'#0654de';
      g.beginPath();
      for(const p of points) g.lineTo(p.x,p.y);
      g.strokeStyle=this.gradient(g,start.x,start.y,end.x,end.y,color+'00',color+'9c');
      g.lineWidth=10; g.stroke();
      g.strokeStyle='#ffffffb8';g.lineWidth=1.5;g.stroke();
    }
  }
  drawImpacts(g,game){
    for(const hit of game.impacts){
      const t=(game.world.time-hit.time)/.36;
      if(t>=1) continue;
      g.save();
      g.translate(hit.x,hit.y);
      g.globalAlpha=1-t;
      const radius=12+Math.sqrt(t)*Math.min(36,hit.normal/5);
      g.lineWidth=3;g.strokeStyle='#ffffffee';
      g.beginPath();g.arc(0,0,radius,0,2*Math.PI);g.stroke();
      g.lineWidth=1.25;g.strokeStyle='#193b638c';g.stroke();
      for(let i=0;i<10;i++){
        g.rotate(Math.PI/5);
        this.line(g,radius+4,0,radius+12+i%3*3,0,4,'#16345b');
        this.line(g,radius+4,0,radius+12+i%3*3,0,2.4,'#ffe08b');
        this.disc(g,radius+15+i%3*6,2,1.8,'#fff');
      }
      g.restore();
    }
  }
  draw(game){
    const g=this.ctx;
    g.drawImage(this.ice,0,0,Sheet.width,Sheet.height);
    g.save();
    g.beginPath();g.rect(22,Sheet.top,1156,Sheet.bottom-Sheet.top);g.clip();
    if(game.flight) this.drawMovement(g,game);
    if(game.ready) this.drawGuide(g,game);
    if(game.ready && game.delivered<5){
      for(const s of game.stones){
        if(s.team===game.team || !Scoring.guard(s)) continue;
        g.beginPath();g.arc(s.x,s.y,19,0,Math.PI*2);
        g.lineWidth=4;g.strokeStyle='#673e13';g.stroke();
        g.lineWidth=2.5;g.strokeStyle='#ffdb66';g.stroke();
      }
    }
    if(game.done){
      for(const s of Scoring.measure(game.stones).counting){
        g.beginPath();g.arc(s.x,s.y,20,0,Math.PI*2);
        g.lineWidth=5;g.strokeStyle='#18324d';g.stroke();
        g.lineWidth=3;g.strokeStyle='#ffdb66';g.stroke();
      }
    }
    for(const stone of game.stones) if(!stone.out) this.drawStone(g,stone);
    if(game.ready){
      this.drawStone(g,{x:Sheet.start,y:Sheet.mid,team:game.team,number:game.number});
    }
    if(game.flight) this.drawImpacts(g,game);
    g.restore();
  }
}
