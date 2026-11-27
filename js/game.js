/* 어세이 퀘스트 · 진행 엔진 */
(function(){
'use strict';
const AQ=window.AQ,P=AQ.P,M=AQ.M,R=AQ.R;
const $=s=>document.querySelector(s);
const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;};
const fmt=n=>Math.round(n).toLocaleString('ko-KR');
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const tx=s=>s==null?'':String(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\*(.+?)\*/g,'<i>$1</i>').replace(/\n/g,'<br>');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const CAMPS=AQ.camps=AQ.camps||{};   // 캠페인 등록부. 본편은 이 파일 아래쪽에서, DLC는 각자의 파일에서 넣는다
const K=()=>CAMPS[(S&&S.camp)||'main'];   // 지금 판의 캠페인
const D=()=>AQ.D(S);   // 지금 판의 난이도 설정
const LAST='assay-quest-camp';   // 마지막으로 한 캠페인. 타이틀이 그 캠페인을 먼저 보여 준다
const DY={FAM:'FAM',HEX:'HEX',ROX:'ROX',CY5:'Cy5'};
let S=null,cur=null,barFn=null,secFn=null,sheetClose=null,mem={};
const val=x=>typeof x==='function'?x(S,cur?cur.L:{},G):x;
const need=l=>110+50*l;

/* ── 상태 ── */
/* 어느 캠페인이든 갖는 뼈대. 캠페인의 newState가 여기에 자기 것을 얹는다 */
function baseState(camp,name,cls,diff){
  const k=CAMPS[camp],dk=(k.diff||AQ.diff)[diff]?diff:'mid',st=Object.assign({},k.stats);st[k.classes[cls].stat]++;
  return {v:k.sv,camp,name:name||'신입',cls,diff:dk,lvl:1,xp:0,sp:0,spPrompt:false,stats:st,budget:0,day:0,deadline:0,trust:50,ch:1,done:{},
    facts:{},flags:{},perks:{},codex:{},asked:{},seen:{},evq:[],evAt:[],evNext:null,evDone:{},loans:0,ended:false};
}
function newGame(camp,name,cls,diff){const b=baseState(camp,name,cls,diff);return CAMPS[camp].newState(b)||b;}
/* 이 캠페인의, 이 사람에게 해당하는 것인가. 직무 과제와 직무 사건은 출신(자리)이 맞을 때만 낀다 */
const forMe=x=>(x.camp||'main')===S.camp&&(!x.cls||x.cls===S.cls)&&(!x.track||[].concat(x.track).indexOf(S.track||'mol')>=0);
function visStages(ch){return AQ.stages.filter(s=>s.ch===ch&&forMe(s)).sort((a,b)=>a.o-b.o);}
function queueEvents(ch){
  const pool=AQ.events.filter(e=>e.ch.indexOf(ch)>=0&&!S.evDone['ev:'+e.id]&&forMe(e));
  const mine=R.shuffle(pool.filter(e=>e.cls)).slice(0,1),rest=R.shuffle(pool.filter(e=>!e.cls));
  S.evq=R.shuffle(mine.concat(rest).slice(0,D().events).map(e=>e.id));
  S.evAt=R.shuffle(visStages(ch).filter(s=>!s.boss).map(s=>s.id)).slice(0,S.evq.length);S.evNext=null;
}
/* 저장은 캠페인마다 따로 둔다. mem은 localStorage를 못 쓰는 곳에서 그 자리를 대신한다 */
function put(key,j){mem[key]=j;try{localStorage.setItem(key,j);}catch(e){}}
function get(key){let j=null;try{j=localStorage.getItem(key);}catch(e){}return j||mem[key]||null;}
function save(){put(K().save,JSON.stringify(S));try{localStorage.setItem(LAST,S.camp);}catch(e){}}
function load(id){const c=CAMPS[id],j=c&&get(c.save);if(!j)return null;try{const o=JSON.parse(j);if(!o||o.v!==c.sv)return null;o.camp=id;if(id==='main'&&!o.track)o.track='mol';return o;}catch(e){return null;}}
function wipe(id){const k=CAMPS[id].save;delete mem[k];try{localStorage.removeItem(k);}catch(e){}}
/* 끝낸 판의 요약. 처음부터 다시 해도 남아서, 다른 캠페인이 읽어 간다 (본편의 키트를 DLC가 물려받는다) */
function record(id){const c=CAMPS[id],j=c&&get(c.save+'-rec');if(!j)return null;try{return JSON.parse(j);}catch(e){return null;}}
function keepRecord(c,st){if(c.record)put(c.save+'-rec',JSON.stringify(c.record(st)));}
function addXp(n){S.xp+=Math.round(n);let up=0;while(S.xp>=need(S.lvl)){S.xp-=need(S.lvl);S.lvl++;S.sp++;up++;}if(up)S.spPrompt=true;return up;}

/* ── 콘텐츠가 쓰는 도구 ── */
const G=AQ.G={
  spend(b,d){b=Math.round(b||0);d=d||0;const k=K();if(k.spend)k.spend(S,b,d);else{S.budget-=b;S.day+=d;}hud();},
  trust(n){S.trust=clamp(S.trust+n,0,100);hud();},
  codex(){for(let i=0;i<arguments.length;i++){const id=arguments[i];if(AQ.codex[id]&&!S.codex[id]){S.codex[id]=1;if(cur)cur.L.cx.push(id);}}},
  has(k){return !!S.perks[k];},
  stat(k){return S.stats[k]+(k==='hand'&&S.perks.epip?1:0);},
  sd(){return Math.max(0.08,0.34-0.06*G.stat('hand'))*D().noise;},
  contam(L){if(L._ct)return false;let p=Math.max(0.02,0.15-0.03*S.stats.clean)*D().contam;if(S.perks.tips)p*=0.5;if(S.perks.ung)p*=0.3;if(Math.random()<p){L._ct=1;return true;}return false;},
  know(k){S.assay.known[k]=1;},
  knowM(k){S.multi.known[k]=1;},
  note(t){if(cur&&!$('#scr-stage').hidden)push(el('div','blk note',tx(t)));}
};

/* ── 화면 공통 ── */
function show(id){['scr-title','scr-new','scr-map','scr-stage','scr-end'].forEach(s=>{$('#'+s).hidden=s!==id;});}
function hud(){
  if(!S)return;
  const h=K().hud(S).map(c=>`<div class="cell${c.over?' over':''}"><span>${c.l}</span><b>${c.v}</b>${c.u?`<i>${c.u}</i>`:''}</div>`).join('')+`<div class="cell lv"><span>Lv.${S.lvl}</span><div class="xp"><i style="width:${Math.round(100*S.xp/need(S.lvl))}%"></i></div></div>`;
  document.querySelectorAll('.hud').forEach(e=>{e.innerHTML=h;});
}
function setBar(o){
  const m=$('#barMain'),s=$('#barSec');barFn=o.fn||null;m.textContent=o.label||'다음';m.disabled=!!o.off||!barFn;
  if(o.sec){s.hidden=false;s.textContent=o.sec.label;secFn=o.sec.fn;}else{s.hidden=true;secFn=null;}
}
function push(b,quiet){$('#feed').appendChild(b);if(!quiet){try{b.scrollIntoView({behavior:'smooth',block:'start'});}catch(e){}}return b;}
function snap(){return {b:S.budget,d:S.day,t:S.trust};}
function delta(a){
  const o=[],lb=K().lab,db=S.budget-a.b,dd=S.day-a.d,dt=S.trust-a.t;
  if(db)o.push(`<span class="${db<0?'neg':'pos'}">${lb.b} ${db>0?'+':'−'}${fmt(Math.abs(db))}${lb.bu}</span>`);
  if(dd)o.push(`<span class="neg">${lb.d} +${dd}${lb.du}</span>`);
  if(dt)o.push(`<span class="${dt<0?'neg':'pos'}">${lb.t} ${dt>0?'+':'−'}${Math.abs(dt)}</span>`);
  return o.length?`<p class="chips">${o.join('')}</p>`:'';
}
function head(id){const c=AQ.cast[id]||AQ.cast.sys;return `<div class="who"><span class="av" style="--c:${c.color}">${c.av}</span><b>${c.name}</b></div>`;}
function openSheet(html,o){o=o||{};$('#sheetCard').innerHTML=html+`<div class="sheet-foot"><button type="button" class="btn main" data-close>${o.close||'닫기'}</button></div>`;$('#sheet').hidden=false;$('#sheetCard').scrollTop=0;sheetClose=o.onClose||null;}
function closeSheet(){$('#sheet').hidden=true;const f=sheetClose;sheetClose=null;if(f)f();}

/* ── 지도 ── */
/* 이 캠페인의 노트 항목과 구매 품목 */
const cxIds=()=>Object.keys(AQ.codex).filter(i=>(AQ.codex[i].camp||'main')===S.camp&&(!AQ.codex[i].track||AQ.codex[i].track===(S.track||'mol')));
const perkIds=()=>Object.keys(AQ.perks).filter(p=>(AQ.perks[p].camp||'main')===S.camp&&(!AQ.perks[p].track||[].concat(AQ.perks[p].track).indexOf(S.track||'mol')>=0));
function showMap(){
  cur=null;save();show('scr-map');hud();
  const k=K(),ch=k.ch[S.ch],list=visStages(S.ch);let open=false;
  const nodes=list.map((s,i)=>{
    const d=S.done[s.id];let cls,right;
    if(d){cls='done';right=`<span class="seal sm g${d.grade}">${d.grade}</span>`;}
    else if(!open){open=true;cls='open';right='<span class="go">시작</span>';}
    else{cls='lock';right='<span class="lk">잠김</span>';}
    return `<button type="button" class="node ${cls}${s.boss?' boss':''}" data-id="${s.id}"${cls==='open'?'':' disabled'}><span class="no">${s.boss?'결재':i+1}</span><span class="nt"><b>${s.title}</b><i>${s.cls?'<em>직무</em>':''}${s.sub}</i></span>${right}</button>`;
  }).join('');
  $('#mapBody').innerHTML=`<div class="ch-head"><p class="eyebrow">${ch.name} · ${D().n}<button type="button" class="link" data-home>처음 화면</button></p><h2>${ch.sub}</h2><p class="ch-meta">${k.meta?k.meta(S)+' · ':''}${list.filter(s=>S.done[s.id]).length} / ${list.length} 단계 완료</p></div><div class="nodes">${nodes}</div>`;
  const ids=cxIds();   // 도구 줄의 이름은 캠페인이 정하고, 내용이 없는 도구는 숨긴다
  $('#tSheet').textContent=k.sheetName;$('#tSheet').hidden=!k.sheet;$('#tCodex').textContent=`${k.noteName} ${ids.filter(i=>S.codex[i]).length}/${ids.length}`;$('#tCodex').hidden=!ids.length;$('#tShop').hidden=!perkIds().length;
  $('#tStat').textContent=S.sp>0?`능력치 +${S.sp}`:'능력치';$('#tStat').classList.toggle('hot',S.sp>0);
  if(S.spPrompt&&S.sp>0){S.spPrompt=false;openSheet(statSheet());}
}
function assaySheet(){
  const A=S.assay,f=S.facts;
  const row=(k,v)=>`<tr><th>${k}</th><td>${v}</td></tr>`;
  const deb=Object.keys(A.d).filter(k=>A.d[k]&&A.known[k]).map(k=>`<li><b>${AQ.debuffs[k].n}</b>${AQ.debuffs[k].d}${A.doc[k]?' <em>사용설명서에 한계로 적음</em>':''}</li>`).join('');
  let h=`<p class="eyebrow">어세이 시트</p><h2>${TK().sheet1}</h2><table class="spec wide">${row('타깃',A.target?(A.tname||AQ.gene(S).n):'미정')}${row('구간',A.region||'미정')}${row('올리고',A.F?[A.F,A.R,A.P].filter(Boolean).join(' · '):'미정')}${row('어닐링',A.ta+'°C')}${row('프라이머 F / R',A.cF+' / '+A.cR+' nM')}${A.mg?row('Mg²⁺',A.mg+' mM'):''}${row('효율',f.std?(f.std.E*100).toFixed(1)+'% · R² '+f.std.r2.toFixed(3):'미측정')}${row('LoD',f.lod?f.lod.v+' 카피/반응 · '+f.lod.n+'반복':'미측정')}</table><h3>발견된 약점</h3>${deb?`<ul class="deb">${deb}</ul>`:'<p class="mute">아직 없어요. 숨은 문제는 실험을 해야 드러나요.</p>'}`;
  if(S.ch===2&&(S.track||'mol')==='mol'){
    const m=S.multi,nm={LVA:'루덴스 A',LVB:'루덴스 B',NXB:'녹시박터',IC:'내부대조'};
    const md=Object.keys(m.d).filter(k=>m.d[k]&&m.known[k]).map(k=>`<li><b>${AQ.debuffs[k].n}</b>${AQ.debuffs[k].d}</li>`).join('');
    h+=`<h2 class="mt">4-플렉스 패널</h2><table class="spec wide">${Object.keys(nm).map(t=>row(nm[t],(m.dyes[t]?DY[m.dyes[t]]:'채널 미정')+' · 세트 '+m.sets[t])).join('')}${row('패시브 레퍼런스',m.passive==null?'미정':m.passive==='none'?'사용 안 함':'ROX')}${row('마스터믹스',m.mmix==='multi'?'멀티플렉스 전용':'일반')}${row('색 보정',m.comp?'완료':'안 함')}${row('녹시박터 프라이머',m.plim+' nM')}</table><h3>발견된 약점</h3>${md?`<ul class="deb">${md}</ul>`:'<p class="mute">아직 없어요.</p>'}`;
  }
  if(TK().sheet)h+=TK().sheet(S);
  return h;
}
function codexSheet(){
  const k=K(),ids=cxIds(),got=ids.filter(i=>S.codex[i]),gr=k.noteGroups||Object.keys(k.ch).reduce((o,c)=>{o[c]=k.ch[c].name;return o;},{});
  let h=`<p class="eyebrow">${k.noteName}</p><h2>${got.length} / ${ids.length} 항목</h2><p class="mute">${k.noteHint}</p>`;
  Object.keys(gr).forEach(c=>{
    const list=ids.filter(i=>String(AQ.codex[i].c)===c),mine=list.filter(i=>S.codex[i]);
    if(list.length)h+=`<h3>${gr[c]}</h3>`+mine.map(i=>`<div class="cx-i"><b>${AQ.codex[i].t}</b><p>${AQ.codex[i].b}</p></div>`).join('')+(mine.length<list.length?`<p class="mute">아직 적지 않은 항목 ${list.length-mine.length}개</p>`:'');
  });
  return h;
}
function shopSheet(){
  const k=K();
  return `<p class="eyebrow">구매 품의</p><h2>${k.shopName}</h2><p class="mute">${k.lab.b} ${fmt(S.budget)}${k.lab.bu}</p>`+perkIds().filter(id=>!AQ.perks[id].ch||AQ.perks[id].ch<=S.ch).map(id=>{
    const p=AQ.perks[id],own=S.perks[id];
    return `<div class="perk"><div><b>${p.n}</b><p>${p.d}</p></div><button type="button" class="btn ghost sm" data-buy="${id}"${own||S.budget<p.cost?' disabled':''}>${own?'보유':fmt(p.cost)+k.lab.bu}</button></div>`;
  }).join('');
}
function statSheet(){
  const k=K();
  return `<p class="eyebrow">인사 카드</p><h2>${esc(S.name)} · Lv.${S.lvl}</h2><p class="mute">${k.classes[S.cls].name} · ${D().n}${S.sp>0?' · 올릴 수 있는 포인트 '+S.sp:''}</p>`+Object.keys(k.statInfo).map(id=>{
    const v=S.stats[id],b=id==='hand'&&S.perks.epip?1:0;
    return `<div class="perk"><div><b>${k.statInfo[id][0]} <span class="pips">${'●'.repeat(v)}${b?'<i>●</i>':''}${'○'.repeat(Math.max(0,5-v-b))}</span></b><p>${k.statInfo[id][1]}</p></div><button type="button" class="btn ghost sm" data-stat="${id}"${S.sp>0&&v<5?'':' disabled'}>올리기</button></div>`;
  }).join('');
}

/* ── 단계 진행 ── */
function evStage(e){return {id:'ev:'+e.id,event:true,job:!!e.cls,ch:0,title:e.title,sub:'돌발 사건',steps:[{t:'say',who:e.who||'sys',lines:e.text},{t:'choice',q:e.q||'어떻게 할까요?',opts:e.opts,why:e.why,cx:e.cx,hint:e.hint}]};}
/* 문제 은행에서 뽑는다. 난이도에 따라 수준이 달라지고, 출신에 맞는 문제가 먼저 나온다 */
function drawQ(d){
  const i=D().i,n=Array.isArray(d.n)?d.n[i]:(d.n==null?1:d.n),p=Array.isArray(d.p)?d.p[i]:d.p;
  if(!n||(p!=null&&Math.random()>p))return [];
  const bias=[{1:0.6,2:0.15,3:-9},{1:0.2,2:0.3,3:0.15},{1:-0.35,2:0.3,3:0.45}][i];
  return AQ.bank.filter(q=>q.tag===d.tag&&!S.asked[q.id]&&!cur.drawn[q.id]&&(!q.cls||q.cls===S.cls)&&bias[q.lv]>-5)
    .map(q=>({q,s:Math.random()+bias[q.lv]+(q.cls?0.5:0)})).sort((a,b)=>b.s-a.s).slice(0,n).map(x=>{
      const q=x.q,o=q.gen?q.gen(S):q;cur.drawn[q.id]=1;
      return {t:'quiz',q:o.q,opts:o.opts.map((l,k)=>({l,ok:k===0})),why:o.why,plot:o.plot,cx:q.cx,_id:q.id,_cls:!!q.cls,_bq:!!d.bq};
    });
}
function expand(steps){const out=[];steps.forEach(st=>{if(!st)return;if(st.t==='draw')drawQ(st).forEach(q=>out.push(q));else out.push(st);});return out;}
function startStage(id){
  const st=AQ.byId[id];save();
  cur={st,i:-1,L:{score:0,max:0,xp:0,hints:0,cx:[],weak:[]},ctl:null,drawn:{}};
  show('scr-stage');$('#feed').innerHTML='';
  $('#stageHead').innerHTML=`<p class="eyebrow">${st.event?'돌발 사건'+(st.job?' · '+K().classes[S.cls].tag:''):st.scene?'막간':st.boss?'결재':K().ch[st.ch].name+(st.cls?' · 직무 과제':'')}</p><h2>${st.title}</h2>${st.goal?`<p class="goal">${st.goal}</p>`:''}${st.boss?'<div class="gz" id="gz"></div>':''}`;
  if(st.boss){cur.L.sus=100;cur.L.me=Math.round(40+S.trust*0.6);gz();}
  if(st.days)G.spend(0,st.days);
  cur.steps=expand(typeof st.steps==='function'?st.steps(S,cur.L,G):st.steps);
  if(st.boss)cur.L.w=100/Math.max(1,cur.steps.filter(x=>x.t==='obj').length);
  hud();advance();
}
function advance(){
  const steps=cur.steps;
  do{cur.i++;}while(cur.i<steps.length&&steps[cur.i].if&&!steps[cur.i].if(S,cur.L));
  if(cur.i>=steps.length)return finish();
  const st=steps[cur.i];
  ({say:rSay,choice:rChoice,quiz:rQuiz,exp:rExp,multi:rMulti,assign:rAssign,fn:rFn,obj:rObj,verdict:rVerdict})[st.t](st);
}
function outcome(g,out,why,dl,html,lab){
  lab=lab||['좋은 판단','무난한 선택','위험한 선택'];
  const v=g==null?['free','']:g===2?['good',lab[0]]:g===1?['mid',lab[1]]:['bad',lab[2]];
  return el('div','blk out '+v[0],(v[1]?`<span class="verdict">${v[1]}</span>`:'')+(out?`<p>${tx(out)}</p>`:'')+(html||'')+(why?`<p class="why"><b>왜 그럴까</b>${tx(why)}</p>`:'')+(dl||''));
}
function rSay(st){
  const lines=st.lines.map(l=>val(l)).filter(Boolean),body=lines.map(l=>`<p>${tx(l)}</p>`).join('');
  if(lines.length)push(!st.who||st.who==='sys'?el('div','blk narr',body):el('div','blk say'+(st.who==='me'?' me':''),head(st.who)+`<div class="bub">${body}</div>`));
  cur.ctl=null;
  if(lines.length)setBar({label:'다음',fn:advance});else advance();
}
function rFn(st){st.run(S,cur.L,G);hud();if(cur.st.boss)gz();advance();}
function optHtml(o){
  const ws=K().warnStat,rows=o.rows?`<table class="spec">${o.rows.map(r=>{const w=r[2],on=w&&ws&&G.stat(ws)>=(w.lv||2)+D().warn;return `<tr${on?' class="warn"':''}><th>${r[0]}</th><td>${r[1]}${on?`<em>${w.w}</em>`:''}</td></tr>`;}).join('')}</table>`:'';
  return `<div class="opt" role="button" tabindex="0"><span class="ol">${tx(o.l)}</span>${o.d?`<span class="od">${tx(val(o.d))}</span>`:''}${rows}</div>`;
}
const gOf=o=>typeof o.g==='function'?o.g(S,cur.L):(o.g==null?1:o.g);
function rChoice(st){
  const L=cur.L,b=el('div','blk ask'),hm=D().hint;let opts=val(st.opts).filter(o=>!o.if||o.if(S,L));if(!st.fixed)opts=R.shuffle(opts);
  b.innerHTML=(st.who?head(st.who):'')+`<p class="q">${tx(val(st.q))}</p>${st.pre?val(st.pre):''}<div class="opts">${opts.map(optHtml).join('')}</div>`;
  push(b);let sel=-1,hinted=false;const lab=st.go||'이걸로 결정',can=st.hint&&hm!=='none';
  const bar=()=>setBar({label:lab,fn:confirm,off:sel<0,sec:can&&!hinted?{label:hm==='free'?'힌트':'힌트 (경험치 ½)',fn:hint}:null});
  const hint=()=>{hinted=true;L.hints++;push(el('div','blk say hint',head(K().mentor)+`<div class="bub"><p>${tx(val(st.hint))}</p></div>`));bar();};
  const pick=i=>{if(b.classList.contains('lock'))return;sel=i;b.querySelectorAll('.opt').forEach((e,j)=>e.classList.toggle('on',j===i));bar();};
  b.querySelectorAll('.opt').forEach((e,i)=>{e.onclick=()=>pick(i);});
  function confirm(){
    if(sel<0)return;const o=opts[sel],g=gOf(o),before=snap();b.classList.add('lock');
    if(st.key)L[st.key]=o.v!=null?o.v:sel;
    let extra=null;if(o.fx)extra=o.fx(S,L,G);
    if(!st.free){L.score+=g;L.max+=2;}
    L.xp+=Math.round((st.free?8:g===2?15:g===1?8:3)*(hinted&&hm==='half'?0.5:1));
    if(o.cx)G.codex.apply(null,o.cx);if(st.cx)G.codex.apply(null,st.cx);
    push(outcome(st.free?null:g,val(o.out),val(st.why),delta(before),extra&&extra.html?extra.html:''));
    setBar({label:'다음',fn:advance});
  }
  bar();
  cur.ctl={auto(mode){const gs=opts.map(gOf);let i=mode==='best'?gs.indexOf(Math.max.apply(null,gs)):mode==='worst'?gs.indexOf(Math.min.apply(null,gs)):Math.floor(Math.random()*opts.length);pick(i);confirm();}};
}
function rQuiz(st){
  const k=K(),L=cur.L,b=el('div','blk ask quiz'),lv=k.quizStat?G.stat(k.quizStat):0,bq=!!st._bq;let opts=val(st.opts);if(!st.fixed)opts=R.shuffle(opts);
  const wrong=opts.map((o,i)=>o.ok?-1:i).filter(i=>i>=0),kill=Math.min(opts.length>2?(lv>=5?2:lv>=3?1:0):0,wrong.length-1),dead=new Set(kill>0?wrong.slice(wrong.length-kill):[]);
  const tag=bq?'즉석 질문':st._cls?k.clsQuiz+' · '+k.classes[S.cls].tag:st.plot?'판독':'문제';
  b.innerHTML=(bq?head(cur.st.boss):'')+`<span class="tag${bq?' bq':st._cls?' cls':''}">${tag}</span><p class="q">${tx(val(st.q))}</p>${st.plot?val(st.plot):''}<div class="opts">${opts.map((o,i)=>`<div class="opt${dead.has(i)?' dead':''}" role="button" tabindex="0"><span class="ol">${tx(o.l)}</span></div>`).join('')}</div>${dead.size?`<p class="perk-note">${k.quizNote(dead.size)}</p>`:''}`;
  push(b);let sel=-1;
  const pick=i=>{if(b.classList.contains('lock')||dead.has(i))return;sel=i;b.querySelectorAll('.opt').forEach((e,j)=>e.classList.toggle('on',j===i));setBar({label:'답 확정',fn:confirm});};
  b.querySelectorAll('.opt').forEach((e,i)=>{e.onclick=()=>pick(i);});
  function confirm(){
    if(sel<0)return;const ok=!!opts[sel].ok;b.classList.add('lock');
    b.querySelectorAll('.opt').forEach((e,j)=>{if(opts[j].ok)e.classList.add('right');else if(j===sel)e.classList.add('wrong');});
    L.score+=ok?2:0;L.max+=2;L.xp+=ok?20:5;if(st._id)S.asked[st._id]=1;if(st.cx)G.codex.apply(null,st.cx);if(st.after)st.after(ok,S,L,G);
    if(bq){if(!ok){const w=L.w||11;L.sus=clamp(L.sus+0.5*w,0,120);L.me=clamp(L.me-10,0,100);L.weak.push('즉석 질문에서 막힌 기초 지식');}gz();}
    push(outcome(ok?2:0,ok?'':'답은 「'+opts.find(o=>o.ok).l+'」.',val(st.why),'','',bq?['막힘 없이 답했어요','','답이 막혔어요']:['정답','','오답']));
    setBar({label:'다음',fn:()=>{if(bq&&L.me<=0)cur.i=cur.steps.length-2;advance();}});
  }
  setBar({label:'답 확정',fn:confirm,off:true});
  cur.ctl={auto(mode){const okI=opts.findIndex(o=>o.ok),live=opts.map((o,i)=>i).filter(i=>!dead.has(i));let i=mode==='best'?okI:mode==='worst'?live.find(k=>!opts[k].ok):live[Math.floor(Math.random()*live.length)];if(i==null)i=okI;pick(i);confirm();}};
}
function rExp(st,runNo,prev,fix){
  runNo=runNo||1;const L=cur.L,ctl=(st.ctl||[]).filter(c=>!c.if||c.if(S,L)),p={},b=el('div','blk exp');
  ctl.forEach(c=>{p[c.id]=prev&&prev[c.id]!=null?prev[c.id]:(c.d===undefined?null:val(c.d));});
  b.innerHTML=`<span class="tag">실험${runNo>1?' · '+runNo+'차':''}</span><h3>${val(st.title)}</h3>${runNo===1&&st.desc?`<p>${tx(val(st.desc))}</p>`:''}${ctl.map((c,ci)=>`<div class="ctl"><span>${c.l}</span><div class="seg${c.col?' col':''}" data-c="${ci}">${val(c.o).map((o,oi)=>`<button type="button" data-o="${oi}" class="${p[c.id]===o[0]?'on':''}">${o[1]}</button>`).join('')}</div></div>`).join('')}<p class="cost"></p><div class="res"></div>`;
  push(b);
  const ready=()=>ctl.every(c=>p[c.id]!=null);
  const costOf=()=>ready()&&st.cost?st.cost(p,S,L):[0,0];
  const upd=()=>{const c=costOf();b.querySelector('.cost').textContent=ready()?(c[0]||c[1]?`이 조건의 비용: ${fmt(c[0])}만원 · ${c[1]}일`:'비용 없음'):'조건을 모두 골라야 실행할 수 있어요.';setBar({label:st.runLabel||'실험 실행',fn:run,off:!ready()});};
  b.querySelectorAll('.seg button').forEach(btn=>{btn.onclick=()=>{if(b.classList.contains('lock'))return;const c=ctl[+btn.parentNode.dataset.c];p[c.id]=val(c.o)[+btn.dataset.o][0];btn.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===btn));upd();};});
  function run(){
    if(!ready())return;const before=snap(),c=costOf();G.spend(c[0],c[1]);b.classList.add('lock');
    const res=st.run(p,S,L,G)||{},rs=b.querySelector('.res');if(runNo===1)L.xp+=10;L.runs=(L.runs||0)+1;
    rs.innerHTML=(res.html||'')+delta(before);
    if(res.msg)push(el('div','blk say',head(res.who||K().mentor)+`<div class="bub"><p>${tx(res.msg)}</p></div>`),true);
    try{rs.scrollIntoView({behavior:'smooth',block:'start'});}catch(e){}
    const again=()=>rExp(st,runNo+1,p,!!res.invalid);
    if(res.invalid){setBar({label:'다시 실험',fn:again});cur.ctl={auto(){again();}};return;}
    const more=!st.once&&runNo<(st.max||3);
    const accept=()=>{
      const b2=snap(),d=st.done?st.done(res,p,S,L,G):null;if(st.key)L[st.key]={p,res};
      if(d&&d.g!=null){L.score+=d.g;L.max+=2;}if(st.cx)G.codex.apply(null,st.cx);
      if(d&&(d.out||d.why||d.html)){push(outcome(d.g,d.out,d.why,delta(b2),d.html));setBar({label:'다음',fn:advance});}else advance();
    };
    setBar({label:st.accept||'이 결과로 진행',fn:accept,sec:more?{label:'조건 바꿔 재실험',fn:again}:null});
    cur.ctl={auto(mode){if(mode==='rand'&&more&&Math.random()<0.25)again();else accept();}};
  }
  upd();
  cur.ctl={auto(mode){
    const src=(fix||mode==='best')?(val(st.best)||{}):mode==='worst'?(val(st.worst)||{}):null;
    ctl.forEach(c=>{const os=val(c.o);if(src&&src[c.id]!=null)p[c.id]=src[c.id];else if(!src)p[c.id]=os[Math.floor(Math.random()*os.length)][0];else if(p[c.id]==null)p[c.id]=os[0][0];});
    run();
  }};
}
function rMulti(st){
  const L=cur.L,items=val(st.items),b=el('div','blk ask multi'),sel=new Set(),min=st.min||1,max=val(st.max);
  b.innerHTML=`<p class="q">${tx(val(st.q))}</p><div class="opts">${items.map(it=>`<div class="opt chk" role="button" tabindex="0"><span class="ol">${tx(it.l)}${it.cost?`<em>${it.cost}만원</em>`:''}</span>${it.d?`<span class="od">${tx(it.d)}</span>`:''}</div>`).join('')}</div><p class="cost"></p>`;
  push(b);
  const total=()=>[...sel].reduce((s,i)=>s+(items[i].cost||0),0);
  const paid=items.some(it=>it.cost),upd=()=>{const n=sel.size;b.querySelector('.cost').textContent=`${n}개 선택 (최대 ${max})`+(paid?` · ${fmt(total())}만원`:'');setBar({label:st.go||'이 구성으로 시험',fn:confirm,off:n<min||n>max});};
  const toggle=i=>{if(i<0||b.classList.contains('lock'))return;if(sel.has(i))sel.delete(i);else{if(sel.size>=max)return;sel.add(i);}b.querySelectorAll('.opt').forEach((e,j)=>e.classList.toggle('on',sel.has(j)));upd();};
  b.querySelectorAll('.opt').forEach((e,i)=>{e.onclick=()=>toggle(i);});
  function confirm(){
    if(sel.size<min)return;const before=snap();b.classList.add('lock');G.spend(total(),0);
    const ids=[...sel].sort((x,y)=>x-y).map(i=>items[i].id),d=st.done(ids,S,L,G)||{};if(st.key)L[st.key]=ids;
    if(d.g!=null){L.score+=d.g;L.max+=2;}L.xp+=10;if(st.cx)G.codex.apply(null,st.cx);
    push(outcome(d.g,d.out,d.why,delta(before),d.html));setBar({label:'다음',fn:advance});
  }
  upd();
  cur.ctl={auto(mode){
    const bb=val(st.best),ww=val(st.worst);let ids;if(mode==='best'&&bb)ids=bb;else if(mode==='worst')ids=ww||items.slice(-min).map(x=>x.id);else ids=R.shuffle(items.map(x=>x.id)).slice(0,min+Math.floor(Math.random()*(max-min+1)));
    ids.forEach(id=>toggle(items.findIndex(x=>x.id===id)));confirm();
  }};
}
function rAssign(st){
  const L=cur.L,rows=val(st.rows),opts=val(st.opts)||[],ro=r=>r.opts||opts,b=el('div','blk ask assign'),map={};
  b.innerHTML=`<p class="q">${tx(val(st.q))}</p>${st.pre?val(st.pre):''}${rows.map((r,ri)=>`<div class="arow"><div class="al"><b>${r.l}</b>${r.d?`<i>${r.d}</i>`:''}</div><div class="seg" data-r="${ri}">${ro(r).map((o,oi)=>`<button type="button" data-o="${oi}">${o[1]}</button>`).join('')}</div></div>`).join('')}<p class="cost"></p>`;
  push(b);
  const dup=()=>{if(!st.uniq)return false;const vs=Object.keys(map).map(k=>map[k]);return new Set(vs).size<vs.length;};
  const full=()=>rows.every(r=>map[r.id]!=null);
  const upd=()=>{b.querySelector('.cost').textContent=dup()?'같은 것을 두 번 골랐어요. 하나씩만 쓸 수 있어요.':'';setBar({label:st.go||'이렇게 정해요',fn:confirm,off:!full()||dup()});};
  const set=(ri,oi)=>{if(oi<0||b.classList.contains('lock'))return;map[rows[ri].id]=ro(rows[ri])[oi][0];b.querySelectorAll('.seg')[ri].querySelectorAll('button').forEach((x,j)=>x.classList.toggle('on',j===oi));upd();};
  b.querySelectorAll('.seg button').forEach(btn=>{btn.onclick=()=>set(+btn.parentNode.dataset.r,+btn.dataset.o);});
  function confirm(){
    if(!full()||dup())return;const before=snap();b.classList.add('lock');
    const d=st.done(Object.assign({},map),S,L,G)||{};if(st.key)L[st.key]=Object.assign({},map);
    if(d.g!=null){L.score+=d.g;L.max+=2;}L.xp+=d.g===2?15:d.g===1?8:3;if(st.cx)G.codex.apply(null,st.cx);
    push(outcome(d.g,d.out,d.why,delta(before),d.html));setBar({label:'다음',fn:advance});
  }
  upd();
  cur.ctl={auto(mode){
    let m=mode==='best'?val(st.best):mode==='worst'?val(st.worst):null;
    if(!m){m={};if(st.uniq){const vs=R.shuffle(opts.map(o=>o[0]));rows.forEach((r,i)=>{m[r.id]=vs[i%vs.length];});}else rows.forEach(r=>{m[r.id]=R.pick(ro(r))[0];});}
    rows.forEach((r,ri)=>set(ri,ro(r).findIndex(o=>o[0]===m[r.id])));confirm();
  }};
}
/* ── 결재(보스) ── */
function gz(){
  const L=cur.L,e=$('#gz');if(!e)return;const s=Math.round(clamp(L.sus,0,100)),m=Math.round(clamp(L.me,0,100));
  e.innerHTML=`<div><span>상대의 의심</span><div class="gbar sus"><i style="width:${s}%"></i></div><b>${s}</b></div><div><span>내 멘탈</span><div class="gbar me"><i style="width:${m}%"></i></div><b>${m}</b></div>`;
}
function rObj(st){
  const L=cur.L,e=st.ev(S),b=el('div','blk ask obj'),os=R.shuffle(st.opts),Dd=D();
  b.innerHTML=head(cur.st.boss)+`<p class="q">${tx(val(st.q))}</p>${e.reveal?`<p class="reveal">${tx(e.reveal)}</p>`:''}<div class="ev"><b>내 자료</b>${tx(e.text)}</div><div class="opts">${os.map(o=>`<div class="opt" role="button" tabindex="0"><span class="ol">${tx(o.l)}</span></div>`).join('')}</div>`;
  push(b);let sel=-1;
  const pick=i=>{if(b.classList.contains('lock'))return;sel=i;b.querySelectorAll('.opt').forEach((x,j)=>x.classList.toggle('on',j===i));setBar({label:'이렇게 답해요',fn:confirm});};
  b.querySelectorAll('.opt').forEach((x,i)=>{x.onclick=()=>pick(i);});
  function confirm(){
    if(sel<0)return;b.classList.add('lock');const k=os[sel].k,w=L.w||11;let g,ds,dm,msg;
    if(k==='cite'){if(e.lvl===2){g=2;ds=-Dd.cite*w;dm=0;msg=st.win;}else if(e.lvl===1){g=1;ds=-0.3*w;dm=-8;msg=st.part;}else{g=0;ds=0.5*w;dm=-16;msg=st.lose;}}
    else if(k==='admit'){
      if(e.lvl===2){g=1;ds=-0.6*w;dm=0;msg='충분한 자료를 가지고도 스스로 깎아내렸어요. 상대가 자료를 넘겨 보다가 말해요. "이 정도면 됐는데, 왜 부족하다고 하지?"';}
      else if(e.lvl===1){g=2;ds=-Dd.admit*w;dm=-2;msg='부족한 지점을 먼저 짚고 보완 계획을 냈어요. 상대가 계획서에 날짜를 적어요.';}
      else{g=1;ds=0;dm=-6;msg='근거가 없다는 것을 숨기지 않았어요. 의심은 줄지 않았고, 보완 항목으로 적혔어요.';}
    }else{g=0;ds=0.9*w;dm=-18;G.trust(-5);msg=st.blf||'말이 길어질수록 상대의 표정이 굳어요. "자료로 답하세요."';}
    L.sus=clamp(L.sus+ds,0,120);L.me=clamp(L.me+dm,0,100);if(g<2)L.weak.push(st.name);
    L.score+=g;L.max+=2;L.xp+=g===2?18:g===1?10:4;if(st.cx)G.codex.apply(null,st.cx);gz();
    push(outcome(g,msg,st.lesson,'','',['방어 성공','절반의 방어','방어 실패']));
    setBar({label:'다음',fn:()=>{if(L.me<=0)cur.i=cur.steps.length-2;advance();}});
  }
  setBar({label:'이렇게 답해요',fn:confirm,off:true});
  cur.ctl={auto(mode){const k=mode==='best'?(e.lvl===2?'cite':'admit'):mode==='worst'?'bluff':R.pick(['cite','admit','bluff']);pick(os.findIndex(o=>o.k===k));confirm();}};
}
function rVerdict(st){
  const L=cur.L,ch=cur.st.ch,v=L.me<=0?'반려':L.sus<=D().appr?'승인':L.sus<=D().cond?'조건부 승인':'반려';
  L.verdict=v;S.flags['v'+ch]=v;S.flags['weak'+ch]=[...new Set(L.weak)];
  const cls=v==='승인'?'ok':v==='반려'?'rej':'cond';
  push(el('div','blk verdict-blk',`<div class="stamp ${cls}">${v}</div><p>${tx(L.me<=0?st.text.ko:st.text[v])}</p>${L.weak.length?`<h4>보완 항목</h4><ul>${S.flags['weak'+ch].map(w=>`<li>${w}</li>`).join('')}</ul>`:''}`));
  cur.ctl=null;setBar({label:'결재 종료',fn:advance});
}

/* ── 단계 종료와 장 전환 ── */
function finish(){
  const st=cur.st,L=cur.L;
  if(st.scene){S.seen[st.id]=1;addXp(L.xp);hud();return afterStage(st);}
  const pct=L.max?L.score/L.max:1,grade=pct>=0.9?'S':pct>=0.75?'A':pct>=0.55?'B':'C';
  const gain=Math.round(L.xp+(st.event?0:{S:40,A:30,B:20,C:10}[grade])),ups=addXp(gain);
  if(st.event){S.evDone[st.id]=1;S.evq=S.evq.filter(id=>'ev:'+id!==st.id);}else S.done[st.id]={pct:Math.round(pct*100),grade,hints:L.hints};
  const cxl=L.cx.map(id=>`<li>${AQ.codex[id].t}</li>`).join('');
  setBar({label:'다음',off:true});hud();
  openSheet(`<p class="eyebrow">${st.event?'돌발 사건 종료':st.cls?'직무 과제 완료':'단계 완료'}</p><h2>${st.title}</h2>${st.event?'':`<div class="seal big g${grade}">${grade}</div><p class="pct">판단 점수 ${Math.round(pct*100)}점</p>`}<p class="gain">경험치 +${gain}${ups?` · <b>레벨 업, Lv.${S.lvl}</b>`:''}</p>${cxl?`<h3>${K().noteName}에 새로 적은 것</h3><ul class="cxl">${cxl}</ul>`:''}`,{close:'계속',onClose:()=>afterStage(st)});
}
function afterStage(st){
  if(st.boss)return chapterEnd(st.ch);
  if(!st.event&&!st.scene)S.evNext=S.evAt.indexOf(st.id)>=0&&S.evq.length?S.evq[0]:null;
  next();
}
function pendingScene(){return AQ.scenes.find(s=>s.ch===S.ch&&!S.seen[s.id]&&forMe(s)&&s.when(S));}
/* 막간 → 돌발 사건 → 지도 순으로 넘어간다. 결재 없이 끝나는 장(autoEnd)은 단계를 다 마치면 여기서 닫는다. 이어하기도 여기로 들어온다 */
function next(){
  const sc=pendingScene();if(sc)return startStage(sc.id);
  if(S.evNext){const id='ev:'+S.evNext;S.evNext=null;if(!S.evDone[id]&&AQ.byId[id])return startStage(id);}
  if(K().autoEnd&&visStages(S.ch).every(s=>S.done[s.id]))return chapterEnd(S.ch);
  showMap();
}
/* 장을 닫는다. 마지막 장이면 엔딩으로 가고, 아니면 캠페인의 정리 화면을 보여 준 뒤 다음 장을 연다 */
function chapterEnd(ch){
  const k=K(),list=visStages(ch),avg=Math.round(list.reduce((a,s)=>a+(S.done[s.id]?S.done[s.id].pct:0),0)/(list.length||1));
  S.flags['avg'+ch]=avg;S.flags['day'+ch]=S.day;S.flags['dl'+ch]=S.deadline;
  if(ch>=k.lastCh)return ending();
  const go=()=>{S.ch=ch+1;if(k.setupChapter)k.setupChapter(S,ch+1);queueEvents(ch+1);next();};
  const r=k.chapterEnd?k.chapterEnd(S,ch,avg):null;
  if(r)openSheet(r.html,{close:r.close,onClose:go});else go();
}
function ending(){
  const k=K();S.ended=true;save();keepRecord(k,S);show('scr-end');
  $('#btnEndCodex').textContent=k.noteName;$('#btnEndCodex').hidden=!cxIds().length;
  $('#endBody').innerHTML=k.end(S);
}

/* ── 본편 캠페인 ── 여기부터 등록까지는 본편에만 해당한다. 본편의 시트(assaySheet)는 지도 절에 있다 */
const TK=()=>AQ.tk(S);
const CH={1:{get name(){return TK().ch[1].name;},get sub(){return TK().ch[1].sub;}},2:{get name(){return TK().ch[2].name;},get sub(){return TK().ch[2].sub;}}};
function mainState(b){
  b.track=AQ.trackFor(b.cls);
  const Dd=AQ.diff[b.diff],sc=AQ.makeScenario(b.diff);
  const st=Object.assign(b,{sc,budget:Dd.budget[0],deadline:Dd.deadline[0],trust:Dd.trust,
    assay:{target:null,region:null,F:null,R:null,P:null,ta:60,cF:300,cR:300,under:0,over:0,mg:null,ext:0,pboost:0,cpg:1,inc0:0,snp:0,taOpt:sc.taOpt,mgOpt:sc.mgOpt,d:{dimer:0,xr:0,incl:0,long:0,lowsig:0,grun:0,tmgap:0},known:{},doc:{}},
    multi:{dyes:{},passive:null,sets:Object.assign({},sc.top),mmix:'std',pc:'400',comp:false,plim:400,enz:1,d:{xd:0,xt:1,cmp:2,rox:0},known:{}}});
  const tr=AQ.tracks[st.track];if(tr.init)tr.init(st);   // 과제마다 시나리오를 손본다(근연종 이름 등)
  return st;
}
function mainSpend(s,b,d){if(b>s.budget){s.budget+=600;s.trust=Math.max(0,s.trust-6);s.loans++;G.note('예산이 바닥났어요. 추가 예산 품의를 올렸어요. 예산 +600만원, 신뢰 −6.');}s.budget-=b;s.day+=d;}
function mainSetup(s,n){
  const v=s.flags.v1,Dd=AQ.diff[s.diff];s.budget+=Dd.budget[n-1];s.day=0;s.deadline=Dd.deadline[n-1]-(v==='조건부 승인'?5:v==='반려'?10:0);
  if(v==='반려')s.trust=clamp(s.trust-8,0,100);
  const d=s.assay.d;s.flags.legacy=Object.keys(d).some(k=>d[k]>0)?1:0;
}
function mainChapterEnd(s,ch,avg){
  const v=s.flags['v'+ch],cls=v==='승인'?'ok':v==='반려'?'rej':'cond';
  const tail=v==='승인'?TK().kitShort+'는 시제품 생산으로 넘어갔어요.':v==='반려'?'보완 실험을 하면서 다음 과제를 병행해요. 2장의 기한이 10일 줄어들어요.':'보완 항목을 처리하면서 다음 과제를 병행해요. 2장의 기한이 5일 줄어들어요.';
  return {html:`<p class="eyebrow">1장 종료</p><h2>${TK().kit1}</h2><div class="stamp ${cls}">${v}</div><table class="spec wide"><tr><th>평균 판단 점수</th><td>${avg}점</td></tr><tr><th>소요</th><td>${s.day}일 / 기한 ${s.deadline}일</td></tr><tr><th>남은 예산</th><td>${fmt(s.budget)}만원</td></tr></table><p>${tail}</p><p class="mute">남은 예산은 2장으로 넘어가요. 1장 어세이의 약점도 그대로 따라가요.</p>`,close:'2장으로'};
}
const mainLeft=s=>Object.keys(s.assay.d).filter(k=>s.assay.d[k]).concat((s.track||'mol')==='mol'?Object.keys(s.multi.d).filter(k=>s.multi.d[k]):[]);   // 끝까지 남은 약점
function mainEnd(){
  if(TK().end)return TK().end(S);
  const f=S.flags,vs={'승인':6,'조건부 승인':-2,'반려':-14},late=(f.day1>f.dl1?3:0)+(f.day2>f.dl2?3:0),both=f.v1==='승인'&&f.v2==='승인',total=(f.avg1+f.avg2)/2+((vs[f.v1]||0)+(vs[f.v2]||0))/2-S.loans*3-late;
  const rank=total>=90&&both?['S','수석 연구원감이에요.']:total>=76?['A','과제를 믿고 맡길 수 있어요.']:total>=60?['B','한 사이클 더 돌면 돼요.']:['C','다시 처음부터. 이번에는 NTC부터.'];
  const st=k=>`<span class="stamp sm ${f[k]==='승인'?'ok':f[k]==='반려'?'rej':'cond'}">${f[k]}</span>`;
  const weak=AQ.stages.slice().sort((a,b)=>a.ch-b.ch||a.o-b.o).filter(s=>S.done[s.id]&&(S.done[s.id].grade==='B'||S.done[s.id].grade==='C')).map(s=>`<li>${s.ch}장 · ${s.title} <i>${S.done[s.id].pct}점</i></li>`).join('');
  const left=mainLeft(S).map(k=>`<li><b>${AQ.debuffs[k].n}</b>${AQ.debuffs[k].d}</li>`).join('');
  const ids=cxIds(),got=ids.filter(i=>S.codex[i]).length,all=ids.length;
  const check=['NTC 없는 런은 버리는 런이에요.','타깃의 특이도는 조건이 아니라 서열로 얻어요.','프로브 방식에서도 다이머는 감도를 깎아요.','효율은 표준곡선의 기울기로, 5포인트 3반복 이상으로 말해요.','LoD는 한 번의 양성이 아니라 20반복 이상의 양성률이에요.','배타성 패널에는 가장 틀리기 쉬운 근연종을 고농도로 넣어요.','찾지 못한 문제는 심사에서 남이 찾아요.','멀티플렉스의 성능은 멀티플렉스 조성에서 다시 재요.','표적 음성에 내부대조까지 음성이면 음성이 아니라 무효예요.','뺀 데이터는 뺀 이유와 함께 남겨요.'];
  const stp=k=>`<span class="stamp sm ${f[k]==='승인'?'ok':f[k]==='반려'?'rej':'cond'}" style="margin:0">${f[k]==='조건부 승인'?'조건부':f[k]}</span>`;
  return `<p class="eyebrow">개발 완료 보고서</p><h1 class="end-h">${esc(S.name)}</h1><p class="mute">${AQ.classes[S.cls].name} · ${D().n} · Lv.${S.lvl}</p><div class="doc"><table class="appr" aria-label="결재란"><tr><th>담당</th><th>책임</th><th>QA</th><th>심사</th></tr><tr><td><span class="seal sm">${esc(S.name.slice(0,1))}</span></td><td><span class="seal sm">서</span></td><td>${stp('v1')}</td><td>${stp('v2')}</td></tr></table></div><div class="seal big g${rank[0]}">${rank[0]}</div><p class="end-rank">${rank[1]}</p>
  <table class="spec wide"><tr><th>1장 결재</th><td>${st('v1')} 평균 ${f.avg1}점 · ${f.day1}일 / ${f.dl1}일</td></tr><tr><th>2장 결재</th><td>${st('v2')} 평균 ${f.avg2}점 · ${f.day2}일 / ${f.dl2}일</td></tr><tr><th>남은 예산</th><td>${fmt(S.budget)}만원${S.loans?' · 추가 품의 '+S.loans+'회':''}</td></tr><tr><th>신뢰</th><td>${S.trust}</td></tr><tr><th>연구노트</th><td>${got} / ${all} 항목</td></tr></table>
  ${weak?`<h3>다시 보면 좋은 단계</h3><ul class="plain">${weak}</ul>`:''}${left?`<h3>끝까지 남은 약점</h3><ul class="deb">${left}</ul>`:'<h3>끝까지 남은 약점</h3><p class="mute">없어요. 깨끗한 키트예요.</p>'}
  ${AQ.epilogue(S)}<h3>실전 체크리스트</h3><ol class="check">${check.map(c=>`<li>${c}</li>`).join('')}</ol>
  <p class="mute">이 게임의 병원체, 서열, 수치는 가상이고 모델은 단순화한 거예요. 실제 개발에서는 해당 가이드라인과 사내 절차를 따라요.</p>`;
}
/* 캠페인이 엔진에 알려 주는 것. 항목의 뜻은 README의 「캠페인을 더하는 법」에 있다. 타이틀과 시작 화면의 문구(title, start)는 boot가 index.html에서 읽어 채운다 */
CAMPS.main={
  id:'main',name:'본편',ready:true,save:'assay-quest-v2',sv:2,ch:CH,get lastCh(){return TK().lastCh||2;},
  classes:AQ.classes,statInfo:AQ.statInfo,stats:{hand:1,design:1,read:1,clean:1},mentor:'seo',
  clsQuiz:'전공 문제',quizStat:'read',quizNote:n=>`해석력으로 오답 ${n}개를 지웠어요.`,warnStat:'design',
  lab:{b:'예산',bu:'만원',d:'일정',du:'일',t:'신뢰'},
  hud:s=>[{l:'예산',v:fmt(s.budget),u:'만원'},{l:'일정',v:s.day,u:'/ '+s.deadline+'일',over:s.day>s.deadline},{l:'신뢰',v:s.trust}],
  meta:s=>`기한 ${s.deadline}일 가운데 ${s.day}일 사용`,
  sheetName:'어세이 시트',sheet:assaySheet,noteName:'연구노트',noteHint:'맡은 과제와 전공에 따라 열리는 항목이 달라요.',shopName:'장비와 시약',
  newState:mainState,spend:mainSpend,setupChapter:mainSetup,chapterEnd:mainChapterEnd,end:mainEnd,
  record:s=>({name:s.name,cls:s.cls,diff:s.diff,v:[s.flags.v1,s.flags.v2],deb:mainLeft(s)})
};
/* 다른 캠페인의 파일이 쓰는 엔진 도구 */
AQ.E={$,el,fmt,esc,tx,clamp,openSheet,hud,record,notes:cxIds};

/* ── 자동 플레이 (검증용) ── */
AQ.bot=function(mode,cls,stop,diff,camp){
  let n=0;
  while(n++<12000){
    if(stop&&stop(S,cur))break;
    if(!$('#sheet').hidden){const s=$('#sheetCard [data-stat]:not([disabled])');if(s&&S&&S.sp>0){s.click();continue;}const c=$('#sheetCard [data-close]');if(c){c.click();continue;}break;}
    if(!$('#scr-title').hidden){const c=camp&&$(`#campList [data-camp="${camp}"]`);if(c&&!c.classList.contains('on'))c.click();$('#btnNew').click();continue;}
    if(!$('#scr-new').hidden){if(cls){const c=$(`#clsList [data-cls="${cls}"]`);if(c)c.click();}if(diff){const d=$(`#diffList [data-diff="${diff}"]`);if(d)d.click();}$('#btnGo').click();continue;}
    if(!$('#scr-end').hidden)break;
    if(!$('#scr-map').hidden){const o=$('#mapBody .node.open');if(!o)break;o.click();continue;}
    if(!$('#scr-stage').hidden){
      if(cur&&cur.ctl&&cur.ctl.auto){const a=cur.ctl.auto;cur.ctl=null;a(mode==='mix'?(Math.random()<0.72?'best':'rand'):mode);continue;}
      if(barFn&&!$('#barMain').disabled){const f=barFn;f();continue;}
      break;
    }
    break;
  }
  return {steps:n,ended:!$('#scr-end').hidden,state:S,at:cur?cur.st.id+'#'+cur.i:null};
};
AQ.state=()=>S;

/* ── 시작 ── */
function boot(data){
  if(data&&data.save)mem=typeof data.save==='string'?{[CAMPS.main.save]:data.save}:data.save;
  AQ.byId={};AQ.stages.forEach(s=>{if(s.o==null)s.o=+s.id.split('-')[1];AQ.byId[s.id]=s;});AQ.events.forEach(e=>{AQ.byId['ev:'+e.id]=evStage(e);});AQ.scenes.forEach(s=>{AQ.byId[s.id]=Object.assign({scene:true},s);});
  try{localStorage.removeItem('assay-quest-v1');}catch(e){}
  const inMain=x=>(x.camp||'main')==='main';
  /* 타이틀의 분량: 단계는 준비된 과제마다 한 판의 수를 세어 가장 적은 것과 많은 것, 문제·사건·노트는 준비된 과제의 것까지 */
  const live=x=>!x.track||[].concat(x.track).some(t=>AQ.tracks[t]&&AQ.tracks[t].ready);
  const perTrack=Object.keys(AQ.tracks).filter(t=>AQ.tracks[t].ready).map(t=>AQ.stages.filter(s=>inMain(s)&&(!s.cls||s.cls===t)&&(!s.track||[].concat(s.track).indexOf(t)>=0)).length),lo=Math.min.apply(null,perTrack),hi=Math.max.apply(null,perTrack);
  $('#cntStage').textContent=lo===hi?hi:lo+'~'+hi;$('#cntEvent').textContent=AQ.events.filter(e=>inMain(e)&&live(e)).length;$('#cntCodex').textContent=Object.keys(AQ.codex).filter(i=>inMain(AQ.codex[i])&&live(AQ.codex[i])).length;$('#cntBank').textContent=AQ.bank.filter(q=>inMain(q)&&live(q)).length;
  /* 본편의 타이틀과 시작 화면 문구는 index.html에 적힌 그대로다. 다른 캠페인은 자기 title과 start로 그 자리를 덮는다 */
  CAMPS.main.title={eyebrow:$('#tEyebrow').innerHTML,lede:$('#tLede').innerHTML,rows:$('#tRows').innerHTML,note:$('#tNote').innerHTML};
  CAMPS.main.start={eyebrow:$('#nEyebrow').innerHTML,h:$('#nTitle').innerHTML,cls:$('#nCls').innerHTML,note:$('#nNote').innerHTML,go:$('#btnGo').innerHTML};
  /* 이 변경 전에 끝낸 판이 저장에 남아 있으면 요약을 만들어 둔다 */
  Object.keys(CAMPS).forEach(id=>{if(CAMPS[id].record&&!record(id)){const o=load(id);if(o&&o.ended)keepRecord(CAMPS[id],o);}});
  const ids=['main'].concat(Object.keys(CAMPS).filter(id=>id!=='main'&&CAMPS[id].ready));
  let camp=null,diff='mid',cls=null;
  const mark=(box,key,v)=>$(box).querySelectorAll('[data-'+key+']').forEach(x=>x.classList.toggle('on',x.dataset[key]===v));
  /* 본편에서 출신마다 과제가 다를 때(준비된 과제가 둘 이상일 때)만 맡을 과제를 적어 준다 */
  const task=(id,c)=>{if(id!=='main'||!AQ.tracks||Object.keys(AQ.tracks).filter(t=>AQ.tracks[t].ready).length<2)return '';return `<span class="od task">과제: ${AQ.tracks[AQ.trackFor(c)].task}</span>`;};
  /* 캠페인을 고른다. 타이틀의 소개와 시작 화면의 난이도·출신 목록이 그 캠페인 것으로 바뀐다 */
  function pickCamp(id){
    id=ids.indexOf(id)>=0?id:'main';
    if(id!==camp){
      camp=id;const k=CAMPS[id],t=k.title,n=k.start,dt=k.diff||AQ.diff;diff='mid';cls=Object.keys(k.classes)[0];
      mark('#campList','camp',id);
      $('#tEyebrow').innerHTML=t.eyebrow;$('#tLede').innerHTML=t.lede;$('#tRows').innerHTML=Array.isArray(t.rows)?t.rows.map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join(''):t.rows;$('#tNote').innerHTML=t.note;
      $('#nEyebrow').innerHTML=n.eyebrow;$('#nTitle').innerHTML=n.h;$('#nCls').innerHTML=n.cls;$('#btnGo').innerHTML=n.go;
      $('#diffList').innerHTML=Object.keys(dt).map(d=>`<div class="opt${d===diff?' on':''}" role="button" tabindex="0" data-diff="${d}"><span class="ol">${dt[d].n}</span><span class="od">${dt[d].d}</span></div>`).join('');
      $('#clsList').innerHTML=Object.keys(k.classes).map(c=>`<div class="opt${c===cls?' on':''}" role="button" tabindex="0" data-cls="${c}"><span class="ol">${k.classes[c].name}<em>${k.statInfo[k.classes[c].stat][0]} +1</em></span><span class="od">${k.classes[c].desc}</span>${task(id,c)}</div>`).join('');
    }
    $('#btnCont').hidden=!load(camp);
  }
  $('#campList').innerHTML=ids.map(id=>`<button type="button" data-camp="${id}">${CAMPS[id].name}</button>`).join('');$('#campList').hidden=ids.length<2;
  $('#campList').addEventListener('click',e=>{const b=e.target.closest('[data-camp]');if(b)pickCamp(b.dataset.camp);});
  $('#diffList').addEventListener('click',e=>{const o=e.target.closest('[data-diff]');if(!o)return;diff=o.dataset.diff;mark('#diffList','diff',diff);});
  $('#clsList').addEventListener('click',e=>{const o=e.target.closest('[data-cls]');if(!o)return;cls=o.dataset.cls;mark('#clsList','cls',cls);});
  let last=null;try{last=localStorage.getItem(LAST);}catch(e){}
  pickCamp(last);
  $('#btnNew').onclick=()=>{const n=CAMPS[camp].start;$('#nNote').innerHTML=typeof n.note==='function'?n.note():n.note;show('scr-new');};
  $('#btnCont').onclick=()=>{S=load(camp);if(!S)return;if(S.ended)ending();else next();};
  $('#btnGo').onclick=()=>{S=newGame(camp,$('#inName').value.trim().slice(0,12),cls,diff);queueEvents(1);next();};
  $('#btnBack').onclick=()=>show('scr-title');
  $('#mapBody').addEventListener('click',e=>{if(e.target.closest('[data-home]')){save();pickCamp(S.camp);show('scr-title');return;}const n=e.target.closest('.node.open');if(n)startStage(n.dataset.id);});
  $('#tSheet').onclick=()=>openSheet(K().sheet(S));
  $('#tCodex').onclick=()=>openSheet(codexSheet());
  $('#tShop').onclick=()=>openSheet(shopSheet());
  $('#tStat').onclick=()=>openSheet(statSheet());
  let tap=0;const fresh=()=>{const n=Date.now();if(n-tap<250)return false;tap=n;return true;};
  $('#barMain').onclick=()=>{if(barFn&&fresh()){const f=barFn;f();}};
  $('#barSec').onclick=()=>{if(secFn&&fresh()){const f=secFn;f();}};
  $('#sheet').addEventListener('click',e=>{
    const t=e.target.closest('[data-close],[data-buy],[data-stat]');if(!t||t.disabled)return;const keep=sheetClose;
    if(t.dataset.buy){const k=t.dataset.buy,pk=AQ.perks[k];if(!S.perks[k]&&S.budget>=pk.cost){S.budget-=pk.cost;S.perks[k]=1;hud();save();openSheet(shopSheet(),{onClose:keep});}return;}
    if(t.dataset.stat){const k=t.dataset.stat;if(S.sp>0&&S.stats[k]<5){S.stats[k]++;S.sp--;save();openSheet(statSheet(),{onClose:keep});if(!$('#scr-map').hidden){$('#tStat').textContent=S.sp>0?`능력치 +${S.sp}`:'능력치';$('#tStat').classList.toggle('hot',S.sp>0);}}return;}
    closeSheet();
  });
  $('#btnEndCodex').onclick=()=>openSheet(codexSheet());
  $('#btnRestart').onclick=()=>{const c=S.camp;wipe(c);S=null;pickCamp(c);show('scr-title');};
  document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('opt')){e.preventDefault();e.target.click();}});
  try{if(window.claude&&window.claude.hot&&window.claude.hot.snapshot)window.claude.hot.snapshot(()=>({save:mem}));}catch(e){}
  show('scr-title');
}
if(window.claude&&window.claude.hot&&window.claude.hot.ready)window.claude.hot.ready(boot);else boot(window.claude&&window.claude.hot&&window.claude.hot.data||{});
})();
