/* 어세이 퀘스트 · 과제(트랙). 본편은 출신마다 다른 과제를 맡는다.
   과제마다 1·2장의 단계, 막간, 엔딩이 다르고, 첫 런·조건·표준곡선·LoD·정밀도처럼 어느 키트나 거치는 단계는 같이 쓴다.
   단계·막간·돌발 사건·연구노트·문제에 track:'bio'처럼 과제를 적으면 그 과제에서만 나온다. 적지 않으면 모든 과제에 나온다.
   ready가 거짓이거나 init이 없는 과제를 맡을 출신은 분자생물 과제(mol)로 시작한다. 새 과제를 쓰는 동안에는 ready를 거짓으로 둔다.
   과제를 나누기 전에 시작한 저장에는 과제가 적혀 있지 않고, 그런 판은 분자생물 과제로 이어진다.
   병원체, 병원, 회사는 모두 가상이다. */
(function(){
'use strict';
const AQ=window.AQ;
AQ.tracks={
  mol:{ready:true,task:'녹시박터 검출 키트, 이어서 열성 질환 4-플렉스 패널',nuc:'DNA',kit1:'녹시박터 검출 키트',kitShort:'녹시박터 키트',sheet1:'녹시박터 싱글플렉스',
    ch:{1:{name:'1장 · 싱글플렉스',sub:'녹시박터 검출 키트'},2:{name:'2장 · 멀티플렉스',sub:'열성 질환 4-플렉스 패널'}}},
  bio:{ready:true,task:'바르나 바이러스 검출 키트, 이어서 유형 판별 패널. 유형이 넷이고 변이가 많은 RNA 바이러스',nuc:'RNA',kit1:'바르나 바이러스 검출 키트',kitShort:'바르나 바이러스 키트',sheet1:'바르나 바이러스 RT-qPCR',
    nb:['VLV-2','VLV-3'],mx:{blood:'비인두 도말',stool:'객담'},
    ch:{1:{name:'1장 · RNA 바이러스',sub:'바르나 바이러스 검출 키트'},2:{name:'2장 · 유형 판별',sub:'바르나 바이러스 유형 판별 패널'}}},
  cli:{ready:true,task:'혈액에서 크루오박터를 찾는 키트, 이어서 병원 세 곳의 임상 성능시험. 검체와 추출이 관건',nuc:'DNA',kit1:'크루오박터 혈액 검출 키트',kitShort:'크루오박터 키트',sheet1:'크루오박터 qPCR (전혈)',
    nb:['C. cutis','C. oralis'],
    stdLine:'설계팀이 잰 효율은 설계팀 장비에서 나온 값이야. 우리 장비, 우리 손으로 다시 잰다. 표준물질은 설계팀이 넘긴 플라스미드야. 먼저 원액이 µL당 몇 카피인지 계산해 봐.',
    ch:{1:{name:'1장 · 검체에서 결과까지',sub:'크루오박터 혈액 검출 키트'},2:{name:'2장 · 임상 성능시험',sub:'병원 세 곳의 검체'}}},
  eng:{ready:true,task:'만들다 멈춘 에스카박터 식중독균 키트의 인수, 이어서 양산 이관. 로트마다 값이 흔들리는 것이 관건',nuc:'DNA',kit1:'에스카박터 검출 키트',kitShort:'에스카박터 키트',sheet1:'에스카박터 싱글플렉스 (인수)',
    nb:['E. lactis','E. terrae'],mx:{blood:'구토물',stool:'분변'},
    run1:'전임자가 남긴 올리고야. 인수 자료에는 멜트 커브가 한 장도 없어.',
    ch:{1:{name:'1장 · 인수',sub:'멈춘 에스카박터 키트'},2:{name:'2장 · 양산 이관',sub:'세 로트를 똑같이'}}}
};
/* 이 판의 과제. 저장에 과제가 없으면(예전 저장) 분자생물 과제다 */
AQ.tk=S=>AQ.tracks[(S&&S.track)||'mol']||AQ.tracks.mol;
/* 출신에 맞는 과제. 아직 준비되지 않았으면 분자생물 과제 */
AQ.trackFor=cls=>AQ.tracks[cls]&&AQ.tracks[cls].ready&&AQ.tracks[cls].init?cls:'mol';

/* 올리고를 넘겨받은 채로 시작하는 과제용. 타깃과 구간은 시나리오의 좋은 후보로 두고, 올리고는 가장 좋은 후보를 쓴다.
   flaw에 {R:'dimer'}처럼 적으면 그 올리고만 그 결함을 가진 후보로 바꾼다(물려받은 약점). tuned면 조건까지 잡힌 상태로 둔다 */
AQ.presetAssay=(S,o)=>{
  const A=S.assay,sc=S.sc,gg=sc.genes.find(g=>g.kind==='good')||sc.genes[0],ww=sc.wins.find(w=>w.role==='good')||sc.wins[0];
  A.target=gg.id;A.tname=o.tname||gg.n;A.cpg=o.cpg||gg.cpg||1;A.region=ww.k;
  ['F','R','P'].forEach(k=>{
    const best=sc[k].find(x=>x.g===2)||sc[k][0],fl=o.flaw&&o.flaw[k],c=fl?(sc[k].find(x=>x.set&&x.set[fl])||best):best;
    A[k]=c.l;AQ.applySet(S,c.set);
    if(fl&&!(c.set&&c.set[fl]))AQ.applySet(S,{[fl]:1});   // 그 결함을 가진 후보가 이번 판에 없으면 결함만 얹는다
  });
  if(o.tuned){A.ta=AQ.M.assay(A).opt;A.cF=Math.max(A.cF,sc.need.F);A.cR=Math.max(A.cR,sc.need.R);A.under=0;A.over=0;A.mg=A.mgOpt;}
};

/* 과제의 엔딩 화면. o: {epi:[그 뒤의 이야기], check:[체크리스트], again:'C 등급의 한마디'} */
AQ.trackEnd=(S,o)=>{
  const E=AQ.E,f=S.flags,vs={'승인':6,'조건부 승인':-2,'반려':-14},late=(f.day1>f.dl1?3:0)+(f.day2>f.dl2?3:0),both=f.v1==='승인'&&f.v2==='승인';
  const total=(f.avg1+f.avg2)/2+((vs[f.v1]||0)+(vs[f.v2]||0))/2-S.loans*3-late;
  const rank=total>=90&&both?['S','수석 연구원감이에요.']:total>=76?['A','과제를 믿고 맡길 수 있어요.']:total>=60?['B','한 사이클 더 돌면 돼요.']:['C',o.again||'다시 처음부터 해 봐요.'];
  const cl=k=>f[k]==='승인'?'ok':f[k]==='반려'?'rej':'cond';
  const st=k=>`<span class="stamp sm ${cl(k)}">${f[k]}</span>`,stp=k=>`<span class="stamp sm ${cl(k)}" style="margin:0">${f[k]==='조건부 승인'?'조건부':f[k]}</span>`;
  const mine=s=>(s.camp||'main')==='main'&&S.done[s.id]&&(S.done[s.id].grade==='B'||S.done[s.id].grade==='C');
  const weak=AQ.stages.slice().sort((a,b)=>a.ch-b.ch||a.o-b.o).filter(mine).map(s=>`<li>${s.ch}장 · ${s.title} <i>${S.done[s.id].pct}점</i></li>`).join('');
  const ids=E.notes(),got=ids.filter(i=>S.codex[i]).length,epi=(o.epi||[]).filter(Boolean).map(t=>`<p>${t}</p>`).join('');
  return `<p class="eyebrow">개발 완료 보고서</p><h1 class="end-h">${E.esc(S.name)}</h1><p class="mute">${AQ.classes[S.cls].name} · ${AQ.D(S).n} · Lv.${S.lvl}</p>
  <div class="doc"><table class="appr" aria-label="결재란"><tr><th>담당</th><th>책임</th><th>QA</th><th>심사</th></tr><tr><td><span class="seal sm">${E.esc(S.name.slice(0,1))}</span></td><td><span class="seal sm">서</span></td><td>${stp('v1')}</td><td>${stp('v2')}</td></tr></table></div>
  <div class="seal big g${rank[0]}">${rank[0]}</div><p class="end-rank">${rank[1]}</p>
  <table class="spec wide"><tr><th>1장 결재</th><td>${st('v1')} 평균 ${f.avg1}점 · ${f.day1}일 / ${f.dl1}일</td></tr><tr><th>2장 결재</th><td>${st('v2')} 평균 ${f.avg2}점 · ${f.day2}일 / ${f.dl2}일</td></tr><tr><th>남은 예산</th><td>${E.fmt(S.budget)}만원${S.loans?' · 추가 품의 '+S.loans+'회':''}</td></tr><tr><th>신뢰</th><td>${S.trust}</td></tr><tr><th>연구노트</th><td>${got} / ${ids.length} 항목</td></tr></table>
  ${weak?`<h3>다시 보면 좋은 단계</h3><ul class="plain">${weak}</ul>`:''}
  ${epi?`<div class="epi"><h3>그 뒤</h3>${epi}</div>`:''}
  ${o.check?`<h3>실전 체크리스트</h3><ol class="check">${o.check.map(c=>`<li>${c}</li>`).join('')}</ol>`:''}
  <p class="mute">이 게임의 병원체, 서열, 수치는 가상이고 모델은 단순화한 거예요. 실제 개발에서는 해당 가이드라인과 사내 절차를 따라요.</p>`;
};
})();
