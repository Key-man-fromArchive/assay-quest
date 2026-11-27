/* 어세이 퀘스트 · 2장 멀티플렉스: 열성 질환 4-플렉스 패널. 병원체와 수치는 모두 가상이다. */
(function(){
'use strict';
const AQ=window.AQ,P=AQ.P,M=AQ.M,R=AQ.R,C=AQ.C,obj=AQ.obj;
const add=s=>AQ.stages.push(s);
const say=(who,...lines)=>({t:'say',who,lines});
const f1=x=>x.toFixed(1);
const T=[
  {id:'LVA',l:'루덴스 바이러스 A',s:'LV-A',d:'RNA. 임상적으로 가장 중요하고 저농도 검체가 많아요'},
  {id:'LVB',l:'루덴스 바이러스 B',s:'LV-B',d:'RNA. 농도는 중간'},
  {id:'NXB',l:'녹시박터',s:'NXB',d:'DNA. 1장의 어세이. 고농도 검체가 흔해요'},
  {id:'IC',l:'내부대조',s:'IC',d:'모든 웰에 같은 양을 넣어요'}
];
const DN={FAM:'FAM',HEX:'HEX',ROX:'ROX',CY5:'Cy5'},DEF={LVA:'FAM',LVB:'HEX',NXB:'ROX',IC:'CY5'};
const dye=(S,t)=>S.multi.dyes[t]||DEF[t];
const col=(S,t)=>C[dye(S,t)];
const tn=id=>T.find(t=>t.id===id);

/* ── 2-1 형광 채널 배정 ── */
add({id:'2-1',ch:2,track:'mol',title:'형광 채널 배정',sub:'네 타깃, 네 가지 색',days:2,goal:'타깃마다 형광단을 정하고 장비 설정을 맞춰요.',steps:[
  say('seo','루덴스 바이러스 A와 B, 녹시박터, 그리고 내부대조. 넷을 한 튜브에서 본다.','싱글에서 잘 되던 것이 섞으면 안 된다. 그게 멀티플렉스야. 첫 일은 **색 정하기**.'),
  say('seo','우리 장비는 채널이 넷이야. FAM, HEX, ROX, Cy5. 형광단이 내는 빛은 피크 하나로 끝나지 않고 긴 파장 쪽으로 꼬리가 길어. 그 꼬리가 옆 채널에 걸려.'),
  {t:'assign',key:'dyes',q:'타깃마다 형광단을 하나씩 배정해요.',uniq:true,
    pre:()=>P.spectra({title:'형광단의 방출 스펙트럼 (모양을 단순화한 그림)',dyes:[{name:'FAM',peak:520,w:17,color:C.FAM},{name:'HEX',peak:556,w:17,color:C.HEX},{name:'ROX',peak:608,w:18,color:C.ROX},{name:'Cy5',peak:668,w:18,color:C.CY5}],bands:[{lo:510,hi:534,color:C.FAM,label:'채널 1'},{lo:548,hi:572,color:C.HEX,label:'2'},{lo:600,hi:624,color:C.ROX,label:'3'},{lo:660,hi:690,color:C.CY5,label:'4'}],note:'세로 띠가 각 채널이 읽는 파장이에요. 왼쪽 형광단의 꼬리가 오른쪽 채널에 걸려요. FAM이 가장 밝아요.'}),
    rows:T.map(t=>({id:t.id,l:t.l,d:t.d})),opts:[['FAM','FAM'],['HEX','HEX'],['ROX','ROX'],['CY5','Cy5']],best:{LVA:'FAM',LVB:'CY5',NXB:'ROX',IC:'HEX'},worst:{LVA:'HEX',LVB:'ROX',NXB:'FAM',IC:'CY5'},
    done:(m,S)=>{
      const lv=t=>t==='LVA'||t==='LVB',who={};Object.keys(m).forEach(t=>{who[m[t]]=t;});
      let g=2,xt=1;const n=[];
      if(m.LVA!=='FAM'){g=1;n.push('가장 잡기 어려운 루덴스 A에 가장 밝은 FAM을 주지 않았어요.');}
      if(m.IC==='FAM'){g=0;n.push('가장 밝은 FAM을 늘 양성으로 나오는 내부대조에 썼어요.');}
      if(m.NXB==='FAM'&&lv(who.HEX)){g=0;xt=2;n.push('고농도가 흔한 녹시박터를 FAM에, 바이러스 타깃을 바로 옆 HEX에 놓았어요. FAM의 꼬리가 HEX에서 양성처럼 보여요.');}
      else if(m.NXB==='HEX'&&lv(who.ROX)){g=Math.min(g,1);n.push('고농도 녹시박터(HEX)의 꼬리가 ROX의 바이러스 타깃으로 넘어가요.');}
      if(g===2)n.push('가장 어려운 타깃에 가장 밝은 색을 줬고, 고농도 타깃의 꼬리가 약한 타깃에 닿지 않아요.'+(m.IC==='HEX'?' 내부대조를 FAM 바로 옆에 둔 것도 좋아요.':''));
      S.multi.dyes=m;S.multi.d.xt=xt;S.facts.dye={g};
      return {g,out:n.join(' '),why:'형광단은 밝기가 다르고, 방출 스펙트럼의 꼬리는 긴 파장 쪽 옆 채널로 새요. 가장 밝은 FAM은 가장 검출하기 어려운 타깃에 줘요. 늘 강하게 나오는 타깃 바로 옆에는 약한 타깃을 두지 않아요. 내부대조는 표적이 양성이면 판정에 쓰이지 않으니 크로스토크를 받는 자리에 두기 좋아요.'};
    },cx:['dye']},
  {t:'choice',key:'passive',q:'장비 설정에 "passive reference: ROX"가 기본값으로 켜져 있어요. 네 채널을 모두 타깃에 쓰기로 했어요.',hint:'기준으로 삼는 색과 타깃에 쓰는 색이 같으면, 장비가 타깃 신호를 기준 신호로 나눠 버려.',opts:[
    {l:'기본값 ROX 그대로 둬요',g:0,out:'장비는 ROX 채널의 빛을 "웰마다 일정해야 하는 기준"으로 봐요. 그 채널에서 타깃이 증폭되면 기준이 움직이고, 모든 채널의 값이 같이 흔들려요.',fx:S=>{S.multi.passive='ROX';S.multi.d.rox=1;}},
    {l:'패시브 레퍼런스를 "없음"으로 바꾸고 ROX가 없는 마스터믹스를 써요',g:2,out:'ROX 채널이 타깃을 위해 비워졌어요. 이 장비는 패시브 레퍼런스 없이도 웰 간 보정이 돼요.',fx:S=>{S.multi.passive='none';S.multi.d.rox=0;}},
    {l:'설정은 그대로 두고, ROX가 든 마스터믹스에 ROX 프로브를 같이 써요',g:0,out:'패시브 레퍼런스의 ROX와 프로브의 ROX가 같은 채널에서 겹쳐요. 어느 쪽 빛인지 장비는 구분하지 못해요.',fx:S=>{S.multi.passive='ROX';S.multi.d.rox=1;}}
  ],why:'패시브 레퍼런스는 웰마다 다른 광학 편차를 나눠서 없애려고 넣어요. 그 색을 타깃에도 쓰면 나누는 값 자체가 증폭과 함께 변해요. 그 채널을 타깃에 쓰려면 패시브 레퍼런스를 꺼요.',cx:['passive']},
  {t:'draw',tag:'2-1',n:[1,2,2]}
]});

/* ── 2-2 올리고 상호작용. 세트의 단독 효율과 서로 부딪치는 쌍은 시나리오가 정한다 ── */
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return ((h>>>0)%1000)/1000;};
const OL=[];T.forEach(t=>{OL.push({t:t.id,o:'F'},{t:t.id,o:'R'});});
const OLN=['A·F','A·R','B·F','B·R','N·F','N·R','I·F','I·R'];
function pairV(S,sets,a,b){
  const ka=a.t+':'+sets[a.t]+':'+a.o,kb=b.t+':'+sets[b.t]+':'+b.o,k=ka<kb?ka+'|'+kb:kb+'|'+ka,h=S.sc.hot[k];
  if(h!=null)return h;
  if(a.t==='NXB'&&b.t==='NXB'&&a.o!==b.o&&sets.NXB==='A'&&S.assay.d.dimer>0)return -8.6;
  return -(1.6+hash(k)*3.2);
}
function matrix(S,sets){
  const v=OL.map(a=>OL.map(b=>pairV(S,sets,a,b))),hot=[];let worst=0;
  for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){if(v[i][j]<worst)worst=v[i][j];if(v[i][j]<=-7)hot.push({t:[OL[i].t,OL[j].t],v:v[i][j]});}
  return {v,worst,hot};
}
const setE=(S,t,sets)=>{const e=S.sc.setE[t][(sets||S.multi.sets)[t]];return e==null?M.assay(S.assay).E:e;};
const sumE=(S,c)=>['LVA','LVB','IC'].reduce((x,t)=>x+S.sc.setE[t][c[t]],0);
/* 기준 안에 드는 조합 가운데 단독 효율의 합이 가장 큰 것. 녹시박터는 되도록 1장 그대로 둔다 */
function bestSets(S){
  const ns=S.sc.nset;let all=[{}];
  Object.keys(ns).forEach(t=>{const nx=[];all.forEach(c=>{for(let i=0;i<ns[t];i++){const d=Object.assign({},c);d[t]='ABC'[i];nx.push(d);}});all=nx;});
  const sc=all.map(c=>({c,w:matrix(S,c).worst,e:sumE(S,c)})),ok=sc.filter(x=>x.w>-7),okA=ok.filter(x=>x.c.NXB==='A');
  if(okA.length)return okA.sort((a,b)=>b.e-a.e)[0];
  if(ok.length)return ok.sort((a,b)=>b.e-a.e)[0];
  return sc.sort((a,b)=>b.w-a.w)[0];
}
AQ.bestSets=bestSets;
add({id:'2-2',ch:2,track:'mol',title:'올리고 상호작용',sub:'열두 개가 한 튜브에',days:1,goal:'프라이머끼리 붙지 않는 세트 조합을 찾아요.',steps:S=>{
  const sc=S.sc,so=t=>'ABC'.slice(0,sc.nset[t]).split('').map(k=>[k,k+' · '+Math.round(sc.setE[t][k]*100)+'%']);
  return [
    say('seo','타깃마다 프라이머 둘에 프로브 하나. 넷이면 올리고가 열두 개야. 각자는 깨끗해도 **서로 만나면** 얘기가 달라져.','설계팀이 타깃마다 후보 세트를 몇 개씩 뽑아 놨어. 세트 이름 옆 숫자가 단독 효율이야. 단독으로 제일 좋은 것끼리 먼저 골라 놨는데, 그 조합이 서로 어떨지는 계산해 봐야 알지.'),
    {t:'draw',tag:'2-2g',n:1},
    {t:'exp',key:'sets',title:'올리고 상호작용 계산',desc:'타깃마다 세트를 골라 조합하고, 프라이머 3′ 끝끼리 붙는 세기(ΔG, kcal/mol)를 계산해요. 더 음수일수록 강하게 붙어요. 이 과제의 기준은 −7보다 약할 것. 계산은 몇 번이든 무료예요. 확정하면 세트 주문에 90만원과 6일이 들어요. 녹시박터를 새 설계(B)로 바꾸면 30만원과 재검증 8일이 더 들어요.',runLabel:'계산 실행',accept:'이 조합으로 확정',max:8,best:S=>bestSets(S).c,worst:()=>sc.top,
      ctl:[{id:'LVA',l:'루덴스 A',o:so('LVA'),d:sc.top.LVA},{id:'LVB',l:'루덴스 B',o:so('LVB'),d:sc.top.LVB},{id:'NXB',l:'녹시박터',o:[['A','A · 1장 그대로'],['B','B · 새 설계 (재검증 +8일)']],d:'A',col:1},{id:'IC',l:'내부대조',o:so('IC'),d:sc.top.IC}],
      cost:()=>[0,0],
      run:(p,S)=>{
        const m=matrix(S,p);
        return {html:P.heat({title:'프라이머 3′ 끝 상호작용 ΔG',rows:OLN,cols:OLN,vals:m.v,lo:-4,hi:-10,fmt:v=>v.toFixed(1),note:'A 루덴스 A, B 루덴스 B, N 녹시박터, I 내부대조. F 정방향, R 역방향.'})+P.table({title:'이 조합의 요약',head:['가장 강한 결합','기준 초과','단독 효율 A · B · N · I'],rows:[[{t:m.worst.toFixed(1),c:m.worst<=-7?'bad':'ok'},{t:m.hot.length+'쌍',c:m.hot.length?'bad':'ok'},T.map(t=>Math.round(setE(S,t.id,p)*100)+'%').join(' · ')]]}),data:{worst:m.worst,hot:m.hot.length}};
      },
      done:(res,p,S,L,G)=>{
        const m=S.multi,w=res.data.worst,b=bestSets(S),low=sumE(S,p)<b.e-0.011;
        G.spend(90+(p.NXB==='B'?30:0),6+(p.NXB==='B'?8:0));m.sets=Object.assign({},p);m.d.xd=w<=-9?2:w<=-7?1:0;if(m.d.xd)G.knowM('xd');
        if(p.NXB==='B'){AQ.redesign(S,'both');const A=S.assay,gg=S.sc.genes.find(x=>x.kind==='good');A.d.xr=0;A.d.incl=0;A.inc0=0;A.snp=0;A.target=gg.id;A.cpg=gg.cpg;A.region=S.sc.wins.find(x=>x.role==='good').k;A.known={};S.flags.nxbNew=1;}
        const g=w>-7?(low?1:2):0;S.facts.sets={worst:w};
        return {g,out:g===2?'가장 강한 결합이 '+w.toFixed(1)+'. 기준 안이고, 기준 안에 드는 조합 가운데 단독 효율도 가장 좋아요.':g===1?'상호작용은 기준 안으로 들어왔어요. 다만 효율을 덜 내주고도 기준 안에 드는 조합이 있었어요.':'기준을 넘는 쌍('+w.toFixed(1)+')을 안고 가요. 그 두 타깃은 서로의 프라이머를 붙잡아요.',why:'단독 성능이 가장 좋은 세트끼리 모은다고 가장 좋은 멀티플렉스가 되지 않아요. 한 쌍의 강한 결합이 두 타깃의 감도를 함께 깎아요. 조금 덜 좋은 세트로 바꿔 전체를 살리되, 내주는 효율은 가장 적게 해요.'};
      }},
    {t:'draw',tag:'2-2',n:[1,2,2]}
  ];
}});

/* ── 2-3 역전사 조건. 알맞은 온도와 시간은 시나리오가 정한다 ── */
const rtPen=(S,t,m)=>{const d=t-S.sc.rtT;return (d===0?0:d===-5?0.8:d<-5?1.5:0.35)+(m<S.sc.rtM?0.6:0);};
add({id:'2-3',ch:2,track:'mol',title:'역전사 조건',sub:'RNA 타깃을 위한 한 단계',days:1,goal:'역전사 방식과 대조, 온도와 시간을 정해요.',steps:[
  say('seo','루덴스 바이러스는 RNA 바이러스야. PCR 전에 RNA를 cDNA로 바꾸는 **역전사** 단계가 필요해.','녹시박터는 DNA라 역전사 없이도 증폭돼. 한 튜브에 RNA 타깃과 DNA 타깃이 같이 있는 셈이야.'),
  {t:'choice',key:'rtMode',q:'역전사와 PCR을 어떻게 구성할까요?',hint:'진단 키트를 쓰는 사람은 뚜껑을 여는 횟수가 적을수록 좋아.',opts:[
    {l:'원스텝: 한 튜브에서 역전사와 PCR을 이어서',v:'one',g:2,out:'검체를 넣고 뚜껑을 닫으면 끝까지 열지 않아요. 손이 덜 가고 오염될 틈이 없어요. 역전사는 PCR의 역방향 프라이머가 맡아요.'},
    {l:'투스텝: 역전사를 따로 하고 cDNA를 옮겨 PCR',v:'two',g:1,out:'cDNA를 남겨 여러 실험에 쓸 수 있어 연구에는 좋아요. 키트로는 단계가 하나 늘고, 튜브를 여는 순간마다 오염과 손실의 틈이 생겨요.'}
  ],why:'원스텝은 닫힌 튜브로 끝나서 진단에 맞고, 투스텝은 cDNA를 여러 타깃에 나눠 쓸 수 있어 연구에 맞아요. 원스텝에서는 유전자 특이 프라이머로 역전사해요.',cx:['onestep']},
  {t:'quiz',q:'루덴스 A 양성대조(RNA)를 돌리는데, 역전사효소를 뺀 대조 웰(no-RT)에서도 Ct 31에 신호가 떴어요. 무슨 뜻일까요?',opts:[{l:'시료나 시약에 루덴스 A의 DNA(플라스미드나 증폭 산물)가 섞여 있어요',ok:true},{l:'RNA가 열에 강해서 역전사 없이도 증폭됐어요'},{l:'역전사효소가 없어도 중합효소가 RNA를 주형으로 써요'}],why:'이 반응의 DNA 중합효소는 RNA를 주형으로 쓰지 못해요. 역전사 없이 뜬 신호는 DNA에서 온 거예요. 양성대조를 만들 때 쓴 플라스미드나 이전 실험의 증폭 산물이 가장 흔한 범인이에요.',after:(ok,S)=>{S.facts.nort=ok;},cx:['nort']},
  say('seo','역전사 온도와 시간도 잡자. 이 효소의 권장 범위는 45~55°C야. RNA는 2차 구조가 많아서 온도가 낮으면 프라이머가 못 들어가고, 너무 높으면 효소가 버티지 못해. 어디가 맞는지는 타깃마다 달라.'),
  {t:'exp',key:'rt',title:'역전사 조건 매트릭스',desc:'루덴스 A RNA 10³ 카피. 온도 셋, 시간 셋.',once:true,cost:()=>[25,1],
    run:(p,S)=>{
      const ts=[45,50,55],ms=[5,10,20];
      return {html:P.heat({title:'역전사 조건별 Ct · 세로 온도, 가로 시간',rows:ts.map(t=>t+'°C'),cols:ms.map(m=>m+'분'),vals:ts.map(t=>ms.map(m=>27+rtPen(S,t,m)+R.n(0,0.015))),lo:26.9,hi:28.7,fmt:v=>f1(v)}),data:{}};
    }},
  {t:'assign',key:'rtCond',q:'역전사 조건을 정해요. 같은 Ct라면 짧은 쪽이 좋아요.',rows:[{id:'t',l:'온도',opts:[[45,'45°C'],[50,'50°C'],[55,'55°C']]},{id:'m',l:'시간',opts:[[5,'5분'],[10,'10분'],[20,'20분']]}],opts:[],best:S=>({t:S.sc.rtT,m:S.sc.rtM}),worst:()=>({t:45,m:5}),
    done:(m,S)=>{
      const sc=S.sc,pen=rtPen(S,m.t,m.m),g=m.t===sc.rtT?(m.m===sc.rtM?2:m.m>sc.rtM?1:0):0;
      return {g,out:g===2?'Ct가 가장 이른 조건 가운데 가장 짧아요.':g===1?'Ct는 가장 이른 조건과 같아요. 런마다 '+(m.m-sc.rtM)+'분을 더 쓰는 조건이에요. 하루 여러 번 돌리는 검사실에서는 그 시간이 쌓여요.':m.t<sc.rtT?'Ct가 '+f1(pen)+' 늦어요. 낮은 온도에서 RNA의 2차 구조가 풀리지 않았어요. 시간을 늘려도 못 들어간 자리는 그대로예요.':m.t>sc.rtT?'Ct가 '+f1(pen)+' 늦어요. 온도가 높아 효소가 약해졌어요.':'온도는 맞아요. 시간이 모자라 역전사가 다 끝나지 않았어요. Ct가 '+f1(pen)+' 늦어요.',why:'역전사 조건도 그래디언트로 정해요. 같은 Ct라면 짧은 쪽이 좋아요. 효소마다 권장 범위가 다르니 그 범위 안에서 타깃별로 확인해요.'};
    },cx:['rna']},
  {t:'fn',run:(S,L)=>{S.facts.rt={mode:L.rtMode};}},
  {t:'draw',tag:'2-3',n:[1,2,2]}
]});

/* ── 2-4 싱글 대 멀티 ── */
function dct(S,p){
  const hot=matrix(S,S.multi.sets).hot,o={};
  T.forEach(t=>{
    let x=0.15;hot.forEach(h=>{if(h.t.indexOf(t.id)>=0)x+=h.v<=-9?1.3:0.8;});
    if(p.mm==='std')x+=0.55+(setE(S,t.id)<0.95?0.35:0);
    if(p.pc==='400'&&p.mm==='std')x+=0.25;if(p.pc==='200')x-=0.15;
    o[t.id]=Math.max(0,x+R.n(0,0.07));
  });
  return o;
}
add({id:'2-4',ch:2,track:'mol',title:'싱글 대 멀티',sub:'섞어도 같은가',days:1,goal:'각 타깃의 Ct가 단독 반응과 멀티플렉스에서 같은지 봐요.',steps:[
  say('seo','올리고가 다 왔어. 이제 진짜로 섞는다.','타깃마다 **단독으로 돌린 Ct**와 **넷을 섞어 돌린 Ct**를 나란히 봐. 차이가 1 Ct를 넘으면 그 타깃은 멀티플렉스에서 손해를 보고 있는 거야.'),
  {t:'exp',key:'svm',title:'싱글 대 멀티 비교',desc:'같은 주형(10³ 카피)으로 단독 반응과 4-플렉스 반응을 돌려 Ct 차이를 봐요. 합격 기준은 차이 1.0 이하.',max:3,best:{mm:'multi',pc:'200'},worst:{mm:'std',pc:'400'},
    ctl:[{id:'mm',l:'마스터믹스',o:S=>[['std','일반 2×'],['multi','멀티플렉스 전용'+(S.perks.mmx?' (보유)':' (+200만원)')]],d:S=>S.perks.mmx?'multi':'std',col:1},{id:'pc',l:'프라이머 농도',o:[['400','각 400 nM'],['200','각 200 nM']],d:'400'}],
    cost:(p,S)=>[40+(p.mm==='multi'&&!S.perks.mmx?200:0),1],
    run:(p,S,L,G)=>{
      const m=S.multi;if(p.mm==='multi')S.perks.mmx=1;
      if(m.d.rox){
        m.d.rox=0;m.passive='none';m.known.rox=1;const rt=T.find(t=>dye(S,t.id)==='ROX');
        return {html:P.amp({title:'ROX 채널 · '+rt.l,series:[{ct:24,pl:0.5,saw:0.09,color:C.ROX},{ct:24.6,pl:0.42,saw:0.11,color:C.ROX}],legend:[{label:rt.l+' (ROX)',color:C.ROX}]}),invalid:true,msg:'곡선이 톱니처럼 흔들려. 장비가 ROX를 패시브 레퍼런스로 보고 모든 신호를 그 값으로 나눴어. **패시브 레퍼런스 설정을 끄고** ROX 없는 마스터믹스로 다시 돌려.'};
      }
      const d=dct(S,p),mx=Math.max.apply(null,T.map(t=>d[t.id]));
      return {html:P.bars({title:'ΔCt = 멀티플렉스 Ct − 단독 Ct',items:T.map(t=>({label:t.s,v:d[t.id],color:col(S,t.id),note:'+'+f1(d[t.id])})),ymin:0,ymax:Math.max(2,mx),refs:[{v:1,label:'허용 한계 1.0'}],ylab:'ΔCt'}),data:{mx}};
    },
    done:(res,p,S,L)=>{
      const mx=res.data.mx,g=mx<=1?2:mx<=1.5?1:0;S.multi.mmix=p.mm;S.multi.pc=p.pc;S.facts.svm={mx,g};L.svmBad=mx>1;
      return {g,out:g===2?'네 타깃 모두 차이 1.0 안이에요. 섞어도 같다고 말할 수 있어요.':'차이가 가장 큰 타깃이 +'+f1(mx)+'이에요. 그 타깃은 섞으면서 감도를 잃었어요.',why:'멀티플렉스에서 Ct가 밀리는 이유는 둘이에요. 올리고끼리 붙어 서로 방해하거나, 여러 타깃이 효소와 dNTP를 나눠 써서 모자라거나. 앞의 것은 서열로, 뒤의 것은 조성(전용 마스터믹스, 프라이머 농도)으로 풀어요.'};
    },cx:['svm']},
  {t:'choice',if:(S,L)=>L.svmBad,q:'ΔCt가 1.0을 넘는 타깃이 남았어요. 어떻게 할까요?',hint:'모든 타깃이 같이 밀렸는지, 몇 타깃만 밀렸는지에 따라 원인이 달라.',opts:[
    {l:'간섭이 큰 프라이머 세트를 바꾸고 농도를 낮춰 다시 확인해요',d:'45만원, 7일',g:2,out:'세트를 바꾸고 농도를 낮춰 다시 돌렸어요. 네 타깃 모두 차이 1.0 안으로 들어왔어요.',fx:(S,L,G)=>{G.spend(45,7);const m=S.multi,b=bestSets(S).c;m.sets=Object.assign({},b,{NXB:m.sets.NXB==='B'?'B':b.NXB});if(m.sets.NXB==='B'&&!S.flags.nxbNew){AQ.redesign(S,'primer');S.flags.nxbNew=1;}const w=matrix(S,m.sets).worst;m.d.xd=w<=-9?2:w<=-7?1:0;S.facts.sets={worst:w};m.pc='200';S.facts.svm={mx:0.8,g:2};}},
    {l:'사이클 수를 45로 늘려 늦게라도 뜨게 해요',g:1,out:'늦게라도 뜨기는 해요. 늘린 사이클만큼 후반의 비특이 신호도 양성 구간에 들어와요.'},
    {l:'허용 기준을 ΔCt 2.0으로 넓힌다',g:0,out:'기준을 결과에 맞췄어요. 2 Ct는 감도 4배 차이예요.',fx:(S,L,G)=>{G.trust(-5);}}
  ],why:'기준은 결과를 보기 전에 정하고, 결과가 기준에 못 미치면 어세이를 고쳐요. 순서가 바뀌면 검증이 아니에요.'},
  {t:'draw',tag:'2-4',n:[1,2,2]}
]});

/* ── 2-5 크로스토크 ── */
const GM=15+1.7*Math.log(1/0.04-1);
add({id:'2-5',ch:2,track:'mol',title:'크로스토크',sub:'옆 채널의 그림자',days:1,goal:'채널 간 크로스토크를 재고 보정해요.',steps:[
  say('seo','색을 정할 때 본 그 꼬리, 이제 실제로 얼마나 넘어가는지 재 보자.','형광단 하나만 든 고농도 양성 웰을 네 채널로 다 읽어. 자기 채널이 아닌 곳에 숫자가 찍히면 그게 크로스토크야.'),
  {t:'exp',key:'xt',title:'크로스토크 측정',desc:'표의 세로는 웰에 넣은 형광, 가로는 읽은 채널이에요. 대각선 밖의 숫자가 크로스토크예요.',max:2,best:{cal:'y'},worst:{cal:'n'},
    ctl:[{id:'cal',l:'색 보정',o:[['n','보정 없이 측정'],['y','단일 형광 보정 플레이트부터 (+25만원, 1일)']],col:1}],cost:p=>[20+(p.cal==='y'?25:0),1+(p.cal==='y'?1:0)],
    run:(p,S,L,G)=>{
      const cal=p.cal==='y',ch=['FAM','HEX','ROX','Cy5'],v=S.sc.xt.map((r,i)=>r.map((x,j)=>i===j?100:cal?Math.min(0.3,x*0.04):x)),fh=S.sc.xt[0][1];
      if(!cal)G.knowM('xt');
      return {html:P.heat({title:'넣은 형광(세로)이 각 채널(가로)에서 읽힌 비율 %',rows:ch,cols:ch,vals:v,lo:0,hi:11,diag:1,fmt:x=>x>=100?'100':x.toFixed(1)})+P.amp({title:'HEX 채널 확대 · FAM 타깃만 든 고농도 검체',series:[cal?{ct:null,color:C.HEX}:{ct:15,mid:GM,pl:fh/100,color:C.HEX}],thr:0.04,ymax:0.3,legend:[{label:'HEX 채널 신호',color:C.HEX}],note:cal?'보정 뒤에는 HEX 채널이 평평해요.':'이 검체에는 HEX 타깃이 없어요. 그런데 HEX 채널이 threshold를 넘었어요.'}),data:{cal}};
    },
    done:(res,p,S)=>{
      const m=S.multi;m.comp=res.data.cal;if(m.comp)m.d.xt=0;S.facts.xt={comp:m.comp};
      return {g:m.comp?2:0,out:m.comp?'단일 형광 표준으로 채널마다 넘어가는 비율을 재고, 장비가 그만큼을 빼도록 했어요. 대각선 밖이 전부 0.5% 아래예요.':'FAM의 '+S.sc.xt[0][1]+'%가 HEX에서 읽혀요. FAM 타깃이 강한 검체에서는 HEX 타깃이 없어도 HEX가 양성으로 나와요.',why:'크로스토크는 형광단과 필터가 정하는 고정 비율이에요. 단일 형광 표준으로 그 비율을 재면 장비가 신호에서 빼 줘요. 이것이 색 보정이에요. 형광단이나 장비를 바꾸면 다시 재요.'};
    },cx:['xtalk']},
  {t:'quiz',q:'FAM 채널에 Ct 15의 강한 곡선이 있어요. 같은 웰의 HEX 채널에도 낮은 곡선이 있는데, 올라오는 시점과 모양이 FAM과 똑같고 높이만 10분의 1이에요. 이 HEX 신호는?',
    plot:()=>P.amp({title:'한 웰의 두 채널',series:[{ct:15,mid:GM,pl:1,color:C.FAM},{ct:15,mid:GM,pl:0.1,color:C.HEX}],thr:0.04,legend:[{label:'FAM 채널',color:C.FAM},{label:'HEX 채널',color:C.HEX}]}),
    opts:[{l:'FAM 형광이 HEX 채널로 넘어간 것',ok:true},{l:'HEX 타깃의 저농도 양성'},{l:'HEX 프로브가 분해된 것'}],why:'진짜 저농도 양성은 강한 타깃과 무관하게 훨씬 늦은 사이클에서 제 모양으로 올라와요. 강한 채널과 같은 시점에 같은 모양으로 올라오는 낮은 곡선은 그 채널의 그림자예요. 타깃 하나만 든 대조로 확인해요.'},
  {t:'draw',tag:'2-5',n:[1,2,2]}
]});

/* ── 2-6 경쟁. 녹시박터 프라이머를 어디까지 줄여야 하는지는 시나리오가 정한다 ── */
add({id:'2-6',ch:2,track:'mol',title:'타깃 간 경쟁',sub:'강한 놈이 다 먹어요',days:1,goal:'동시감염 검체에서 저농도 타깃이 살아남게 해요.',steps:S=>{
  const pc=S.sc.pl,rel=v=>pc.o.indexOf(v)-pc.o.indexOf(pc.opt);   // 음수면 알맞은 농도보다 진하다
  return [
    say('seo','환자가 두 가지에 같이 걸려 올 때가 있어. 한쪽은 균이 넘치고 한쪽은 겨우 있는 경우.','넘치는 쪽이 먼저 증폭되면서 효소와 dNTP를 다 써 버려. 뒤늦게 올라오려던 쪽은 먹을 게 없지.'),
    {t:'exp',key:'cmp',title:'동시감염 시험',desc:'한 검체에 녹시박터 10⁷ 카피와 루덴스 A 10² 카피가 함께 있어요. 회색 점선은 루덴스 A만 있을 때의 곡선이에요.',max:4,best:{pl:pc.opt,enz:'1'},worst:{pl:400,enz:'1'},
      ctl:[{id:'pl',l:'녹시박터 프라이머 농도',o:pc.o.map(v=>[v,v+' nM']),d:400},{id:'enz',l:'효소량',o:[['1','1×'],['1.5','1.5× (원가 상승)']],d:'1'}],cost:()=>[30,1],
      run:(p,S,L,G)=>{
        const m=S.multi,r=rel(p.pl);
        let dl=(r<=-2?3.5:r===-1?2.2:r===0?0.9:0.3)-(p.enz==='1.5'?0.8:0)-(m.mmix==='multi'?0.7:0);dl=Math.max(0.1,dl);
        const cA=col(S,'LVA'),cN=col(S,'NXB'),ser=[{ct:14.8+(r===0?0.1:r===1?0.9:r>=2?1.8:0),pl:r<=-2?1:r===-1?0.8:r===0?0.55:r===1?0.33:0.2,color:cN},{ct:30.6,pl:1,color:C.gray,dash:1,w:1.4}];
        let miss=0;for(let i=0;i<3;i++){if(dl>3&&i===2){ser.push({ct:null,color:cA});miss++;}else ser.push({ct:30.6+dl+R.n(0,0.2),pl:Math.max(0.18,1-dl*0.22),color:cA});}
        if(dl>=1.2)G.knowM('cmp');
        const self=r<=0?'3/3':r===1?'1/3':'0/3';
        return {html:P.amp({title:'동시감염 검체',series:ser,legend:[{label:'녹시박터 10⁷',color:cN},{label:'루덴스 A 10² (동시감염)',color:cA},{label:'루덴스 A 단독',color:C.gray,dash:1}]})+P.table({title:'같은 조건에서 본 것',head:['루덴스 A의 Ct 지연','루덴스 A 검출','녹시박터 10² 카피 단독 검출'],rows:[[{t:'+'+f1(dl),c:dl<1.2?'ok':dl<2?'mid':'bad'},{t:(3-miss)+'/3',c:miss?'bad':'ok'},{t:self,c:r>0?'bad':'ok'}]]}),data:{dl,r}};
      },
      done:(res,p,S)=>{
        const m=S.multi,dl=res.data.dl,r=res.data.r;m.plim=p.pl;m.enz=+p.enz;m.d.cmp=dl<1.2?0:dl<2?1:2;
        const g=r>0?1:dl<1.2?2:dl<2?1:0;S.facts.cmp={dl,pl:p.pl,g,low:r>0};
        return {g,out:r>0?'루덴스 A는 완전히 살아났어요. 그런데 녹시박터 프라이머를 너무 줄여서 녹시박터가 저농도일 때 스스로 못 떠요.':g===2?'녹시박터는 일찍 멈추고, 루덴스 A는 단독일 때와 거의 같은 자리에서 올라와요. 녹시박터의 Ct는 그대로예요.':g===1?'루덴스 A가 뜨기는 해요. 단독일 때보다 1 Ct 넘게 늦어요.':'루덴스 A가 크게 밀렸어요. 녹시박터에 묻혔어요.',why:'강한 타깃의 프라이머를 줄이면 그 타깃은 프라이머가 떨어져 일찍 멈춰요. Ct는 초반 사이클에서 정해지므로 거의 변하지 않고 플래토만 낮아져요. 남은 효소와 dNTP가 약한 타깃에게 돌아가요. 너무 줄이면 강한 타깃 자신의 저농도 감도가 무너져요. 알맞은 자리는 농도를 바꿔 가며 찾아요.'};
      },cx:['compete']},
    {t:'draw',tag:'2-6',n:[1,2,2]},
    {t:'draw',tag:'read2',n:1,p:[0.4,0.7,1]}
  ];
}});

/* ── 2-7 내부대조 ── */
add({id:'2-7',ch:2,track:'mol',title:'내부대조',sub:'음성을 믿게 해 주는 것',days:2,goal:'내부대조의 종류, 넣는 시점, 농도, 판정 기준을 정해요.',steps:[
  say('seo','1장 끝에서 숙제로 남긴 그거야. **내부대조.** 음성 결과가 진짜 음성인지 말해 주는 유일한 증거.'),
  {t:'choice',key:'icType',q:'내부대조를 무엇으로, 어디에 넣을까요?',hint:'이 패널의 주인공은 RNA 바이러스야. 추출도, 역전사도, 증폭도 다 지켜봐야 해.',opts:[
    {l:'외인성 RNA를 검체 라이시스 단계에 넣어요',d:'단백질 껍질로 싼 RNA나 in vitro 전사 RNA',v:'exo',g:2,out:'검체와 함께 추출되고, 함께 역전사되고, 함께 증폭돼요. 어느 단계가 실패해도 내부대조가 같이 실패해요.'},
    {l:'DNA 플라스미드를 PCR 반응액에 넣어요',v:'pcr',g:0,out:'증폭 단계의 저해는 잡아요. 추출에서 핵산을 잃었는지, 역전사가 죽었는지는 알려 주지 않아요. RNA 타깃 키트에서 가장 약한 두 고리가 감시 밖에 남아요.'},
    {l:'검체 속 사람 유전자를 내부대조로 써요',d:'내인성 대조',v:'endo',g:1,out:'검체가 제대로 채취됐는지까지 알려 줘요. 다만 검체마다 양이 달라 기준을 잡기 어렵고, 사람 세포가 없는 검체에는 쓸 수 없어요. DNA를 증폭하면 역전사는 감시하지 못해요.'}
  ],why:'내부대조는 감시하려는 과정을 표적과 함께 통과해야 해요. RNA 타깃이면 RNA 대조를 쓰고, 추출부터 보려면 추출 전에 넣어요.',cx:['ic']},
  {t:'choice',key:'icLv',fixed:true,q:'내부대조의 양은 어느 정도로 맞출까요?',opts:[
    {l:'Ct 20 부근으로 넉넉하게',v:'high',g:0,out:'늘 강하게 떠요. 그래서 가벼운 저해에는 꿈쩍하지 않고, 저농도 표적과 시약을 다투기까지 해요.'},
    {l:'Ct 30 부근으로 낮게',v:'low',g:2,out:'표적과 다투지 않을 만큼 적고, 반응이 조금만 눌려도 Ct가 밀리거나 사라질 만큼 민감해요.'}
  ],why:'내부대조는 약하게 넣어야 반응이 나빠졌을 때 먼저 쓰러져요. 강한 내부대조는 저농도 표적이 죽어 가는 동안에도 혼자 멀쩡해요.'},
  {t:'assign',key:'icRead',q:'판정표를 완성해요. 각 경우를 어떻게 보고할까요?',rows:[{id:'pp',l:'표적 양성 · 내부대조 양성'},{id:'pn',l:'표적 양성 · 내부대조 음성'},{id:'np',l:'표적 음성 · 내부대조 양성'},{id:'nn',l:'표적 음성 · 내부대조 음성'}],opts:[['pos','양성'],['neg','음성'],['inv','무효·재검']],best:{pp:'pos',pn:'pos',np:'neg',nn:'inv'},worst:{pp:'pos',pn:'inv',np:'neg',nn:'neg'},
    done:(m,S)=>{
      const ans={pp:'pos',pn:'pos',np:'neg',nn:'inv'},n=Object.keys(ans).filter(k=>m[k]===ans[k]).length,g=n===4?2:n===3?1:0,w=[];
      if(m.pn!=='pos')w.push('표적이 양성이면 내부대조가 안 떠도 양성이에요. 고농도 표적이 시약을 다 써서 내부대조가 못 올라온 거예요.');
      if(m.nn!=='inv')w.push('둘 다 음성이면 음성이 아니라 무효예요. 그 웰에서 증폭이 일어날 수 있었다는 증거가 없어요.');
      if(m.np!=='neg')w.push('표적 음성에 내부대조 양성이면 믿을 수 있는 음성이에요.');
      if(m.pp!=='pos')w.push('둘 다 양성이면 양성이에요.');
      S.facts.icRead=n;
      return {g,out:n===4?'네 칸 모두 맞아요.':w.join(' '),why:'내부대조는 음성 결과를 보증하려고 있어요. 표적이 뜬 웰은 이미 증폭이 일어났다는 증거가 있으니 내부대조를 보지 않아요. 표적이 안 뜬 웰만 내부대조로 갈라요.'};
    },cx:['icread']},
  {t:'fn',run:(S,L)=>{S.facts.ic={type:L.icType,lv:L.icLv};}},
  {t:'draw',tag:'2-7',n:[1,2,2]},
  {t:'draw',tag:'read2',n:1,p:[0.4,0.7,1]}
]});

/* ── 2-8 멀티플렉스 재검증 ── */
add({id:'2-8',ch:2,track:'mol',title:'멀티플렉스 재검증',sub:'최종 조성에서 다시 재요',days:2,goal:'최종 조성으로 타깃별 LoD와 특이도를 다시 확인해요.',steps:[
  say('seo','조성이 다 정해졌어. 이제 1장에서 한 검증을 **이 조성으로 다시** 해.','귀찮아도 방법이 없어. 섞으면 달라지니까 멀티플렉스고, 달라진 값이 이 키트의 성능이야.'),
  {t:'exp',key:'mlod',title:'멀티플렉스 성능 재검증',desc:'타깃마다 20 · 10 · 5 카피를 반복해요. 무엇까지 다시 할지 정해요.',max:2,best:{rep:24,co:'y',pn:'y'},worst:{rep:8,co:'n',pn:'n'},
    ctl:[{id:'rep',l:'수준당 반복',o:[[8,'8'],[20,'20'],[24,'24']]},{id:'co',l:'동시감염 조건',o:[['n','단독 감염만'],['y','동시감염 포함 (+40만원)']],col:1},{id:'pn',l:'교차반응과 위양성',o:[['n','싱글플렉스 결과를 인용'],['y','멀티플렉스 조성으로 다시 (+60만원, 2일)']],col:1}],
    cost:p=>[Math.round(40+p.rep*7.2+(p.co==='y'?40:0)+(p.pn==='y'?60:0)),2+(p.pn==='y'?2:0)],
    run:(p,S,L,G)=>{
      const m=S.multi,a=M.assay(S.assay),hot=matrix(S,m.sets).hot,sv=S.facts.svm||{g:2};
      const kOf=t=>{let k={LVA:0.9,LVB:0.85,NXB:a.k*((S.facts.cmp||{}).low?0.3:1)}[t];if(hot.some(h=>h.t.indexOf(t)>=0))k*=0.6;if(m.mmix==='std')k*=0.85;if(sv.g===0)k*=0.75;return k;};
      const rows=[],lod={};
      ['LVA','LVB','NXB'].forEach(t=>{let ok=true;[20,10,5].forEach(c=>{const pos=R.binom(p.rep,1-Math.exp(-c*kOf(t)));rows.push({label:tn(t).s+' · '+c,pos,n:p.rep});if(ok&&pos/p.rep>=0.95)lod[t]=c;else ok=false;});if(!lod[t])lod[t]='20 초과';});
      let html=P.hits({title:'타깃별 양성률 · 수준당 '+p.rep+'반복',rows,unit:'타깃 · 카피'}),co=null,fp=null;
      if(p.co==='y'){co=R.binom(p.rep,1-Math.exp(-10*kOf('LVA')*{0:1,1:0.5,2:0.15}[m.d.cmp]));html+=P.hits({title:'동시감염: 루덴스 A 10카피 + 녹시박터 10⁷카피',rows:[{label:'루덴스 A 검출',pos:co,n:p.rep}],unit:'조건'});if(co/p.rep<0.9)G.knowM('cmp');}
      if(p.pn==='y'){
        fp=m.comp?0:R.binom(20,0.16);const xr=S.assay.d.xr>0;
        html+=P.table({title:'멀티플렉스 조성에서의 교차반응과 위양성',head:['시험','결과'],rows:[['근연종·감별 병원체 8종 (10⁶ 카피)',xr?{t:S.sc.nb[0]+'가 녹시박터 채널에서 양성',c:'bad'}:{t:'전부 미검출',c:'ok'}],['루덴스 A 고농도 단독 검체 20개',fp?{t:fp+'개에서 옆 채널 양성',c:'bad'}:{t:'다른 채널 전부 음성',c:'ok'}]],rh:true});
        if(fp)G.knowM('xt');if(xr)G.know('xr');
      }
      return {html,data:{lod,co,fp}};
    },
    done:(res,p,S)=>{
      const g=p.rep>=20&&p.co==='y'&&p.pn==='y'?2:p.rep>=20?1:0;S.facts.mlod={n:p.rep,co:p.co==='y',pn:p.pn==='y',lod:res.data.lod,fp:res.data.fp,g};
      return {g,out:g===2?'타깃별 LoD, 동시감염, 교차반응을 모두 최종 조성에서 다시 쟀어요.':g===1?'타깃별 LoD는 충분히 반복했어요. 동시감염이나 교차반응 가운데 최종 조성으로 확인하지 않은 것이 남았어요.':'반복수가 적어요. 이 양성률로는 95%를 말할 수 없어요.',why:'싱글플렉스에서 얻은 값은 싱글플렉스의 값이에요. 올리고가 늘고 조성이 바뀌면 감도도, 교차반응도, 위양성도 달라질 수 있어요. 사용설명서에 적을 숫자는 최종 조성에서 나와야 해요.'};
    },cx:['claim']},
  {t:'choice',key:'claim',q:'사용설명서의 성능 칸에 LoD를 어떻게 적을까요?',opts:[
    {l:'타깃마다 멀티플렉스 조성에서 얻은 값을 적고, 시험 조건을 함께 적어요',v:'own',g:2,out:S=>{const l=S.facts.mlod.lod;return '루덴스 A '+l.LVA+', 루덴스 B '+l.LVB+', 녹시박터 '+l.NXB+' 카피/반응. 타깃마다 값이 다르고, 그 값을 얻은 조건이 적혀 있어요.';}},
    {l:'1장에서 구한 싱글플렉스 LoD를 그대로 옮겨 적어요',v:'single',g:0,out:'그 숫자는 다른 조성, 다른 조건의 숫자예요. 이 키트에서 재현되지 않으면 허위 기재가 돼요.'},
    {l:'세 타깃 중 가장 좋은 값 하나로 통일해 적어요',v:'best',g:0,out:'가장 약한 타깃을 검사하는 사람은 설명서에 적힌 감도를 얻지 못해요.'}
  ],why:'성능은 최종 조성, 최종 조건에서 타깃별로 재요. 그 값과 그 값을 얻은 방법을 함께 적는 것이 사용설명서예요.'},
  {t:'fn',run:(S,L)=>{S.facts.mlod.claim=L.claim;}},
  {t:'draw',tag:'2-8',n:[1,2,2]}
]});

/* ── 2-9 결재: 인허가 심사 ── */
add({id:'2-9',ch:2,track:'mol',boss:'sim',title:'인허가 심사',sub:'심사관',goal:'멀티플렉스 키트의 성능 자료를 심사관 앞에서 방어해요.',steps:S=>{
  const over=S.day-S.deadline;
  const st=[
    say('sim','심사를 시작하겠습니다. 저는 제출 자료에 적힌 문장마다 그 근거가 되는 시험을 찾습니다.','근거가 있는 문장은 남고, 없는 문장은 지워집니다.',over>0?'제출이 예정보다 '+over+'일 늦었습니다. 기록해 두겠습니다.':null),
    {t:'fn',run:(S,L)=>{if(over>0)L.sus=Math.min(120,L.sus+Math.min(15,over));}},
    obj({name:'형광 채널 설계',q:'네 타깃의 형광 채널을 이렇게 배정한 이유와, 장비의 패시브 레퍼런스 설정을 설명해 주십시오.',ord:[0,1,2],
      ev:S=>{const m=S.multi,g=(S.facts.dye||{g:0}).g,rox=m.known.rox;return {lvl:rox?Math.min(g,1):g,text:T.map(t=>t.s+' '+DN[dye(S,t.id)]).join(', ')+'. 패시브 레퍼런스: 사용 안 함'+(rox?' (처음에는 ROX로 두었다가 수정).':'.')};},
      cite:'배정 근거와 장비 설정 기록을 내요.',admit:'배정에 약점이 있어요. 크로스토크 영향 평가를 추가로 내요.',bluff:'장비 제조사의 기본값을 따랐다고 답해요.',
      win:'"가장 약한 타깃에 가장 밝은 형광. 패시브 레퍼런스는 껐군요. 설명이 됩니다."',part:'"배정 이유가 일부만 설명됩니다. 설정을 바꾼 경위도 기록에 있어야 합니다."',lose:'"이 배정이면 강한 타깃의 빛이 약한 타깃 채널에 걸립니다. 그 평가 자료가 보이지 않습니다."',
      lesson:'채널 배정은 타깃의 예상 농도와 형광단의 밝기, 크로스토크 방향을 근거로 해요. 장비 설정은 그 배정과 맞아야 해요.'}),
    obj({name:'올리고 간 상호작용',q:'프라이머 8개와 프로브 4개가 한 튜브에 있습니다. 서로 간섭하지 않는다는 근거는 무엇입니까.',ord:[1,0,2],
      ev:S=>{const x=S.multi.d.xd,w=(S.facts.sets||{worst:0}).worst;return {lvl:x===0?2:x===1?1:0,text:'전체 조합의 3′ 상호작용 계산. 가장 강한 결합 '+matrix(S,S.multi.sets).worst.toFixed(1)+' kcal/mol (기준 −7).'};},
      cite:'전체 조합 계산표를 내요.',admit:'기준을 넘는 쌍이 남아 있어요. 세트 교체 계획을 내요.',bluff:'각 프라이머는 단독으로 검증됐다고 답해요.',
      win:'"전 조합을 계산했고 기준 안이군요."',part:'"기준을 조금 넘는 쌍이 있습니다. 그 쌍이 감도에 준 영향은 어디에 있습니까."',lose:'"기준을 크게 넘는 쌍을 그대로 두셨습니다. 단독 검증은 이 질문의 답이 아닙니다."',
      lesson:'멀티플렉스의 올리고는 조합 전체를 계산으로 훑고, 기준을 넘는 쌍은 서열을 바꿔 없애요.'}),
    obj({name:'싱글 대 멀티 동등성',q:'멀티플렉스로 묶으면서 각 타깃의 성능이 단독 반응보다 떨어지지 않았습니까.',ord:[0,2,1],
      ev:S=>{const s=S.facts.svm||{mx:9,g:0};return {lvl:s.g,text:'단독 대 4-플렉스 비교. ΔCt 최대 +'+f1(s.mx)+' (기준 1.0).'};},
      cite:'타깃별 ΔCt 비교표를 내요.',admit:'기준을 넘는 타깃이 있어요. 조성 개선 계획을 내요.',bluff:'멀티플렉스는 원래 조금 손해를 본다고 답해요.',
      win:'"네 타깃 모두 1 Ct 안. 동등하다고 보겠습니다."',part:'"기준을 넘는 타깃이 있군요. 그 타깃의 LoD가 그만큼 나빠졌을 겁니다."',lose:'"이 차이는 감도 몇 배의 손실입니다. 원래 그렇다는 말은 근거가 아닙니다."',
      lesson:'멀티플렉스의 타깃마다 단독 반응과의 Ct 차이를 보이고, 기준(보통 1 Ct) 안에 든다는 것을 자료로 내요.'}),
    {t:'draw',tag:'boss2',n:[0,1,2],bq:1},
    obj({name:'채널 간 크로스토크',q:'한 채널의 강한 신호가 옆 채널에서 양성으로 읽히지 않는다는 근거는 무엇입니까.',ord:[2,0,1],
      ev:S=>{const m=S.multi,fp=(S.facts.mlod||{}).fp;if(m.comp)return {lvl:2,text:'단일 형광 표준으로 색 보정. 보정 뒤 크로스토크 0.5% 미만.'};return {lvl:0,text:'색 보정은 하지 않았어요. FAM의 '+S.sc.xt[0][1]+'%가 HEX에서 읽혀요.',reveal:fp?'"제출하신 원자료에, 루덴스 A 고농도 검체 가운데 옆 채널이 threshold를 넘은 웰이 **'+fp+'개** 있습니다."':null};},
      cite:'크로스토크 측정표와 보정 기록을 내요.',admit:'색 보정을 하지 않았어요. 보정 후 재시험을 약속해요.',bluff:'threshold를 넉넉히 잡으면 문제없다고 답해요.',
      win:'"보정 전후 값이 다 있군요. 됐습니다."',part:'"자료가 부족합니다."',lose:'"보정하지 않은 장비에서 얻은 음성 결과를 어떻게 믿으라는 겁니까."',
      lesson:'크로스토크는 단일 형광 표준으로 재고 색 보정으로 빼요. 보정 전후의 수치를 자료로 남겨요.',cx:['xtalk']}),
    obj({name:'동시감염과 경쟁',q:'두 병원체에 함께 감염된 검체에서 농도가 낮은 쪽을 놓치지 않습니까.',ord:[1,2,0],
      ev:S=>{const c=S.multi.d.cmp,ml=S.facts.mlod||{};return {lvl:c===0&&ml.co?2:c===2?0:1,text:'녹시박터 프라이머 '+S.multi.plim+' nM. 동시감염에서 루덴스 A의 Ct 지연 +'+f1((S.facts.cmp||{dl:9}).dl)+'. 최종 조성의 동시감염 반복 시험: '+(ml.co?'실시.':'없음.')};},
      cite:'동시감염 시험 자료를 내요.',admit:'동시감염 자료가 부족해요. 반복 시험을 추가하고 한계를 설명서에 적겠다고 해요.',bluff:'동시감염은 드물어서 시험하지 않았다고 답해요.',
      win:'"강한 타깃의 프라이머를 제한했고, 최종 조성으로 반복 시험까지 했군요."',part:'"조건은 잡으셨는데 그 조건이 통한다는 반복 자료가 얇습니다."',lose:'"저농도 타깃이 3 Ct 넘게 밀립니다. 그 환자는 음성 통보를 받습니다."',
      lesson:'멀티플렉스는 농도가 크게 다른 동시감염 조건을 반드시 시험해요. 강한 타깃은 프라이머를 제한해 약한 타깃에 시약을 남겨요.'}),
    obj({name:'내부대조 설계',q:'내부대조는 검사의 어느 단계부터 감시합니까. 양은 어떻게 정했습니까.',ord:[0,1,2],
      ev:S=>{const i=S.facts.ic||{type:'pcr',lv:'high'},nm={exo:'외인성 RNA, 라이시스 단계 투입',pcr:'DNA 플라스미드, PCR 반응액 투입',endo:'내인성 사람 유전자'}[i.type],l=i.type==='exo'&&i.lv==='low'?2:i.type==='pcr'||(i.type==='endo'&&i.lv==='high')?0:1;return {lvl:l,text:nm+'. 양: '+(i.lv==='low'?'Ct 30 부근.':'Ct 20 부근.')};},
      cite:'내부대조 설계 근거를 내요.',admit:'감시하지 못하는 단계가 있어요. 설계를 고치겠다고 해요.',bluff:'내부대조는 뜨기만 하면 된다고 답해요.',
      win:'"추출부터 역전사, 증폭까지 함께 통과하고, 약하게 넣었군요. 좋습니다."',part:'"감시가 닿지 않는 단계가 있거나 양이 과합니다."',lose:'"이 내부대조는 추출과 역전사가 실패해도 양성으로 나옵니다. 무엇을 보증합니까."',
      lesson:'내부대조는 표적과 같은 종류의 핵산으로, 감시하려는 첫 단계 앞에, 약하게 넣어요.'}),
    {t:'draw',tag:'boss2',n:[0,1,2],bq:1},
    obj({name:'판정 기준',q:'표적은 양성인데 내부대조가 뜨지 않은 검체는 어떻게 판정합니까.',ord:[2,1,0],
      ev:S=>{const n=S.facts.icRead||0;return {lvl:n===4?2:n===3?1:0,text:'판정표 네 칸 가운데 '+n+'칸이 옳게 작성됨.'};},
      cite:'판정표를 내요. 표적이 양성이면 내부대조와 무관하게 양성.',admit:'판정표에 틀린 칸이 있었어요. 고쳐서 다시 내요.',bluff:'내부대조가 안 떴으니 전부 무효로 본다고 답해요.',
      win:'"표적 양성은 양성, 둘 다 음성은 무효. 맞습니다."',part:'"판정표에 틀린 칸이 있습니다."',lose:'"이 판정표대로면 고농도 양성 환자가 무효 처리되거나, 실패한 반응이 음성으로 나갑니다."',
      lesson:'표적 양성이면 내부대조를 보지 않아요. 표적 음성일 때만 내부대조로 음성과 무효를 갈라요.',cx:['icread']}),
    obj({name:'역전사 단계의 관리',q:'RNA 타깃의 신호가 정말 RNA에서 온 것인지, 역전사가 제대로 돌았는지는 어떻게 확인합니까.',ord:[0,2,1],
      ev:S=>{const a=!!S.facts.nort,b=(S.facts.ic||{}).type==='exo';return {lvl:a&&b?2:a||b?1:0,text:'no-RT 대조: '+(a?'개발 단계에서 운용.':'운용 근거 미흡.')+' 역전사 감시: '+(b?'RNA 내부대조가 매 반응에서 함께 역전사됨.':'RNA 대조 없음.')};},
      cite:'no-RT 대조 자료와 RNA 내부대조 설계를 내요.',admit:'역전사 관리가 한쪽만 돼 있어요. 보완 계획을 내요.',bluff:'양성대조가 뜨면 역전사도 된 것이라고 답해요.',
      win:'"DNA 오염은 no-RT로, 역전사 실패는 RNA 내부대조로 잡는군요."',part:'"둘 중 하나만 갖췄습니다."',lose:'"양성대조 웰의 역전사가 됐다고 환자 웰의 역전사가 된 것은 아닙니다."',
      lesson:'RNA 타깃은 두 가지를 봐요. 신호가 DNA 오염이 아닌지(no-RT 대조), 매 반응에서 역전사가 돌았는지(RNA 내부대조).',cx:['nort']}),
    obj({name:'타깃별 LoD',q:'타깃별 LoD와, 그 값을 얻은 조성을 말씀해 주십시오.',ord:[1,0,2],
      ev:S=>{const ml=S.facts.mlod||{n:0,g:0,claim:'single',lod:{}};return {lvl:ml.claim==='own'?ml.g:0,text:'수준당 '+ml.n+'반복. 기재 방식: '+({own:'타깃별 멀티플렉스 값',single:'싱글플렉스 값 인용',best:'가장 좋은 값으로 통일'}[ml.claim])+'.'};},
      cite:'멀티플렉스 조성의 타깃별 양성률 표를 내요.',admit:'반복이나 조건이 부족했어요. 최종 조성으로 다시 시험하겠다고 해요.',bluff:'싱글플렉스에서 검증한 값이니 같을 것이라고 답해요.',
      win:'"최종 조성, 타깃별, 20반복 이상, 동시감염과 교차반응까지. 기재한 값과 근거가 맞습니다."',part:'"값은 받겠습니다. 다만 최종 조성으로 확인하지 않은 항목이 있습니다."',lose:'"설명서의 숫자가 이 키트의 숫자가 아닙니다. 이 문장은 지워야 합니다."',
      lesson:'사용설명서의 성능 값은 최종 조성에서 타깃별로, 충분한 반복으로 얻어요.',cx:['claim']}),
    obj({name:'증폭 산물 오염 방지',q:'이 키트를 쓰는 검사실에서 증폭 산물이 다음 검사를 오염시키는 일은 어떻게 막습니까.',ord:[2,0,1],
      ev:S=>{const one=(S.facts.rt||{}).mode==='one',u=!!S.perks.ung;return {lvl:u&&one?2:u||one?1:0,text:(one?'원스텝, 닫힌 튜브.':'투스텝, 중간에 튜브를 열어요.')+' dUTP·UNG: '+(u?'조성에 포함.':'없음.')};},
      cite:'닫힌 튜브 방식과 dUTP·UNG 조성을 설명해요.',admit:'오염 방지 장치가 부족해요. dUTP·UNG 도입을 검토하겠다고 해요.',bluff:'검사실이 알아서 관리할 일이라고 답해요.',
      win:'"튜브를 열지 않고, 넘어온 산물은 반응 전에 분해된다. 두 겹이군요."',part:'"한 겹뿐입니다. 사용자가 실수하면 막아 줄 것이 없습니다."',lose:'"키트가 막을 수 있는 것을 사용자에게 넘기셨습니다."',
      lesson:'캐리오버는 키트 설계로도 막아요. 닫힌 튜브 방식, 그리고 이전 산물을 분해하는 dUTP·UNG.',cx:['carry']})
  ];
  if(S.flags.legacy)st.push(obj({name:'녹시박터 어세이의 묵은 약점',q:'녹시박터 어세이는 앞선 설계 검증 때 약점이 있었던 것으로 압니다. 해소됐습니까.',ord:[0,1,2],
    ev:S=>{const d=S.assay.d,left=Object.keys(d).filter(k=>d[k]).map(k=>AQ.debuffs[k].n);return {lvl:S.flags.nxbNew||!left.length?2:Object.keys(S.assay.doc).length?1:0,text:S.flags.nxbNew?'새 프라이머 세트로 교체하고 다시 검증함.':left.length?'남은 약점: '+left.join(', ')+'.':'남은 약점 없음.'};},
    cite:'교체와 재검증 기록을 내요.',admit:'약점이 남아 있어요. 설명서에 한계로 적고 개선 일정을 내요.',bluff:'싱글플렉스 때 이미 통과한 어세이라고 답해요.',
    win:'"약점을 알고, 고치고, 다시 확인했군요."',part:'"남아 있다는 것을 알고는 계시군요."',lose:'"그때의 약점이 패널 안에 그대로 들어와 있습니다."',
    lesson:'한 어세이의 약점은 그 어세이를 넣은 모든 패널로 따라가요.'}));
  st.push({t:'verdict',text:{'승인':'"제출 자료의 문장마다 근거가 있습니다. 허가합니다." 심사관이 결재란에 도장을 찍어요.','조건부 승인':'"보완 자료를 제출하면 허가하겠습니다." 보완 요구서가 나왔어요.','반려':'"근거 없는 문장이 너무 많습니다. 자료를 갖춰 다시 신청하십시오." 서류가 돌아왔어요.',ko:'답이 막힌 자리마다 심사관이 줄을 그었어요. "오늘은 더 진행하기 어렵겠습니다."'}});
  return st;
}});
})();
