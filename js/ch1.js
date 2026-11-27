/* 어세이 퀘스트 · 1장 싱글플렉스: 녹시박터 검출 키트. 병원체와 서열은 모두 가상이다. */
(function(){
'use strict';
const AQ=window.AQ,P=AQ.P,M=AQ.M,R=AQ.R,C=AQ.C;
AQ.stages=AQ.stages||[];
const add=s=>AQ.stages.push(s);
const say=(who,...lines)=>({t:'say',who,lines});
const f1=x=>x.toFixed(1),f2=x=>x.toFixed(2);

/* 문제 올리고를 좋은 후보로 교체한다 */
function redesign(S,what){
  const A=S.assay,d=A.d;
  if(what!=='probe'){d.dimer=0;d.grun=0;d.tmgap=0;d.long=0;A.F='새 F';A.R='새 R';A.ext=0;if(A.snp){A.snp=0;d.incl=A.inc0;if(!d.incl)delete A.known.incl;}['dimer','grun','tmgap','long'].forEach(k=>{delete A.known[k];});}
  if(what!=='primer'){d.lowsig=0;A.P='새 P';A.pboost=0;delete A.known.lowsig;}
}
AQ.redesign=redesign;
const D=S=>AQ.D(S);
const gene=S=>S.sc.genes.find(g=>g.id===S.assay.target)||{kind:'',n:'미정',cpg:1};
const win=S=>S.sc.wins.find(w=>w.k===S.assay.region)||{role:''};
AQ.gene=gene;AQ.win=win;

/* ── 1-1 타깃 고르기. 후보 유전자와 정렬 구간은 시나리오가 만든다 ── */
function alignHtml(S){
  const lab=['표준주','국내주 1','국내주 2','해외주 1','해외주 2'],ws=S.sc.wins;
  return ws.map((w,i)=>P.align({title:'구간 '+w.k,note:i===ws.length-1?'각 구간의 왼쪽이 5′, 오른쪽 끝이 프라이머의 3′ 끝이에요.':'',rows:w.t.map((s,j)=>({label:lab[j],seq:s,g:'tg'})).concat(w.n.map((s,j)=>({label:S.sc.nb[j],seq:s,g:'nb'})))})).join('');
}
const RG={
  shared:{g:0,d:'표적 균주 모두 같아요. 근연종과도 거의 같아요.',out:()=>'표적은 다 잡아요. 근연종도 잡아요. 이 구간은 두 종이 함께 가진 보존 영역이에요.',fx:A=>{A.d.xr=2;}},
  variant:{g:0,d:'근연종과 차이가 커요. 표적 균주 2주에 변이가 있어요.',out:()=>'근연종과는 확실히 달라요. 그런데 표적 균주 둘이 3′ 끝 자리에 변이를 가지고 있어요. 그 균주에서는 연장이 시작되지 않아요.',fx:A=>{A.inc0=Math.max(A.inc0,1);A.d.incl=Math.max(A.d.incl,A.inc0);}},
  good:{g:2,d:'표적 균주 모두 같아요. 근연종과 6곳이 달라요.',out:k=>'표적 다섯은 한 글자도 다르지 않고, 근연종은 여섯 군데가 달라요. 그중 둘은 3′ 끝이에요.'+(k==='rrna'?' 거의 같은 유전자 안에서 그나마 다른 가변 구간을 찾았어요. 차이가 이 여섯 곳뿐이라 조건이 느슨해지면 근연종에도 붙어요.':''),fx:(A,k)=>{if(k==='rrna')A.d.xr=1;else if(k==='homolog')A.d.xr=0;}},
  weak5:{g:1,d:'표적 균주 모두 같아요. 근연종과는 5′ 쪽 몇 자리가 달라요.',out:()=>'표적은 모두 같고 근연종과도 달라요. 다만 다른 자리가 전부 5′ 쪽이에요. 3′ 쪽 절반은 근연종과 똑같아서, 조건이 느슨하면 근연종에서도 연장이 시작돼요.',fx:A=>{A.d.xr=Math.max(A.d.xr,1);}},
  end1:{g:1,d:'표적 균주 모두 같아요. 근연종과는 3′ 끝 한 자리가 달라요.',out:()=>'표적은 모두 같고, 근연종은 3′ 끝 한 자리가 달라요. 방향은 맞아요. 다만 한 자리 차이는 효소가 가끔 넘어가요. 근연종이 고농도로 들어오면 늦게라도 떠요.',fx:A=>{A.d.xr=Math.max(A.d.xr,1);}}
};
add({id:'1-1',ch:1,track:'mol',title:'타깃 고르기',sub:'무엇을 증폭할 것인가',days:3,goal:'녹시박터만 가진, 모든 녹시박터가 가진 서열을 찾아요.',steps:S=>{
  const sc=S.sc,dz=D(S);
  return [
    say('seo','첫 질문은 늘 같아. **무엇을 증폭할 건가.** 좋은 타깃은 표적 균주에는 전부 있고, 표적이 아닌 생물에는 없거나 달라야 해.','설계팀이 후보 유전자를 '+sc.genes.length+'개 뽑아 놨어. 표를 읽고 골라.'),
    {t:'choice',key:'target',fixed:true,q:'후보 유전자 '+sc.genes.length+'개. 어느 것을 타깃으로 삼을까요?',hint:'진단 키트가 먼저 지켜야 하는 건 특이도야. 근연종에도 있는 유전자, 일부 균주에 없는 유전자는 위험해.',
      opts:sc.genes.map(g=>({l:g.n,rows:g.rows,g:g.g,out:g.out,cx:g.cx,fx:S=>{const A=S.assay;A.target=g.id;A.cpg=g.cpg;A.d.xr=g.xr||0;A.inc0=g.incl||0;A.d.incl=A.inc0;}})),
      why:'멀티카피 타깃은 감도를 주지만, 근연종과 닮았거나 균주마다 있고 없고가 다르면 진단에는 못 써요. 감도는 나중에 조건으로 끌어올릴 수 있어도 타깃의 특이도는 설계로만 얻어요.',cx:['incl','excl']},
    say('seo','유전자를 골랐으면 그 안에서 **어느 구간**에 프라이머를 놓을지 정해. 공개된 서열을 정렬해 봤어.','위 다섯 줄이 표적 균주, 아래 두 줄이 근연종의 닮은 서열이야. 점(·)은 맨 윗줄과 같다는 뜻이고, 글자가 보이면 그 자리가 다른 거야.'),
    {t:'choice',key:'region',fixed:true,q:sc.wins.length+'개 구간 가운데 프라이머를 놓을 곳은?',pre:()=>alignHtml(S),hint:'표적 줄에는 점만, 근연종 줄에는 글자가 많이 보이는 구간을 찾아. 특히 오른쪽 끝, 3′ 쪽을 봐.',
      opts:sc.wins.map(w=>{const r=RG[w.role];return {l:'구간 '+w.k,d:dz.desc?r.d:null,g:r.g,out:S=>r.out(gene(S).kind),fx:S=>{S.assay.region=w.k;r.fx(S.assay,gene(S).kind);}};}),
      why:'프라이머 자리는 표적 안에서는 보존되고 비표적과는 달라야 해요. 차이가 3′ 끝에 있을수록 구분이 잘 돼요. 반대로 표적 균주의 변이가 3′ 끝에 걸리면 그 균주를 놓쳐요. 3′ 끝 한 자리의 차이는 연장을 늦출 뿐 완전히 막지는 못해요.',cx:['insilico','mm3']},
    {t:'draw',tag:'1-1',n:[1,2,2]}
  ];
}});

/* ── 1-2 프라이머와 프로브. 후보는 시나리오가 만든다 ── */
function applySet(S,set){const A=S.assay,d=A.d;Object.keys(set||{}).forEach(k=>{if(k==='snp'){A.snp=1;d.incl=Math.max(d.incl,1);}else d[k]=Math.max(d[k],set[k]);});}
AQ.applySet=applySet;
const cand=(key,list)=>list.map(o=>({l:o.l,rows:o.rows,g:o.g,out:o.out,fx:S=>{S.assay[key]=o.l;applySet(S,o.set);}}));
add({id:'1-2',ch:1,track:['mol','bio'],title:'프라이머와 프로브',sub:'올리고 세 개를 골라요',days:1,goal:'정방향·역방향 프라이머와 프로브를 고르고 주문해요.',steps:S=>{
  const sc=S.sc;
  return [
    say('seo','설계 프로그램이 후보를 뽑아 줬어. 프로그램은 점수만 매기고 판단은 안 해. 숫자를 읽고 골라.','프라이머 기준은 이래. 길이 18~25 nt, Tm 58~62°C, 두 프라이머의 Tm 차이 2°C 이내, GC 40~60%. 같은 염기 4개 연속은 피해. 3′ 끝끼리 강하게 붙는 후보(ΔG가 크게 음수)도 걸러.'),
    {t:'choice',key:'F',fixed:true,q:'정방향 프라이머(F)를 골라요.',hint:sc.hint.F,opts:cand('F',sc.F),why:'두 프라이머는 같은 어닐링 온도에서 일해요. Tm이 벌어지면 한쪽만 잘 붙어요. 3′ 끝은 연장이 시작되는 자리라, 여기가 지나치게 끈끈하면 엉뚱한 곳에서도 연장이 시작돼요.',cx:['primer']},
    {t:'choice',key:'R',fixed:true,q:'역방향 프라이머(R)를 골라요. 앰플리콘 길이도 여기서 정해져요.',hint:sc.hint.R,opts:cand('R',sc.R),why:'앰플리콘이 짧을수록 매 사이클 연장이 끝까지 가요. 프라이머의 3′ 끝끼리 붙으면 주형 없이도 산물이 생겨요. 그것이 프라이머 다이머예요. 같은 프라이머끼리도, 두 프라이머 사이에서도 생겨요.',cx:['amplicon','dimer']},
    say('seo','다음은 프로브. 5′에 FAM, 3′에 퀜처가 붙어. 프라이머보다 **Tm이 8~10°C 높을 것**, 5′ 끝은 G가 아닐 것. 길이는 30 nt를 넘기지 않는 게 좋아.'),
    {t:'choice',key:'P',fixed:true,q:'프로브를 골라요.',hint:sc.hint.P,opts:cand('P',sc.P),why:'프로브는 프라이머보다 먼저, 더 단단히 붙어 있어야 해요. 그래야 중합효소가 지나가며 잘라요. 짧은 프로브가 필요하면 MGB처럼 Tm을 올려 주는 변형을 써요.',cx:['probe','mgb']},
    {t:'draw',tag:'1-2',n:[1,2,3]},
    {t:'fn',run:(S,L,G)=>{G.spend(45,6);G.note('올리고 3종을 주문했어요. 합성과 배송에 6일, 45만원.');}},
    say('seo','주문 넣었어. 올리고가 오면 바로 돌려 보자.')
  ];
}});

/* ── 1-3 첫 런: SYBR Green ── */
add({id:'1-3',ch:1,track:['mol','bio','eng'],title:'첫 런',sub:'SYBR Green으로 프라이머 검증',days:1,goal:'프라이머가 산물 하나만 만드는지 멜트 커브로 확인해요.',steps:[
  say('seo',S=>(AQ.tk(S).run1||'올리고가 왔어.')+' 프로브를 쓰기 전에 **SYBR Green**으로 프라이머부터 본다. SYBR은 이중가닥이면 뭐든 빛나니까, 프라이머가 엉뚱한 걸 만들면 바로 보여.','플레이트는 네가 짜 봐. 주형은 10⁵ 카피로 줄게.'),
  {t:'exp',key:'sybr',title:'SYBR Green 런과 멜트 커브',desc:'증폭이 끝나면 온도를 올리며 산물이 녹는 지점을 봐요.',max:4,best:{ta:60,ntc:'y',rep:3},worst:{ta:56,ntc:'n',rep:2},
    ctl:[{id:'ta',l:'어닐링 온도',o:[[56,'56°C'],[58,'58°C'],[60,'60°C'],[62,'62°C']],d:60},{id:'ntc',l:'NTC (주형 없는 대조)',o:[['y','넣어요'],['n','뺀다 (웰 절약)']]},{id:'rep',l:'반복',o:[[2,'2웰'],[3,'3웰']],d:3}],
    cost:()=>[15,1],
    run:(p,S,L,G)=>{
      const a=M.assay(S.assay,{ta:p.ta}),d=S.assay.d,sd=G.sd(),base=M.ct(1e5*a.cpg,a.E),tmP=S.sc.tmP+(d.long?4:0),tmD=S.sc.tmD;
      const ser=[],lg=[{label:'주형 10⁵ 카피',color:C.ink}],pk=[{tm:tmP,h:1,w:1.1}];
      for(let i=0;i<p.rep;i++)ser.push({ct:base+R.n(0,sd),color:C.ink});
      const dm=d.dimer?Math.max(1,a.dimer):0;
      if(dm)pk.push({tm:tmD,h:0.12*dm,w:1.4});
      if(d.grun)pk.push({tm:tmP-4.5,h:p.ta>=a.T0+2?0.12:0.32,w:1.2});
      const ms=[{peaks:pk,color:C.ink}];let contam=false,nct=null;
      if(p.ntc==='y'){
        contam=G.contam(L);
        if(contam){nct=31+Math.random()*3;ms.push({peaks:[{tm:tmP,h:0.45,w:1.1}],color:C.red});}
        else if(dm){nct=38.6-2.8*dm+R.n(0,0.3);ms.push({peaks:[{tm:tmD,h:0.35+0.15*dm,w:1.4}],color:C.red});}
        else ms.push({peaks:[],color:C.red});
        ser.push({ct:nct,pl:0.55,color:C.red});lg.push({label:'NTC',color:C.red});
      }
      const html=P.amp({title:'SYBR Green · 어닐링 '+p.ta+'°C',series:ser,legend:lg})+P.melt({title:'멜트 커브',series:ms,legend:lg});
      if(p.ntc!=='y')return {html,invalid:true,msg:'NTC가 없네. 이 신호가 주형에서 온 건지, 오염이나 다이머에서 온 건지 지금은 구분할 방법이 없어. **NTC 없는 런은 버리는 런이야.** 다시 돌려.'};
      if(contam){G.codex('carry');return {html,invalid:true,msg:'NTC가 떴고, 멜트 피크가 산물과 같은 온도야. 다이머가 아니라 **오염**이다. 벤치와 피펫을 닦고 시약을 새로 뜯어서 다시 돌려.'};}
      if(dm)G.know('dimer');if(d.grun)G.know('grun');
      return {html,data:{dimer:dm,grun:d.grun,ta:p.ta}};
    },
    done:(res,p,S)=>{S.assay.ta=p.ta;return null;},cx:['sybr','melt','ntc','ct']},
  {t:'quiz',q:'옆자리 지우의 플레이트예요. NTC가 Ct 34에서 떴고, NTC의 멜트 피크는 74°C 하나예요. 주형 웰의 피크는 84°C예요. NTC의 신호는 무엇일까요?',
    plot:()=>P.melt({title:'지우의 멜트 커브',series:[{peaks:[{tm:84,h:1,w:1.1}],color:C.ink},{peaks:[{tm:74,h:0.5,w:1.4}],color:C.red}],legend:[{label:'주형 웰',color:C.ink},{label:'NTC',color:C.red}]}),
    opts:[{l:'프라이머 다이머',ok:true},{l:'주형이나 증폭 산물의 오염'},{l:'프로브가 분해되어 생긴 신호'}],why:'오염이라면 NTC의 산물이 주형 웰과 같은 84°C에서 녹아요. 더 낮은 온도의 피크는 더 짧은 산물, 프라이머끼리 만든 다이머예요. SYBR 반응에는 프로브가 없어요.',cx:['dimer']},
  {t:'choice',if:(S,L)=>!!(L.sybr.res.data.dimer||L.sybr.res.data.grun),
    q:(S,L)=>{const d=L.sybr.res.data;return '내 플레이트에서 '+[d.dimer?'**NTC의 늦은 증폭과 '+S.sc.tmD+'°C 피크**(다이머)':'',d.grun?'**'+(S.sc.tmP-4.5)+'°C의 곁 피크**(비특이 산물)':''].filter(Boolean).join(', ')+'가 보였어요. 어떻게 할까요?';},
    hint:'지금 고치면 엿새, 나중에 고치면 그동안 쌓은 데이터를 전부 다시 해야 해.',opts:[
      {l:'문제가 된 프라이머를 새로 설계해 주문해요',d:'60만원, 7일 (재주문과 확인 런)',g:2,out:'새 프라이머가 왔어요. 다시 돌린 SYBR 런에서 NTC는 평평하고 피크는 하나예요.',fx:(S,L,G)=>{G.spend(60,7);redesign(S,'primer');S.facts.sybr='redesign';}},
      {l:'어닐링 온도를 올려서 줄여요',d:'15만원, 1일',g:1,out:S=>'온도를 올려 가며 다시 돌렸어요. '+S.assay.ta+'°C에서 곁 피크가 줄었어요. 사라지지는 않았어요. 효율을 조금 내주고 시간을 샀어요.',fx:(S,L,G)=>{G.spend(15,1);S.assay.ta=S.assay.taOpt+2;S.facts.sybr='ta';}},
      {l:'프로브 방식에서는 신호에 안 잡혀요. 그대로 가요',g:0,out:'프로브는 다이머에 붙지 않으니 그래프에는 안 보일 거예요. 프라이머가 다이머로 새는 만큼 저농도 검체에서 손해를 본다는 건 나중에 알게 돼요.',fx:S=>{S.facts.sybr='ignore';}}
    ],why:'프로브 방식에서 다이머와 비특이 산물은 신호를 내지 않아요. 그래도 프라이머와 효소를 먹어요. 주형이 몇 카피뿐일 때 그 차이가 검출과 미검출을 갈라요.'},
  {t:'say',who:'seo',if:(S,L)=>!(L.sybr.res.data.dimer||L.sybr.res.data.grun),lines:['NTC는 평평하고 피크는 하나. 깨끗해. 프라이머는 통과다.']},
  {t:'draw',tag:'1-3',n:[1,2,2]}
]});

/* ── 1-4 조건 최적화. 최적 온도, 프라이머마다 필요한 농도, Mg²⁺는 시나리오가 정한다 ── */
const TEMPS=[54,56,58,60,62,64,66],CS=[100,300,900],lvl=x=>CS.indexOf(x);
const mgDc=x=>x<0?0.25*-x+0.85*Math.max(0,-x-1):0.08*Math.pow(x,1.5),mgPl=x=>x<0?Math.max(0.3,1+0.1*x-0.14*Math.max(0,-x-1)):1-0.03*Math.pow(x,1.5);
add({id:'1-4',ch:1,track:['mol','bio','eng'],title:'조건 잡기',sub:'온도, 농도, 그리고 Mg²⁺',days:1,goal:'프로브 반응의 어닐링 온도와 프라이머 농도를 정해요.',steps:[
  say('seo','이제 프로브를 넣는다. 먼저 형광이 제대로 올라오는지 한 번 보고, 그다음 조건을 잡자.'),
  {t:'exp',key:'probe1',title:'프로브 첫 런',desc:'10⁵ 카피와 10² 카피를 3웰씩, NTC 2웰. 회색 점선은 잘 만든 프로브 어세이에서 기대하는 형광 높이예요.',once:true,cost:()=>[20,1],
    run:(p,S,L,G)=>{
      const a=M.assay(S.assay),sd=G.sd(),ser=[{ct:21.5,pl:1,color:C.gray,dash:1,w:1.4}];
      [1e5,1e2].forEach(n=>{for(let i=0;i<3;i++)ser.push({ct:M.ct(n*a.cpg,a.E)+R.n(0,sd*(n<1e3?1.5:1)),pl:a.pl,color:n>1e3?C.FAM:C.teal});});
      ser.push({ct:null,color:C.red});
      if(S.assay.d.lowsig)G.know('lowsig');
      return {html:P.amp({title:'프로브(FAM) 첫 런',series:ser,legend:[{label:'10⁵ 카피',color:C.FAM},{label:'10² 카피',color:C.teal},{label:'NTC',color:C.red},{label:'기대 형광',color:C.gray,dash:1}]}),data:{pl:a.pl}};
    },cx:['probe','baseline']},
  {t:'choice',if:S=>S.assay.d.lowsig>0,q:'형광이 기대의 절반도 안 올라와요. 저농도 곡선은 threshold를 겨우 넘어요.',hint:'프로브 서열 자체의 문제는 농도로 다 메워지지 않아.',opts:[
    {l:'프로브를 다시 설계해 주문해요',d:'40만원, 6일',g:2,out:'새 프로브로 돌리니 형광이 기대 높이까지 올라와요.',fx:(S,L,G)=>{G.spend(40,6);redesign(S,'probe');}},
    {l:'프로브 농도를 두 배로 넣어요',g:1,out:'신호가 조금 올랐어요. 배경 형광도 같이 올랐고 반응당 원가도 올랐어요. 원인은 그대로예요.',fx:S=>{S.assay.pboost=1;}},
    {l:'threshold만 넘으면 돼요. 그대로 가요',g:0,out:'지금은 넘어요. 시약 로트가 바뀌거나 장비가 바뀌면 넘지 못하는 날이 와요.'}
  ],why:'형광의 높이(ΔRn)는 판정의 여유예요. 낮은 신호는 threshold 근처에서 작은 변동에도 양성과 음성이 뒤집혀요.'},
  say('seo','다음은 **어닐링 온도**. 그래디언트 블록으로 한 번에 일곱 온도를 걸 수 있어. 주형은 10³ 카피. 이 프라이머들이 몇 도를 좋아하는지는 돌려 봐야 알아.'),
  {t:'exp',key:'grad',title:'어닐링 온도 그래디언트',once:true,best:{nb:'y'},worst:{nb:'n'},ctl:[{id:'nb',l:'플레이트 구성',o:[['n','표적 주형만'],['y','근연종 핵산 웰도 함께 (+5만원)']],col:1}],cost:p=>[20+(p.nb==='y'?5:0),1],
    run:(p,S,L,G)=>{
      const sd=G.sd(),a0=M.assay(S.assay),T0=a0.T0;
      const items=TEMPS.map(T=>{const a=M.assay(S.assay,{ta:T});return {label:T+'°',v:M.ct(1e3*a.cpg,a.E)+R.n(0,sd*0.4)-(T<=a0.opt-4?0.15:0),color:C.FAM};});
      let html=P.bars({title:'어닐링 온도별 Ct (표적 10³ 카피)',items,ymin:Math.floor(Math.min.apply(null,items.map(i=>i.v)))-2,ylab:'Ct'});
      if(p.nb==='y'){
        const row=TEMPS.map(T=>{const r=T-T0,ax=M.assay(S.assay,{ta:T}).xr;let c=null;if(ax===2)c=27.4+0.45*r;else if(ax===1)c=r<=0?34.8+0.45*r:34.8+0.9*(r-2);else if(r<=-6)c=37.2;return c==null?{t:'−',c:'ok'}:{t:f1(c),c:'bad'};});
        html+=P.table({title:'근연종 '+S.sc.nb[0]+' '+AQ.tk(S).nuc+' 10⁶ 카피 웰의 Ct',head:TEMPS.map(T=>T+'°'),rows:[row],note:'− 는 40사이클까지 증폭 없음.'});
        if(S.assay.d.xr)G.know('xr');
      }
      S.facts.nb=p.nb==='y';
      return {html,data:{nb:p.nb==='y'}};
    },cx:['ta']},
  {t:'choice',key:'ta',fixed:true,q:'어닐링 온도를 몇 도로 정할까요?',hint:'Ct가 유지되는 범위 안에서 가장 높은 온도. 근연종 웰을 넣었다면 그 줄도 같이 봐.',opts:S=>{
    const A=S.assay,a0=M.assay(A),ref=M.ct(1e3,M.assay(A,{ta:a0.opt}).E),xk=A.d.xr&&A.known.xr;
    return [56,58,60,62,64].map(T=>{
      const d=T-a0.opt,dc=f1(Math.max(0,M.ct(1e3,M.assay(A,{ta:T}).E)-ref)),hit=xk&&d===2&&T>=a0.T0+2,g=d===0?2:d===2?(hit?2:1):d===-2?1:0;
      const out=d<=-4?'Ct는 가장 좋아 보여요. 이 온도에서는 조금 다른 서열에도 프라이머가 붙어요.':d===-2?'무난해요. 다만 2°C 더 올려도 Ct가 그대로예요. 굳이 낮게 둘 이유가 없어요.':d===0?'Ct와 형광이 유지되는 가장 높은 온도예요.':d===2?(hit?'Ct를 '+dc+'쯤 내주고 근연종 신호를 눌렀어요. 근본 해결은 아니지만 방향은 맞아요.':'Ct가 '+dc+'쯤 늦어졌어요. 얻은 것 없이 감도를 내줬어요.'):'Ct가 '+dc+' 늦어졌어요. 저농도 검체가 미검출로 넘어가요.';
      return {l:T+'°C',v:T,g,out,fx:S=>{S.assay.ta=T;}};
    });
  },why:'온도가 낮으면 덜 맞는 서열에도 붙고, 높으면 맞는 서열에도 못 붙어요. Ct와 형광이 유지되는 가장 높은 온도가 특이도와 감도를 함께 지키는 자리예요. 그 자리는 프라이머마다 달라요.'},
  say('seo','이번엔 **프라이머 농도**. 정방향과 역방향을 100, 300, 900 nM으로 조합한 아홉 칸이야. 두 프라이머가 필요한 양이 같으라는 법은 없어.'),
  {t:'exp',key:'matrix',title:'프라이머 농도 매트릭스',once:true,cost:()=>[25,1],
    run:(p,S)=>{
      const nd=S.sc.need,pen=(c,n)=>{const d=lvl(c)-lvl(n);return d<0?-0.9*d:-0.06*d;},plf=(c,n)=>{const d=lvl(c)-lvl(n);return d<0?Math.pow(0.72,-d):1+0.02*d;};
      const a=M.assay(S.assay,{neutral:1}),base=M.ct(1e3*a.cpg,a.E),dm=S.assay.d.dimer>0,lab=CS.map(c=>c+' nM');
      const v1=CS.map(f=>CS.map(r=>base+pen(f,nd.F)+pen(r,nd.R)+R.n(0,0.04))),v2=CS.map(f=>CS.map(r=>a.pl*plf(f,nd.F)*plf(r,nd.R)));
      return {html:P.heat({title:'Ct (표적 10³ 카피) · 세로 F, 가로 R',rows:lab,cols:lab,vals:v1,lo:base-0.3,hi:base+1.9,fmt:(v,i,j)=>f1(v)+(dm&&(i===2||j===2)?' ⚠':'')})+P.heat({title:'형광 높이 (ΔRn)',rows:lab,cols:lab,vals:v2,lo:a.pl*1.1,hi:a.pl*0.45,rgb:'28,43,74',fmt:v=>f2(v),note:dm?'⚠ 표시는 SYBR 확인에서 NTC가 뜬 조합이에요.':''}),data:{}};
    },cx:['matrix']},
  {t:'assign',key:'conc',q:'프라이머 농도를 얼마로 정할까요? Ct와 형광이 충분한 가장 낮은 농도를 골라요.',rows:[{id:'F',l:'정방향 (F)',d:'표의 세로줄'},{id:'R',l:'역방향 (R)',d:'표의 가로줄'}],opts:CS.map(c=>[c,c+' nM']),best:S=>({F:S.sc.need.F,R:S.sc.need.R}),worst:()=>({F:100,R:100}),
    done:(m,S)=>{
      const A=S.assay,nd=S.sc.need,dF=lvl(m.F)-lvl(nd.F),dR=lvl(m.R)-lvl(nd.R);
      A.cF=m.F;A.cR=m.R;A.under=dF<0||dR<0?1:0;A.over=dF>0||dR>0?1:0;
      const g=A.under?0:A.over?(A.d.dimer?0:1):2;
      return {g,out:A.under?'프라이머가 모자란 쪽이 있어요. Ct가 늦고 형광이 줄었어요. 후반 사이클에서 증폭이 꺾여요.':A.over?(A.d.dimer?'Ct는 충분해요. 다이머가 있는 프라이머를 필요 이상으로 넣었으니 다이머도 그만큼 늘어요.':'Ct와 형광은 충분해요. 다만 더 낮은 농도에서도 같은 값이 나왔어요. 원가가 오르고 프라이머끼리 만날 기회가 늘어요.'):'Ct와 형광이 충분한 가장 낮은 농도예요.'+(nd.F!==nd.R?' 두 프라이머가 필요한 양이 서로 달랐어요.':''),why:'프라이머가 모자라면 증폭이 일찍 꺾이고, 넘치면 프라이머끼리 붙을 기회가 늘어나요. 두 프라이머가 필요한 양은 다를 수 있어서 한 줄이 아니라 매트릭스로 봐요. 프로브는 보통 100~250 nM 범위에서 같은 방식으로 정해요.'};
    }},
  {t:'choice',key:'mgq',free:true,fixed:true,q:'효소 버퍼를 자체 조성으로 갈 수도 있어요. Mg²⁺ 적정을 해 볼까요?',opts:[
    {l:'해 봐요',d:'20만원, 1일',v:1,g:2,out:'여섯 농도를 한 줄로 걸어요.'},
    {l:'상용 마스터믹스를 쓸 거라 건너뛰어요',v:0,g:1,out:'상용 마스터믹스는 Mg²⁺가 이미 맞춰져 있어요. 자체 조성으로 바꾸는 날 다시 만나게 될 주제예요.'}
  ]},
  {t:'exp',key:'mg',if:(S,L)=>L.mgq===1,title:'Mg²⁺ 적정',once:true,cost:()=>[20,1],
    run:(p,S)=>{
      const cs=[1.5,2,3,4,5,6],o=S.assay.mgOpt,a=M.assay(S.assay),base=M.ct(1e3*a.cpg,a.E);
      return {html:P.bars({title:'Mg²⁺ 농도별 Ct (표적 10³ 카피)',items:cs.map(c=>({label:c+' mM',v:base+mgDc(c-o),color:C.teal})),ymin:Math.floor(base)-2,ylab:'Ct'})+P.table({title:'같은 웰의 형광 높이와 NTC',head:['Mg²⁺'].concat(cs.map(c=>c+'')),rows:[['ΔRn'].concat(cs.map(c=>f2(mgPl(c-o)*a.pl))),['NTC·곁 산물'].concat(cs.map(c=>c-o>=2?{t:'뚜렷',c:'bad'}:c-o>=1?{t:'약함',c:'mid'}:'−'))],rh:true}),data:{}};
    },cx:['mg']},
  {t:'choice',key:'mgv',fixed:true,if:(S,L)=>L.mgq===1,q:'Mg²⁺를 몇 mM로 정할까요?',opts:S=>{
    const o=S.assay.mgOpt;
    return [2,3,4,5,6].map(c=>{const d=c-o;return {l:c+' mM',g:d===0?2:Math.abs(d)===1?1:0,out:d===0?'Ct가 가장 이르고 형광이 가장 높고 NTC가 깨끗한 자리예요.':d===-1?'증폭은 돼요. Ct가 조금 늦고 형광이 덜 올라와요. 여유가 없는 자리예요.':d<-1?'Ct가 1 넘게 늦어요. 효소가 일할 Mg²⁺가 모자라요.':d===1?'증폭은 돼요. NTC에 곁 산물이 보이기 시작한 농도예요.':'Ct는 비슷해요. NTC의 곁 산물이 뚜렷해요. 덜 맞는 결합까지 붙들어 주는 농도예요.',fx:S=>{S.assay.mg=c;}};});
  },why:'Mg²⁺가 부족하면 효소가 느리고, 넘치면 덜 맞는 결합까지 안정해져 비특이 산물이 늘어나요. dNTP가 Mg²⁺를 붙잡으므로 dNTP 농도를 바꾸면 Mg²⁺도 다시 잡아요.'},
  {t:'draw',tag:'1-4',n:[1,2,2]}
]});

/* ── 1-5 표준곡선 ── */
function runStd(p,S,G,inject){
  const a=M.assay(S.assay),sd=G.sd()*(p.dil==='fast'?1.5:1),step=p.dil==='fast'?Math.log10(8.4):1,top=p.pts===7?7:6,pts=[];let drop=0,out=null;
  for(let i=0;i<p.pts;i++){
    const lx=top-i,n=Math.pow(10,top-i*step)*a.cpg;
    for(let r=0;r<p.rep;r++){
      let ct;
      if(n<30){const k=R.pois(n*a.k);if(k===0){drop++;continue;}ct=M.ct(k,a.E)+R.n(0,sd*1.6);}
      else ct=M.ct(n,a.E)+R.n(0,sd);
      pts.push({x:lx,y:ct});
    }
  }
  if(inject&&p.rep>=2){const cand=pts.filter(q=>q.x<top&&q.x>top-p.pts+1);if(cand.length){out=R.pick(cand);out.y+=1.35;out.out=true;}}
  const fit=M.fit(pts),pass=fit.E>=0.9&&fit.E<=1.1&&fit.r2>=D(S).r2;
  const html=P.std({title:'표준곡선 · '+p.pts+'포인트 × '+p.rep+'반복',pts,fit})+`<p class="read">기울기 <b>${f2(fit.slope)}</b> · 효율 <b>${(fit.E*100).toFixed(1)}%</b> · R² <b>${fit.r2.toFixed(3)}</b>${drop?' · 미검출 '+drop+'웰':''}</p>`;
  return {html,data:{E:fit.E,r2:fit.r2,slope:fit.slope,pts:p.pts,rep:p.rep,care:p.dil==='care',out:!!out,outX:out?out.x:null,trueE:a.E,pass,raw:pts}};
}
/* 이상치를 처리한 뒤 다시 계산한다 */
function refit(S,L,pts){
  const d=L.std.res.data,fit=M.fit(pts),pass=fit.E>=0.9&&fit.E<=1.1&&fit.r2>=D(S).r2;
  Object.assign(d,{E:fit.E,r2:fit.r2,slope:fit.slope,pass,out:false,raw:pts});stdFact(S,d);
  return {html:P.std({title:'다시 계산한 표준곡선',pts,fit})+`<p class="read">기울기 <b>${f2(fit.slope)}</b> · 효율 <b>${(fit.E*100).toFixed(1)}%</b> · R² <b>${fit.r2.toFixed(3)}</b></p>`};
}
const stdFact=(S,d)=>{S.facts.std={pts:d.pts,rep:d.rep,care:d.care,E:d.E,r2:d.r2,pass:d.pass};};
add({id:'1-5',ch:1,title:'표준곡선',sub:'증폭 효율을 숫자로',days:1,goal:'계열 희석으로 효율과 직선성을 구해요.',steps:[
  say('seo','이제 숫자로 말할 차례야. **증폭 효율.** 농도를 아는 표준물질을 계열 희석해서 log 농도와 Ct가 직선인지, 기울기가 얼마인지 본다.',S=>{const t=AQ.tk(S).stdLine;return (typeof t==='function'?t(S):t)||'표준물질은 타깃 구간을 넣은 플라스미드야. 흡광도로 농도를 재 놨어. 먼저 원액이 µL당 몇 카피인지 계산해 봐.';}),
  {t:'draw',tag:'1-5c',n:1},
  {t:'exp',key:'std',title:'표준곡선 실험',desc:S=>'10배 계열 희석. 7포인트는 10⁷~10¹, 5포인트는 10⁶~10², 3포인트는 10⁶~10⁴ 카피예요. 합격 기준은 효율 90~110%, R² '+D(S).r2+' 이상.',max:3,best:{pts:7,rep:3,dil:'care'},worst:{pts:3,rep:1,dil:'fast'},
    ctl:[{id:'pts',l:'농도 포인트',o:[[3,'3개'],[5,'5개'],[7,'7개']]},{id:'rep',l:'포인트당 반복',o:[[1,'1웰'],[2,'2웰'],[3,'3웰']]},{id:'dil',l:'희석 방식',o:[['fast','빠르게 (팁 재사용)'],['care','꼼꼼히 (매번 새 팁, 볼텍싱)']],col:1}],
    cost:p=>[Math.round(10+p.pts*p.rep*0.8),p.dil==='care'?2:1],
    run:(p,S,L,G)=>runStd(p,S,G,Math.random()<Math.min(0.9,(G.stat('hand')<=2?0.6:0.25)*D(S).out)),
    done:(res,p,S)=>{
      const d=res.data,g=d.pts>=5&&d.rep>=3&&d.care?2:(d.pts<5||d.rep<2)?0:1;stdFact(S,d);
      return {g,out:g===2?'5포인트 이상, 3반복, 꼼꼼한 희석. 기울기를 믿을 수 있는 설계예요.':g===1?'쓸 수는 있어요. 포인트, 반복, 희석 중 한 군데가 약해요.':'포인트나 반복이 너무 적어요. 점 세 개는 어떻게 그어도 직선이 돼요.',why:'효율은 기울기 하나에서 나와요. 농도 범위가 좁거나 반복이 없으면 웰 하나의 오차가 기울기를 통째로 바꿔요. 보통 5개 이상 농도, 3반복으로 잡아요.'};
    },cx:['std','eff']},
  {t:'quiz',fixed:true,q:S=>'내 표준곡선은 합격일까요? 기준은 효율 90~110%, R² '+D(S).r2+' 이상.',opts:(S,L)=>{const ok=L.std.res.data.pass;return [{l:'합격',ok:ok},{l:'불합격',ok:!ok}];},
    why:(S,L)=>{const d=L.std.res.data;return '효율 '+(d.E*100).toFixed(1)+'%, R² '+d.r2.toFixed(3)+'. '+(d.pass?'두 기준을 모두 채웠어요.':(d.E<0.9?'효율이 90%에 못 미쳐요.':d.E>1.1?'효율이 110%를 넘어요.':'R²가 '+D(S).r2+'에 못 미쳐요.'))+' 효율 = 10^(−1/기울기) − 1이고, 기울기 −3.32가 100%예요.';}},
  {t:'choice',if:(S,L)=>L.std.res.data.out,q:(S,L)=>'10'+P.sup(L.std.res.data.outX)+' 카피 포인트의 한 웰이 다른 반복보다 1.4 Ct 늦어요. 이 웰을 빼면 R²가 올라가요.',hint:'빼도 되는지보다, 뺀 걸 남이 알 수 있는지가 먼저야.',opts:[
    {l:'말없이 빼고 다시 계산해요',g:0,out:'곡선은 예뻐졌어요. 원자료에서 웰 하나가 사라진 이유를 아는 사람은 나뿐이에요.',fx:(S,L,G)=>{S.facts.out='delete';G.trust(-6);return refit(S,L,L.std.res.data.raw.filter(q=>!q.out));}},
    {l:'사전에 정한 제외 기준에 해당하는지 확인하고, 뺀 사실과 이유를 기록해요',g:2,out:'절차서의 이상치 기준에 해당했어요. 원자료는 그대로 두고, 분석에서 제외한 웰과 사유를 적었어요.',fx:(S,L,G)=>{S.facts.out='record';G.trust(3);return refit(S,L,L.std.res.data.raw.filter(q=>!q.out));}},
    {l:'그 농도만 새로 희석해 다시 측정해요',d:'10만원, 1일',g:2,out:'다시 측정한 세 웰은 서로 0.2 Ct 안에 모였어요. 처음 값과 재측정 값을 둘 다 남겼어요.',fx:(S,L,G)=>{G.spend(10,1);S.facts.out='rerun';return refit(S,L,L.std.res.data.raw.map(q=>q.out?{x:q.x,y:q.y-1.35+R.n(0,0.08)}:q));}}
  ],why:'이상치는 뺄 수 있어요. 조건은 두 가지예요. 기준이 결과를 보기 전에 정해져 있을 것, 뺀 사실이 기록에 남을 것.',cx:['outlier','integrity']},
  {t:'choice',if:(S,L)=>L.std.res.data.E>1.1,q:(S,L)=>'효율이 '+(L.std.res.data.E*100).toFixed(0)+'%로 나왔어요. 한 사이클에 두 배 넘게 늘어날 수는 없어요.',hint:'희석을 어떻게 했는지 떠올려 봐.',opts:[
    {l:'계열 희석을 꼼꼼히 다시 해서 재측정해요',d:'재측정 비용, 2일',g:2,out:'매번 새 팁을 쓰고 볼텍싱을 했어요. 기울기가 제자리로 돌아왔어요.',fx:(S,L,G)=>{const p=Object.assign({},L.std.p,{dil:'care'});G.spend(Math.round(10+p.pts*p.rep*0.8),2);const r=runStd(p,S,G,false);L.std={p,res:r};stdFact(S,r.data);return {html:r.html};}},
    {l:'효율이 높으면 좋은 거예요. 진행해요',g:0,out:'110%를 넘는 효율은 좋은 효율이 아니라 틀린 희석이에요. 이 곡선으로 계산한 농도는 전부 어긋나요.'},
    {l:'threshold를 옮겨 기울기를 맞춰요',g:0,out:'숫자는 맞췄어요. 희석이 틀렸다는 사실은 그대로예요.',fx:(S,L,G)=>{G.trust(-5);}}
  ],why:'팁을 재사용하면 앞 단계의 진한 용액이 묻어 넘어가요. 10배 희석이 실제로는 8배쯤 돼요. 농도 간격이 좁아지니 Ct 간격도 좁아지고, 기울기가 누워요.',cx:['eff110']},
  {t:'choice',if:(S,L)=>L.std.res.data.trueE<0.9,q:(S,L)=>'효율이 '+(L.std.res.data.E*100).toFixed(0)+'%예요. 희석은 문제가 없어 보여요. 어세이 자체가 느려요.',hint:'프라이머를 골랐을 때와 조건을 정했을 때를 떠올려 봐. 앰플리콘 길이, Tm 차이, 어닐링 온도, 프라이머 농도.',opts:(S,L)=>{
    const A=S.assay,a=M.assay(A),prim=!!(A.d.long||A.d.tmgap||A.d.grun||A.d.dimer>=2),cond=A.ta>a.opt+1||!!A.under||(A.mg!=null&&A.mg<=A.mgOpt-2);
    const rerun=(G,extra,days)=>{const p=L.std.p;G.spend(extra+Math.round(10+p.pts*p.rep*0.8),days);const r=runStd(p,S,G,false);L.std={p,res:r};stdFact(S,r.data);return {html:r.html};};
    return [
      {l:'프라이머 문제로 보고 재설계한 뒤 다시 측정해요',d:'55만원 안팎, 8일',g:prim?2:0,out:()=>L.std.res.data.trueE<0.9?'새 프라이머로도 효율은 기준에 못 미쳐요. 원인이 프라이머에만 있지 않았어요.':'새 프라이머로 다시 그린 곡선이에요.',fx:(S,L,G)=>{redesign(S,'primer');return rerun(G,45,8);}},
      {l:'조건이 지나쳤어요. 온도와 농도를 앞에서 본 최적값으로 되돌려 다시 측정해요',if:()=>cond,d:'재측정 비용, 2일',g:prim?1:2,out:()=>L.std.res.data.trueE<0.9?'조건을 되돌렸어요. 조금 나아졌지만 아직 기준에 못 미쳐요. 프라이머에도 원인이 있어요.':'조건을 되돌리니 효율이 제자리로 왔어요.',fx:(S,L,G)=>{A.ta=M.assay(A).opt;A.under=0;A.cF=Math.max(A.cF,S.sc.need.F);A.cR=Math.max(A.cR,S.sc.need.R);if(A.mg!=null&&A.mg<A.mgOpt)A.mg=A.mgOpt;return rerun(G,0,2);}},
      {l:'연장 시간을 30초에서 60초로 늘려 다시 측정해요',d:'재측정 비용, 2일',g:1,out:'런 시간이 길어졌어요. 다시 그린 곡선이에요.',fx:(S,L,G)=>{A.ext=1;return rerun(G,0,2);}},
      {l:'기준에 조금 못 미치지만 진행해요',g:0,out:'효율 80%대 어세이는 농도가 10배 줄 때마다 Ct가 0.5씩 더 밀려요. 저농도에서 그 차이가 미검출이 돼요.'}
    ];
  },why:'효율이 낮은 원인은 설계에도, 조건에도 있어요. 긴 앰플리콘과 프라이머 Tm 불균형은 설계의 문제고, 지나치게 높은 어닐링 온도와 모자란 프라이머는 조건의 문제예요. 원인을 가려서 고쳐요. 연장 시간으로 일부는 메워지지만 런이 길어져요.'},
  {t:'draw',tag:'1-5',n:[1,2,2]}
]});

/* ── 1-6 검출한계 ── */
const LV={wide:[100,30,10,3,1],narrow:[20,10,5,3,1],high:[1000,100,10]};
add({id:'1-6',ch:1,title:'검출한계',sub:'LoD는 양성률로 말해요',days:1,goal:'95% 확률로 검출되는 최저 농도를 정해요.',steps:[
  say('seo','**검출한계(LoD).** 이 키트가 95% 확률로 잡아내는 가장 낮은 농도야.','저농도에서는 운이 끼어. 반응당 평균 1카피를 넣어도 어떤 웰에는 0카피가 들어가. 그래서 한두 번 양성이 나왔다고 LoD가 되는 게 아니야. 여러 번 돌려서 **양성률**로 말해.'),
  {t:'draw',tag:'1-6p',n:1},
  {t:'exp',key:'lod',title:'LoD 시험',desc:'농도 수준과 반복수를 정해요. 단위는 반응당 게놈 카피.',max:2,best:{lv:'narrow',rep:24},worst:{lv:'high',rep:3},
    ctl:[{id:'lv',l:'농도 수준',o:[['wide','100 · 30 · 10 · 3 · 1'],['narrow','20 · 10 · 5 · 3 · 1'],['high','1000 · 100 · 10']],col:1},{id:'rep',l:'수준당 반복',o:[[3,'3'],[8,'8'],[20,'20'],[24,'24']]}],
    cost:p=>{const w=LV[p.lv].length*p.rep;return [Math.round(10+w*0.8),w>48?2:1];},
    run:(p,S)=>{const a=M.assay(S.assay),rows=LV[p.lv].map(c=>({c,pos:R.binom(p.rep,1-Math.exp(-c*a.cpg*a.k)),n:p.rep}));return {html:P.hits({title:'LoD 시험 · 수준당 '+p.rep+'반복',rows,unit:'카피/반응'}),data:{rows,n:p.rep}};},
    cx:['lod']},
  {t:'choice',key:'lodv',fixed:true,q:'LoD를 얼마로 선언할까요?',hint:'양성률 95% 이상인 가장 낮은 농도. 그리고 그 95%를 말할 만큼 반복했는지.',
    opts:(S,L)=>{
      const rows=L.lod.res.data.rows,n=L.lod.res.data.n,a=M.assay(S.assay);
      const valid=rows.map((r,i)=>rows.slice(0,i+1).every(q=>q.pos/q.n>=0.95)),proper=valid.lastIndexOf(true);
      const o=rows.map((r,i)=>({l:'LoD = '+r.c+' 카피/반응',d:'양성 '+r.pos+'/'+r.n,
        g:()=>n>=20?(i===proper?2:valid[i]?1:0):(valid[i]&&n>=8?1:0),
        out:()=>!valid[i]?'이 농도의 양성률은 '+Math.round(100*r.pos/r.n)+'%예요. 95%에 못 미치는 값을 LoD로 적었어요.':n<20?n+'반복에서 전부 양성이었다는 것만으로는 95%를 말할 수 없어요. 결재에서 반복수를 물을 거예요.':i===proper?'수준당 '+n+'반복, 양성률 95% 이상인 가장 낮은 농도. 근거가 서요.':'근거는 충분해요. 다만 더 낮은 농도도 95%를 넘었어요. 보수적으로 잡은 값이에요.',
        fx:S=>{S.facts.lod={v:r.c,n,hit:r.pos/r.n,g:n>=20?(i===proper?2:valid[i]?1:0):(valid[i]&&n>=8?1:0)};}}));
      if(n<20){
        const ci=Math.max(0,proper),cand=rows[ci];let pos20=0,v=cand.c;
        o.push({l:cand.c+' 카피에서 20반복 확인시험을 추가해요',d:'26만원, 1일',g:2,
          fx:(S,L,G)=>{G.spend(26,1);pos20=R.binom(20,1-Math.exp(-cand.c*a.cpg*a.k));if(pos20<19&&ci>0)v=rows[ci-1].c;S.facts.lod={v,n:20,hit:pos20/20,g:pos20>=19?2:1};},
          out:()=>pos20>=19?'20반복 중 '+pos20+'회 양성. LoD = '+cand.c+' 카피/반응으로 선언해요.':'20반복 중 '+pos20+'회만 양성이었어요. 적은 반복에서 전부 양성이었던 건 운이었어요. 한 단계 위인 '+v+' 카피로 선언해요.'});
      }
      return o;
    },why:'3번 중 3번 양성이어도 참 양성률은 30%일 수 있어요. 20번 중 19번 이상 양성이어야 95%라는 말에 무게가 실려요. LoD는 값과 반복수를 함께 적어요.',cx:['ci','loq']},
  {t:'draw',tag:'1-6',n:[1,2,2]},
  {t:'draw',tag:'read1',n:1,p:[0.5,0.8,1]}
]});

/* ── 1-7 특이도 패널 ── */
const panel=S=>[
  {id:'t1',l:'표준 균주',d:'분양 기관의 기준주 1주',cost:15},
  {id:'t2',l:'국내 임상 분리주 3주',d:'서로 다른 병원에서 분리',cost:30},
  {id:'t3',l:'해외 분리주 2주',d:'유전형이 다른 계통',cost:35},
  {id:'t4',l:'플라스미드 결손 균주 2주',d:'pNX가 없다고 보고된 균주',cost:30},
  {id:'n1',l:'근연종 '+S.sc.nb[0],d:'같은 속. 서열이 가장 닮았어요',cost:20},
  {id:'n2',l:'근연종 '+S.sc.nb[1],d:'같은 속',cost:20},
  {id:'n3',l:'같은 증상을 내는 병원체 4종',d:'감별진단 대상',cost:40},
  {id:'n4',l:'검체 상재균 5종',d:'대장균, 장구균 등',cost:30},
  {id:'n5',l:'사람 게놈 DNA',d:'검체에 늘 섞여 있는 숙주 핵산',cost:10},
  {id:'n6',l:'계통이 먼 세균 5종',d:'고초균, 유산균 등',cost:25}
];
add({id:'1-7',ch:1,track:'mol',title:'특이도 패널',sub:'잡을 것과 잡지 말 것',days:6,goal:'실제 균주로 포괄성과 배타성을 확인해요.',steps:[
  say('seo','정렬로 본 건 데이터베이스에 있는 서열뿐이야. 이제 실제 균주로 확인한다.',S=>'포괄성은 표적 균주를 다양하게, 배타성은 **가장 틀리기 쉬운 것**을 넣어. 비표적은 일부러 고농도(10⁶ 카피)로 넣는다. 예산이 있으니 최대 '+D(S).panel+'종.'),
  {t:'multi',key:'panel',q:'패널에 넣을 것을 골라요.',max:S=>D(S).panel,min:3,best:S=>D(S).panel>=8?['t1','t2','t3','t4','n1','n2','n3','n5']:['t1','t2','t3','t4','n1','n3','n5'],worst:['t1','n6','n4'],items:S=>R.shuffle(panel(S)),
    done:(sel,S,L,G)=>{
      const A=S.assay,a=M.assay(A),bc=f1(M.ct(1e5*a.cpg,a.E)),has=k=>sel.indexOf(k)>=0,found=[],rows=[],K=gene(S).kind,PN=panel(S);
      const ok=t=>({t,c:'ok'}),bad=t=>({t,c:'bad'}),mid=t=>({t,c:'mid'});
      sel.forEach(id=>{
        const it=PN.find(x=>x.id===id);let exp='검출',res=ok('검출 (Ct '+bc+')');
        if(id==='t2'&&K==='hk'&&A.d.incl){res=mid('3주 중 1주 지연 (Ct +2.5)');found.push('incl');}
        if(id==='t3'&&A.d.incl&&K!=='plasmid'){res=bad('2주 중 1주 미검출');found.push('incl');}
        if(id==='t4'&&K==='plasmid'){res=bad('2주 모두 미검출');found.push('incl');}
        if(id[0]==='n'){exp='미검출';res=ok('미검출');}
        if(id==='n1'&&a.xr){res=bad('양성 (Ct '+(a.xr===2?'27.4':'34.8')+')');found.push('xr');}
        if(id==='n2'&&a.xr===2){res=bad('양성 (Ct 31.2)');found.push('xr');}
        rows.push([it.l,exp,res]);
      });
      const fs=[...new Set(found)];fs.forEach(k=>G.know(k));L.found=fs;S.facts.spec={sel,found:fs,act:null};
      const tc=sel.filter(x=>x[0]==='t').length,g=has('n1')&&has('n3')&&has('n5')&&tc>=3?2:has('n1')&&tc>=2?1:0;
      const miss=[];if(!has('n1'))miss.push('가장 가까운 근연종이 빠졌어요');if(!has('n3'))miss.push('감별진단 대상이 빠졌어요');if(!has('n5'))miss.push('숙주 DNA가 빠졌어요');if(tc<3)miss.push('표적 균주가 다양하지 않아요');
      return {g,html:P.table({title:'특이도 패널 결과',head:['시험 대상','기대','결과'],rows,rh:true}),out:(fs.length?'문제가 드러났어요. ':'넣은 것은 전부 기대대로 나왔어요. ')+(miss.length?'패널 구성은 아쉬워요. '+miss.join(', ')+'.':'패널 구성도 빈틈이 없어요.'),why:'배타성 패널은 통과하기 쉬운 것으로 채우면 의미가 없어요. 서열이 가장 닮은 근연종, 같은 증상으로 함께 의심되는 병원체, 검체에 늘 있는 숙주 핵산이 먼저예요.'};
    },cx:['panel','incl','excl']},
  {t:'choice',if:(S,L)=>L.found&&L.found.length>0,q:(S,L)=>'패널에서 '+L.found.map(k=>k==='xr'?'**근연종 교차반응**':'**일부 표적 균주 미검출**').join('과 ')+'이 확인됐어요. 어떻게 할까요?',hint:'특이도 문제는 서열에서 생겼어. 서열로 풀어야 해.',opts:[
    {l:'타깃 구간을 옮겨 다시 설계하고, 문제가 난 균주로 재확인해요',d:'60만원, 9일',g:2,out:'구간을 옮겨 새로 설계했어요. 문제가 났던 균주와 근연종으로 다시 돌렸고, 전부 기대대로 나왔어요.',fx:(S,L,G)=>{G.spend(60,9);const A=S.assay,gg=S.sc.genes.find(x=>x.kind==='good');if(gene(S).kind!=='good'){A.target=gg.id;A.cpg=gg.cpg;}A.region=S.sc.wins.find(w=>w.role==='good').k;A.d.xr=0;A.d.incl=0;A.inc0=0;A.snp=0;delete A.known.xr;delete A.known.incl;redesign(S,'primer');S.facts.spec.act='redesign';}},
    {l:'어닐링 온도를 2°C 올려 근연종 신호를 눌러요',if:(S,L)=>L.found.indexOf('xr')>=0,g:1,out:'근연종 신호가 뒤로 밀렸어요. 표적의 Ct도 같이 늦어졌어요. 서열이 닮은 한 조건이 흔들리면 다시 나와요.',fx:(S,L,G)=>{G.spend(15,1);S.assay.ta+=2;S.facts.spec.act='ta';}},
    {l:'사용설명서에 한계로 적고 진행해요',g:0,out:'문장은 정직해요. "근연종과 교차반응할 수 있음", "일부 균주는 검출되지 않을 수 있음". 그 문장을 읽고 이 키트를 살 검사실이 있을지는 다른 문제예요.',fx:S=>{S.facts.spec.act='doc';L_doc(S);}}
  ],why:'특이도 문제는 조건으로 덮는 것이 아니라 서열로 풀어요. 온도를 올리는 것은 임시방편이고, 한계 문구는 마지막 수단이에요.'},
  {t:'draw',tag:'1-7',n:[1,2,2]}
]});
function L_doc(S){['xr','incl'].forEach(k=>{if(S.assay.d[k]&&S.assay.known[k])S.assay.doc[k]=1;});}

/* ── 1-8 정밀도와 간섭물질. 검체 두 종류의 이름은 과제가 바꿀 수 있다(mx) ── */
const mxName=S=>AQ.tk(S).mx||{blood:'전혈',stool:'분변'};
add({id:'1-8',ch:1,track:['mol','bio','eng'],title:'정밀도와 간섭물질',sub:'다른 날, 다른 손, 진짜 검체',days:1,goal:'결과가 날짜와 사람에 흔들리지 않는지, 검체 속 물질에 눌리지 않는지 봐요.',steps:[
  say('seo','지금까지는 네가, 같은 날, 깨끗한 주형으로 돌렸어. 키트는 다른 사람이, 다른 날, 지저분한 검체로 돌려.','먼저 **정밀도**. 조건을 어디까지 바꿔 볼지 네가 정해.'),
  {t:'exp',key:'prec',title:'정밀도 시험',desc:'하루에 작업자마다 한 런, 런마다 수준별 3웰.',max:2,best:{days:5,ops:2,lv:'3'},worst:{days:1,ops:1,lv:'1'},
    ctl:[{id:'days',l:'실험일 수',o:[[1,'1일'],[3,'3일'],[5,'5일']]},{id:'ops',l:'작업자',o:[[1,'1명'],[2,'2명']]},{id:'lv',l:'농도 수준',o:[['1','중간 농도만'],['3','고 · 중 · 저 3수준']],col:1}],
    cost:p=>[Math.round(p.days*p.ops*14*(p.lv==='3'?1.5:1)),p.days],
    run:(p,S,L,G)=>{
      const a=M.assay(S.assay),sd=G.sd(),lod=(S.facts.lod&&S.facts.lod.v)||10,lv=p.lv==='3'?[['고농도',1e5],['중간',1e3],['저농도',lod*3]]:[['중간',1e3]];
      const rows=lv.map(x=>{
        const c=x[1],low=c<100,all=[],within=[];
        for(let d=0;d<p.days;d++){const de=R.n(0,0.13);for(let o=0;o<p.ops;o++){const oe=p.ops>1?R.n(0,0.09):0,reps=[];for(let r=0;r<3;r++)reps.push(M.ct(c*a.cpg,a.E)+de+oe+R.n(0,sd*(low?1.9:1)));within.push(M.sd(reps));all.push.apply(all,reps);}}
        const sw=Math.sqrt(M.mean(within.map(v=>v*v))),q=all.map(ct=>Math.pow(1+a.E,-ct));
        return [x[0],f1(M.mean(all)),f2(sw),p.days*p.ops>1?f2(M.sd(all)):'—',(100*M.sd(q)/M.mean(q)).toFixed(0)+'%'];
      });
      return {html:P.table({title:'정밀도 · '+p.days+'일 × 작업자 '+p.ops+'명 × 3웰',head:['수준','평균 Ct','반복 SD','전체 SD','농도 CV'],rows,rh:true,note:'반복 SD는 같은 런 안의 편차, 전체 SD는 날짜와 작업자를 합친 편차예요. 농도 CV는 Ct를 농도로 환산해 구했어요.'}),data:{days:p.days,ops:p.ops,lv:p.lv}};
    },
    done:(res,p,S)=>{const g=p.days>=3&&p.ops===2&&p.lv==='3'?2:p.days>=3?1:0;S.facts.prec={days:p.days,ops:p.ops,lv:p.lv,g};return {g,out:g===2?'여러 날, 두 사람, 세 농도. 흔들릴 수 있는 축을 다 흔들어 봤어요.':g===1?'날짜는 바꿔 봤어요. 작업자나 농도 수준 가운데 빠진 축이 있어요.':'하루, 한 사람의 데이터는 반복성일 뿐이에요. 내일 다른 사람이 돌려도 같을지는 아직 몰라요.',why:'같은 런 안의 편차가 반복성, 날짜·작업자·로트를 바꾼 편차가 재현성이에요. LoD 근처 저농도에서 편차가 가장 크니 그 수준을 꼭 넣어요. Ct의 CV는 작게 보이므로 SD나 농도 CV로 봐요.'};},cx:['precision']},
  say('seo','다음은 **검체**. 정제한 핵산에도 검체에서 넘어온 것들이 남아. 같은 양의 주형을 검체 추출물에 넣어서 돌려 봐.'),
  {t:'exp',key:'inh',title:'검체 매트릭스 시험',once:true,best:{mx:'both'},ctl:[{id:'mx',l:'검체 종류',o:S=>{const n=mxName(S);return [['blood',n.blood],['stool',n.stool],['both','둘 다 (+15만원)']];},d:'blood'}],cost:p=>[30+(p.mx==='both'?15:0),2],
    run:(p,S)=>{
      const a=M.assay(S.assay),base=M.ct(1e3*a.cpg,a.E),mx=p.mx==='both'?['blood','stool']:[p.mx],nm=mxName(S),col={blood:C.red,stool:C.brown},dl={blood:2.8,stool:4.6},pl={blood:0.55,stool:0.38},sl={blood:2.5,stool:3.0};
      const ser=[{ct:base,pl:a.pl,color:C.ink},{ct:base+0.12,pl:a.pl,color:C.ink}],lg=[{label:'정제수에 넣은 주형',color:C.ink}];
      mx.forEach(m=>{ser.push({ct:base+dl[m],pl:a.pl*pl[m],s:sl[m],color:col[m]},{ct:base+dl[m]+0.4,pl:a.pl*pl[m]*0.9,s:sl[m],color:col[m]});lg.push({label:nm[m]+' 추출물에 넣은 같은 양',color:col[m]});});
      return {html:P.amp({title:'검체 매트릭스의 영향 (주형 10³ 카피)',series:ser,legend:lg}),data:{mx}};
    },cx:['inhib']},
  {t:'choice',key:'inhAct',q:'같은 양의 주형인데 검체 추출물에서는 Ct가 늦고 곡선이 누웠어요. 대책은?',hint:'저해제를 없애는 방법과 저해제에 버티는 방법이 있어. 주형을 같이 줄이는 방법은 손해가 커.',opts:[
    {l:'추출 단계의 세척을 강화하고 용출액으로 다시 확인해요',d:'30만원, 3일',v:'extract',g:2,out:'세척을 한 번 더 넣고 에탄올을 충분히 날렸어요. 추출물에서의 Ct가 정제수와 0.3 안으로 들어왔어요.',fx:(S,L,G)=>{G.spend(30,3);}},
    {l:'검체를 5배 희석해서 넣어요',v:'dilute',g:1,out:'저해는 풀렸어요. 주형도 5분의 1이 됐어요. LoD 근처 검체는 놓쳐요.'},
    {l:'반응액에 BSA를 넣어요',v:'bsa',g:1,out:'헴과 부식산에는 들어요. 모든 저해제에 듣는 것은 아니고, 조성이 바뀌었으니 앞의 검증을 일부 다시 봐야 해요.'},
    {l:'정제 키트가 알아서 걸러 줄 거예요. 넘어가요',v:'none',g:0,out:'지금 본 곡선이 정제 키트를 거친 결과예요.'}
  ],why:'저해제는 Ct를 늦추고 곡선의 기울기와 높이를 깎아요. 심하면 양성 검체가 음성으로 나와요. 정제를 강화하는 것이 근본 대책이고, 희석은 감도와 맞바꾸는 방법이에요.'},
  {t:'choice',key:'icPlan',q:'저해로 증폭이 죽으면 결과는 그냥 "음성"으로 보여요. 이걸 어떻게 구분할까요?',hint:'양성대조는 양성대조 웰만 보증해. 환자 검체가 든 웰은 누가 보증하지?',opts:[
    {l:'모든 반응에 내부대조를 넣는 설계를 다음 버전 과제로 올려요',v:1,g:2,out:'표적은 안 떴는데 내부대조는 떴다면 진짜 음성이에요. 둘 다 안 떴다면 그 반응은 실패한 거예요. 그러려면 한 튜브에서 두 가지를 증폭해야 해요.'},
    {l:'같은 런의 양성대조가 뜨면 그 런은 정상으로 봐요',v:0,g:0,out:'양성대조 웰에는 환자 검체가 없어요. 검체 웰 안에서 일어난 저해는 양성대조가 알려 주지 않아요.'},
    {l:'의심스러운 검체만 희석해서 다시 돌려요',v:0,g:1,out:'의심할 단서가 있을 때만 통해요. 깨끗하게 평평한 곡선은 의심할 이유를 주지 않아요.'}
  ],why:'음성 결과를 믿으려면 그 웰에서 증폭이 일어날 수 있었다는 증거가 필요해요. 그 증거가 내부대조예요. 싱글플렉스가 멀티플렉스로 넘어가는 첫 이유예요.',cx:['ic0']},
  {t:'fn',run:(S,L)=>{S.facts.inh={act:L.inhAct,ic:L.icPlan===1};}},
  {t:'quiz',q:'환자 검체의 곡선이 양성대조보다 Ct가 4 늦고, 완만하게 누워 낮게 끝났어요. 가장 먼저 의심할 것은?',
    plot:()=>P.amp({title:'양성대조와 환자 검체',series:[{ct:27,pl:1,color:C.ink},{ct:31,pl:0.42,s:3,color:C.red}],legend:[{label:'양성대조',color:C.ink},{label:'환자 검체',color:C.red}]}),
    opts:[{l:'검체에 PCR 저해제가 남아 있어요',ok:true},{l:'프라이머 다이머가 생겼어요'},{l:'threshold가 너무 높아요'}],why:'주형이 적을 뿐이라면 곡선은 뒤로 밀려도 모양과 높이는 같아요. 기울기가 눕고 높이가 낮아졌다면 반응 자체가 눌린 거예요.'},
  {t:'draw',tag:'1-8',n:[1,2,2]},
  {t:'draw',tag:'read1',n:1,p:[0.4,0.7,1]}
]});

/* ── 1-9 결재: 설계 검증 ── */
const ord=(a,o)=>o.map(i=>a[i]);
function obj(o){return {t:'obj',name:o.name,q:o.q,ev:o.ev,opts:ord([{l:o.cite,k:'cite'},{l:o.admit,k:'admit'},{l:o.bluff,k:'bluff'}],o.ord||[0,1,2]),win:o.win,part:o.part,lose:o.lose,blf:o.blf,lesson:o.lesson,cx:o.cx};}
AQ.obj=obj;
/* 1장 결재에서 어느 과제에나 묻는 항목. 과제마다 자기 결재에서 골라 쓴다 */
AQ.minObjs=S=>({
  ntc:obj({name:'NTC와 프라이머 다이머',q:'NTC는 깨끗한가. 프라이머 다이머는 확인했나?',ord:[1,0,2],
      ev:S=>{const d=S.assay.d.dimer||S.assay.d.grun,hot=S.assay.ta>=S.assay.taOpt+2,l=!d?2:hot?1:0;return {lvl:l,text:!d?'SYBR 멜트 커브: 피크 하나, NTC 증폭 없음.':'SYBR 멜트 커브에서 곁 산물 확인. 조치: '+(hot?'어닐링 온도를 '+S.assay.ta+'°C로 올려 완화.':'없음.')};},
      cite:'멜트 커브와 NTC 결과를 내요.',admit:'곁 산물이 남아 있어요. 프라이머 교체 계획을 내요.',bluff:'프로브 방식이라 다이머는 신호가 안 나니 상관없다고 답해요.',
      win:'"피크 하나, NTC 평평. 넘어가자."',part:'"온도로 눌렀다는 건 없앤 게 아니라는 뜻이지."',lose:'"신호가 안 보인다고 없는 게 아니야. LoD 근처에서 프라이머를 누가 먹는지 생각해 봤나?"',
      lesson:'프로브 방식에서도 프라이머는 SYBR과 멜트 커브로 먼저 검증해요. 다이머는 신호가 아니라 감도로 값을 치르게 해요.'}),
  eff:obj({name:'증폭 효율',q:'증폭 효율과 직선성은? 표준곡선을 어떻게 짰지?',ord:[0,2,1],
      ev:S=>{const s=S.facts.std||{},l=s.pass&&s.pts>=5&&s.rep>=3?2:s.pass?1:0;return {lvl:l,text:(s.pts||0)+'포인트 × '+(s.rep||0)+'반복. 효율 '+((s.E||0)*100).toFixed(1)+'%, R² '+(s.r2||0).toFixed(3)+'.'+(S.perks.dpcr?' 표준물질은 디지털 PCR로 정량.':'')};},
      cite:'표준곡선과 기울기, 효율, R²를 내요.',admit:'포인트나 반복이 부족했어요. 보강 실험 계획을 내요.',bluff:'곡선이 직선처럼 보이니 충분하다고 답해요.',
      win:'"5포인트 이상, 3반복, 효율과 R² 모두 기준 안. 됐다."',part:'"숫자는 기준 안인데, 이 점 몇 개로 그은 선을 믿으라는 건가."',lose:'"이건 기준 밖이야. 기준 밖의 숫자를 들고 통과를 기대했나."',
      lesson:'효율과 R²가 기준 안이라는 것을 5개 이상 농도와 3반복으로 보여요. 숫자와 함께 그 숫자를 얻은 설계를 내요.'}),
  lod:obj({name:'LoD의 근거',q:'LoD는 몇 카피인가. 그 숫자를 어떻게 정했지?',ord:[2,0,1],
      ev:S=>{const l=S.facts.lod||{v:'?',n:0,hit:0,g:0};return {lvl:l.g,text:'선언값 '+l.v+' 카피/반응. 수준당 '+l.n+'반복, 그 농도의 양성률 '+Math.round(l.hit*100)+'%.'};},
      cite:'농도별 양성률 표를 내요.',admit:'반복수가 부족했어요. 20반복 확인시험을 약속해요.',bluff:'돌린 웰이 전부 양성이었으니 100%라고 답해요.',
      win:'"20반복 이상, 95% 이상. 값과 근거가 맞는다."',part:'"이 반복수로는 95%를 말하기에 얇다. 값이 틀렸다는 게 아니라 근거가 얇다는 거야."',lose:'"세 번 돌려 세 번 나왔다고 95%인가. 신뢰구간을 계산해 봤나."',
      lesson:'LoD는 값과 반복수를 함께 말해요. 20반복 중 19회 이상 양성이 흔한 기준이에요.',cx:['ci']}),
  prec:obj({name:'정밀도',q:'날짜가 바뀌고 사람이 바뀌어도 같은 값이 나오나?',ord:[2,1,0],
      ev:S=>{const p=S.facts.prec||{days:0,ops:0,lv:'1',g:0};return {lvl:p.g,text:p.days+'일 × 작업자 '+p.ops+'명 × '+(p.lv==='3'?'3개 농도 수준':'1개 농도 수준')+'.'};},
      cite:'정밀도 시험표를 내요.',admit:'조건이 부족했어요. 날짜와 작업자를 늘린 시험 계획을 내요.',bluff:'내가 돌릴 때는 늘 같은 값이 나왔다고 답해요.',
      win:'"여러 날, 두 사람, LoD 근처 농도까지. 됐다."',part:'"빠진 축이 있군. 그 축에서 흔들리면 어떻게 알지?"',lose:'"하루, 한 사람. 그건 정밀도 시험이 아니라 반복 측정이야."',
      lesson:'정밀도는 흔들릴 수 있는 축을 일부러 흔들어서 봐요. 날짜, 작업자, 농도 수준.'}),
  inh:obj({name:'저해와 위음성',q:'환자 검체에는 PCR을 누르는 물질이 있다. 저해로 생기는 위음성은 어떻게 막지?',ord:[0,2,1],
      ev:S=>{const h=S.facts.inh||{act:'none',ic:false},act={extract:'추출 세척 강화',dilute:'검체 5배 희석',bsa:'BSA 첨가',none:'없음'}[h.act],l=h.act==='extract'&&h.ic?2:(h.act!=='none'||h.ic)?1:0;return {lvl:l,text:'매트릭스 시험에서 저해 확인. 대책: '+act+'. 내부대조: '+(h.ic?'다음 버전 과제로 등록.':'계획 없음.')};},
      cite:'매트릭스 시험과 대책을 내요.',admit:'대책이 반쪽이에요. 정제 개선과 내부대조 도입 계획을 내요.',bluff:'양성대조가 뜨면 문제없는 것 아니냐고 답해요.',
      win:'"저해제는 정제에서 줄이고, 남은 위험은 내부대조로 잡는다. 순서가 맞다."',part:'"반은 됐다. 나머지 반이 없으면 음성 결과를 어떻게 믿지?"',lose:'"양성대조 웰에는 환자 검체가 없어. 그 웰이 무엇을 보증하나."',
      lesson:'저해는 정제에서 먼저 줄이고, 그래도 남는 위험은 내부대조로 드러내요.'}),
  integ:obj({name:'데이터 무결성',q:'마지막이다. 분석에서 뺀 데이터가 있나. 있다면 기준은?',ord:[1,0,2],
      ev:S=>{const o=S.facts.out,bad=o==='delete'||S.flags.thr;return {lvl:bad?0:2,text:bad?'기록 없이 제외하거나 설정을 바꾼 데이터가 있어요.':o?'이상치 1웰. 제외 사유와 원자료를 함께 보관.':'제외한 데이터 없음. 원자료 전부 보관.'};},
      cite:'원자료와 제외 기록을 내요.',admit:'기록 없이 손댄 데이터가 있어요. 원자료를 복원하고 경위서를 써요.',bluff:'뺀 데이터는 없다고 답해요.',
      win:'"원자료가 그대로 있고 뺀 이유가 적혀 있군. 이게 제일 중요해."',part:'"기록은 있는데 기준이 흐리군."',lose:'"장비 로그에는 웰이 96개인데 분석 파일에는 95개야. 나머지 하나는 어디 갔지?"',blf:'"없다고? 장비 로그와 분석 파일의 웰 수가 다른데." 방 안이 조용해져요.',
      lesson:'원자료, 분석 설정, 제외한 데이터와 이유를 그대로 남겨요. 결과보다 과정이 심사 대상이에요.',cx:['integrity']}),
});
add({id:'1-9',ch:1,track:'mol',boss:'min',title:'설계 검증 결재',sub:'QA 민 팀장',goal:'그동안 쌓은 자료로 설계를 방어해요. 근거가 있으면 자료를 내고, 없으면 인정해요.',steps:(S)=>{
  const f=S.facts,over=S.day-S.deadline,C1=AQ.minObjs(S);
  return [
    say('min','민 팀장이다. 한 일을 듣자. 나는 결과보다 **그 결과를 믿어도 되는 이유**를 묻는다.','근거가 있으면 자료를 내라. 없으면 없다고 해라. 없는 걸 있다고 하면 그게 제일 오래 걸린다.',over>0?'그리고 기한을 '+over+'일 넘겼군. 그 얘기는 끝나고 하지.':null),
    {t:'fn',run:(S,L)=>{if(over>0)L.sus=Math.min(120,L.sus+Math.min(15,over));}},
    obj({name:'타깃 선정 근거',q:'왜 이 유전자, 이 구간인가. 근연종과는 어떻게 구분하지?',ord:[0,1,2],
      ev:S=>{const A=S.assay,k=gene(S).kind,r=win(S).role,l=k==='good'&&r==='good'?2:(r==='good'&&(k==='hk'||k==='homolog'))||(k==='good'&&(r==='weak5'||r==='end1'))?1:0;return {lvl:l,text:'타깃 '+gene(S).n+', 구간 '+A.region+'. 표적 5주와 근연종 2종의 정렬 자료.'};},
      cite:'정렬 자료를 내요. 표적 균주에서 보존되고 근연종과는 3′ 끝이 달라요.',admit:'타깃 선정에 약점이 있어요. 구간을 옮기는 재설계안을 내요.',bluff:'감도가 잘 나오니 타깃은 문제없다고 답해요.',
      win:'"표적 전부에서 보존, 근연종과 3′ 불일치. 좋다."',part:'"설계가 까다로운 유전자를 골랐군. 변이 균주 자료를 더 봐야겠다."',lose:'"이 정렬을 보고도 여기를 골랐나. 근연종과 같은 서열이거나 표적끼리도 다른 자리잖아."',
      lesson:'타깃 선정의 근거는 정렬 자료예요. 포괄성과 배타성을 서열 수준에서 먼저 보이고, 실험으로 확인해요.'}),
    C1.ntc,
    C1.eff,
    {t:'draw',tag:'boss1',n:[0,1,2],bq:1},
    C1.lod,
    obj({name:'근연종 교차반응',q:S=>'근연종 *'+S.sc.nb[0]+'*에서 증폭되지 않는다는 근거는?',ord:[0,1,2],
      ev:S=>{const sp=S.facts.spec||{sel:[],found:[]},tested=sp.sel.indexOf('n1')>=0,found=sp.found.indexOf('xr')>=0,live=M.assay(S.assay).xr>0,NB=S.sc.nb[0];
        if(found)return sp.act==='redesign'?{lvl:2,text:'패널에서 교차반응을 확인하고 재설계. 재시험에서 '+NB+' 10⁶ 카피 미검출.'}:{lvl:1,text:NB+'에서 교차반응 확인. 조치: '+(sp.act==='ta'?'어닐링 온도 상향.':'사용설명서에 한계로 기재.')};
        if(live)return {lvl:0,text:NB+'는 패널에 넣지 않았어요. 정렬 자료만 있어요.',reveal:'민 팀장이 출력물 한 장을 내밀어요. "QA에서 '+NB+' DNA로 미리 돌려 봤어. **증폭 곡선이 떴다.**"'};
        return tested?{lvl:2,text:NB+' DNA 10⁶ 카피에서 미검출.'}:{lvl:1,text:NB+'는 패널에 넣지 않았어요. 정렬 자료만 있어요.'};},
      cite:'배타성 시험 결과를 내요.',admit:'근연종 시험이 부족했어요. 추가 시험을 약속해요.',bluff:'서열 정렬에서 다르니 실험은 필요 없다고 답해요.',
      win:'"가장 가까운 종을 고농도로 넣어 미검출. 이게 배타성 시험이지."',part:'"알고는 있군. 다만 이건 해결이 아니라 관리야."',lose:'"가장 틀리기 쉬운 문제를 시험에서 뺐군. 그 문제를 QA가 대신 풀었고."',
      lesson:'찾지 못한 문제는 사라지지 않아요. 결재에서, 아니면 출시 뒤에 남이 찾아요.'}),
    obj({name:'표적 균주의 다양성',q:'표적 균주는 전부 잡나. 유전형이 다른 균주, 플라스미드가 없는 균주는?',ord:[1,2,0],
      ev:S=>{const sp=S.facts.spec||{sel:[],found:[]},both=sp.sel.indexOf('t3')>=0&&sp.sel.indexOf('t4')>=0,found=sp.found.indexOf('incl')>=0,inc=S.assay.d.incl>0;
        if(found)return sp.act==='redesign'?{lvl:2,text:'패널에서 미검출 균주를 확인하고 재설계. 재시험에서 모두 검출.'}:{lvl:1,text:'일부 균주 미검출 확인. 조치: '+(sp.act==='doc'?'사용설명서에 한계로 기재.':'없음.')};
        if(inc)return {lvl:0,text:'유전형이 다른 균주 일부는 패널에 넣지 않았어요.',reveal:gene(S).kind==='plasmid'?'"플라스미드가 없는 균주를 구해서 돌려 봤다. **안 뜨더군.**"':'"해외 분리주 하나를 구해서 돌려 봤다. **안 뜨더군.**"'};
        return both?{lvl:2,text:'해외 분리주와 플라스미드 결손 균주까지 모두 검출.'}:{lvl:1,text:'유전형이 다른 균주 일부는 패널에 넣지 않았어요.'};},
      cite:'포괄성 시험 결과를 내요.',admit:'균주 구성이 부족했어요. 추가 균주로 시험하겠다고 해요.',bluff:'표준 균주에서 잘 나오니 다른 균주도 같을 것이라고 답해요.',
      win:'"계통이 다른 균주까지 넣었군. 포괄성은 됐다."',part:'"놓치는 균주가 있다는 걸 알고 있다는 것까지는 인정하지."',lose:'"표준 균주 하나로 종 전체를 말할 수는 없어."',
      lesson:'포괄성 패널은 지역과 유전형이 다른 균주로 짜요. 표준 균주는 그 종의 한 예일 뿐이에요.'}),
    {t:'draw',tag:'boss1',n:[0,1,2],bq:1},
    C1.prec,
    C1.inh,
    C1.integ,
    {t:'verdict',text:{'승인':'"설계 검증 통과. 시제품 생산으로 넘겨." 민 팀장이 결재란에 도장을 찍어요.','조건부 승인':'"큰 줄기는 됐다. 보완 항목을 처리하고 다시 가져와." 도장 옆에 조건이 적혀요.','반려':'"아직 내보낼 수 없다. 보완 항목부터 처리해." 결재 서류가 돌아왔어요.',ko:'질문이 이어질수록 답이 막혔어요. 민 팀장이 서류를 덮어요. "오늘은 여기까지 하지."'}}
  ];
}});
})();
