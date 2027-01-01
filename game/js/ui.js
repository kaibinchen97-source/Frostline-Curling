const byId=id=>document.getElementById(id);
const hint='拖动冰面瞄准，松开投壶，再按住刷冰　·　营内比对手更近，每壶 1 分';
const teamName=team=>team==='red'?'赤峰':'蓝湾';
const endName=end=>end>8?'加局 '+(end-8):'第 '+end+' 局';

function showBoard(game){
  byId('mode').textContent=game.vsAI?'人机 · '+({rookie:'新手',standard:'标准',challenge:'挑战'})[game.level]+' ▾':'本地双人 ▾';
  document.querySelector('.end small').textContent=game.end>8?'EXTRA':'END';
  byId('endNum').textContent=String(game.end>8?game.end-8:game.end).padStart(2,'0');
  document.querySelector('.end span').hidden=game.end>8;
  const fgz=game.delivered<5;
  byId('protection').classList.toggle('live',fgz);
  byId('protection').textContent=fgz?'自由防守区 · '+(game.delivered+1)+' / 5':'自由防守区 · 已解除';
  const measure=Scoring.measure(game.flight?game.before:game.stones);
  byId('measure').textContent=game.flight?'等待停稳':measure.team?
    teamName(measure.team)+(game.done?' 得分 +':' 暂计 +')+measure.points:
    measure.tied?'最近壶等距':game.done?'空局':'暂无得分壶';
  const list=byId('history');
  list.replaceChildren();
  for(let i=Math.max(1,game.end-7);i<=Math.max(8,game.end);i++){
    const record=game.history[i-1];
    const cell=document.createElement('span');
    const label=i>8?'E'+(i-8):'0'+i;
    cell.className=record?record.team || 'blank':i===game.end?'here':'';
    cell.textContent=record?
      (record.team==='red'?record.points:0)+'–'+(record.team==='blue'?record.points:0):label;
    cell.title=endName(i)+(record?' · 红蓝得分 '+cell.textContent+' · '+teamName(record.hammer)+'后手':'');
    list.append(cell);
  }
  for(const color of ['red','blue']){
    const row=document.querySelector('.team.'+color);
    row.querySelector('strong').textContent=game.total[color];
    row.querySelector('.hammer').hidden=game.hammer!==color;
    row.querySelector('.name small').textContent=game.vsAI?(color==='red'?'玩家':'AI'):(color==='red'?'P1':'P2');
    const count=game.remaining(color);
    const stock=row.querySelector('.stock');
    row.classList.toggle('active',!game.done && game.team===color);
    if(stock.dataset.count!==String(count)){
      stock.dataset.count=count;
      stock.setAttribute('aria-label','剩余 '+count+' 壶');
      stock.innerHTML=Array.from({length:8},(_,j)=>
        '<svg class="'+(j<count?'':'spent')+'"><use href="#rock"/></svg>'
      ).join('')+'<b>'+count+'/8</b>';
    }
  }
}

function showSummary(game){
  byId('controls').hidden=!!game.fault || game.done;
  byId('recap').hidden=!game.fault && !game.done;
  if(game.fault){
    byId('resultLabel').textContent='REPLAY　/　异常保护';
    byId('result').textContent=game.fault;
    byId('resultInfo').textContent='已恢复投掷前的壶位，比分和剩余壶数不变。';
    byId('continue').textContent='重新投掷';
  }else if(game.done){
    const record=game.history.at(-1);
    const result=record.team?teamName(record.team)+' 得 '+record.points+' 分':record.tied?'最近壶等距 · 空局':'空局';
    byId('resultLabel').textContent=game.winner?'FINAL　/　全场结束':endName(game.end)+'　/　本局结束';
    byId('result').textContent=game.winner?teamName(game.winner)+' 获胜　'+game.total.red+' – '+game.total.blue:result;
    byId('resultInfo').textContent=game.winner?endName(game.end)+'　'+result:
      (game.end>=8?'总分持平，进入加局。':'')+endName(game.end+1)+'　'+
      teamName(Scoring.opponent(game.nextHammer))+'先手，'+teamName(game.nextHammer)+(record.team?'后手':'保留后手');
    byId('continue').textContent=game.winner?'再赛一场':game.end>=8?'进入加局':'下一局';
  }
}

function showFlight(game){
  const active=game.brush.held && game.canSweep;
  byId('weight').textContent=game.canSweep?'滑行中':'碰撞中';
  const button=byId('sweep');
  button.disabled=!game.canSweep || game.computer;
  byId('brushKeys').hidden=button.disabled;
  button.classList.toggle('on',active);
  document.querySelector('canvas').classList.toggle('sweeping',active && !game.computer);
  button.textContent=!game.canSweep?'碰撞中':active?'刷冰中':game.computer?'AI 滑行':'按住刷冰';
  if(game.computer){
    byId('status').textContent='蓝湾 AI · '+game.plan.kind+(active?'　·　正在刷冰':'　·　等待停稳');
    return;
  }
  byId('status').textContent=!game.canSweep?'已发生碰撞，等待所有冰壶停稳':
    game.level==='rookie'?'按住刷冰可延长滑行　·　虚圈显示此刻停刷的预计落点或碰撞点':
    active?'刷冰中　·　减小摩擦和弧度，松开结束':'按住冰面、刷冰按钮或空格键，延长滑行并减小弧度';
}

function showControls(game,message,aimOnly=false){
  if(!aimOnly){
    showBoard(game);
    showSummary(game);
  }
  byId('number').textContent=game.number;
  byId('shot').textContent='SHOT '+String(game.delivered+1).padStart(2,'0')+' / 16';
  document.querySelector('.current').className='current '+game.team;
  byId('turn').textContent=game.computer?'AI · '+(game.plan?.kind || '瞄准'):
    teamName(game.team)+(game.flight?'滑行中':'投壶');
  byId('power').value=game.power;
  byId('power').style.setProperty('--fill',((game.power-1)/99*100)+'%');
  byId('powerValue').textContent=game.power.toFixed(1)+'%';
  const g=game.guide;
  byId('weight').textContent=game.flight?(game.canSweep?'滑行中':'碰撞中'):
    g.hit?'预计碰撞':g.out?'预计出界':g.short?'未过线':
    Scoring.inHouse(g.end)?'预计进营':'防守区';
  byId('weight').classList.toggle('warn',!game.flight && (g.out || g.short));
  const offset=Math.round(game.offset);
  byId('offset').textContent=offset===0?'居中':(offset<0?'↑ ':'↓ ')+Math.abs(offset);
  for(const id of ['up','down','power','throw']) byId(id).disabled=!game.playable;
  byId('pause').disabled=game.done || !!game.fault;
  byId('rotationName').textContent='旋转 · '+['逆时针','直线','顺时针'][game.spin+1];
  for(const button of document.querySelectorAll('[data-spin]')){
    button.disabled=!game.playable;
    button.setAttribute('aria-pressed',Number(button.dataset.spin)===game.spin);
  }
  byId('throw').hidden=!!game.flight;
  byId('aimKeys').hidden=!game.playable;
  byId('brushKeys').hidden=true;
  byId('sweep').hidden=!game.flight;
  byId('throw').querySelector('span').textContent=game.computer?'AI 瞄准':'投壶';
  document.querySelector('canvas').classList.toggle('busy',!game.playable);
  document.querySelector('canvas').classList.remove('sweeping');
  if(game.flight) showFlight(game);
  else byId('status').textContent=message;
}

function openPanel(kind,game,finish){
  const panel=document.querySelector('dialog');
  const options={
    reset:['重新开始比赛？','将清空本场所有局分和壶位，沿用比赛模式与初始后手。','重新开始'],
    mode:['比赛设置','人机模式下你执红壶。新手档提供停刷落点提示，AI 出手误差更大。后手方最后投壶。开始新比赛会清空当前进度。','开始比赛'],
    pause:['比赛已暂停',endName(game.end)+'　·　赤峰 '+game.total.red+' – '+game.total.blue+' 蓝湾\n'+teamName(game.team)+'第 '+game.number+' 壶　·　'+teamName(game.hammer)+'后手','继续比赛'],
    help:['投壶与比赛规则',
      '拖动冰面瞄准，松开投壶，Esc 取消。方向键微调，空格投壶。Q / W / E 切换逆时针、直线、顺时针。虚线显示未刷冰时的首次接触或落点。\n\n滑行时按住冰面、刷冰按钮或空格可减小摩擦与弧度，首次碰撞后结束。P 或 Esc 暂停。\n\n每局双方交替各投 8 壶。触边线或完全越过底线出界。未完全越过远端前掷线的壶移除，撞壶例外。\n\n前五投不能直接或间接击出对方受保护的防守壶（金色标记）。犯规消耗本投并复位。允许移位，本赛制未启用额外的中线禁移规则。\n\n接触大本营且比对方最近壶更近，每壶得 1 分。得分方下局先手，空局保留后手。打满 8 局，同分则加局直至分出胜负。','知道了']
  };
  const [title,message,button]=options[kind];
  panel.dataset.kind=kind;
  byId('exit').hidden=kind!=='pause';
  panel.querySelector('h2').textContent=title;
  byId('message').textContent=message+(kind==='help'?'\n\n选「人机 · 新手」可查看停刷落点。力度条的蓝色三角标记 82% 直线进圆心的参考力度。H 查看帮助，R 重开。':'');
  byId('settings').hidden=kind!=='mode';
  byId('players').value=game.vsAI?game.level:'local';
  byId('firstHammer').value=game.initialHammer;
  panel.querySelector('[value=cancel]').hidden=kind!=='reset' && kind!=='mode';
  panel.querySelector('[value=confirm]').textContent=button;
  panel.returnValue='';
  panel.onclose=()=>finish(panel.returnValue==='confirm',panel.returnValue);
  panel.showModal();
  panel.scrollTop=0;
  byId('message').scrollTop=0;
  if(kind==='pause') panel.querySelector('[value=confirm]').focus();
}
