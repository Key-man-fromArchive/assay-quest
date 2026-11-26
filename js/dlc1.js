/* 어세이 퀘스트 · DLC 1 「출시 이후」. 아직 뼈대다.
   자리, 계기, 분기, 저장, 그리고 단계의 이름과 순서만 있다. 단계의 내용, 재고·수요·가격 모델, 문제, 돌발 사건은 아직 없다.
   주소 끝에 ?dev=dlc1 을 붙여야 타이틀에 나온다. 기획은 docs/planning/dlc1-after-launch.md.
   회사, 병원, 대리점, 수치는 모두 가상이다. */
(function(){
'use strict';
const AQ=window.AQ,CAMP='dlc1';
AQ.camps=AQ.camps||{};

/* 자리. 본편의 출신에 해당한다 */
const classes={
  ra:{name:'인허가·품질',tag:'인허가',desc:'허가증과 기록을 맡아요. 무엇을 말해도 되는지, 무엇을 남겨야 하는지를 봐요.',stat:'doc'},
  prod:{name:'생산',tag:'생산',desc:'배치와 재고를 맡아요. 얼마나, 언제 만들지를 정해요.',stat:'plan'},
  sales:{name:'영업',tag:'영업',desc:'병원과 검사실을 맡아요. 무엇을 약속할지를 정해요.',stat:'field'},
  chan:{name:'대리점 관리',tag:'대리점',desc:'대리점을 맡아요. 계약의 조건과 채널의 재고를 봐요.',stat:'deal'}
};
/* 강점(가제). 지금 엔진이 아는 것은 문서의 경고뿐이고, 나머지 효과는 모델과 내용이 들어올 때 붙인다 */
const statInfo={
  doc:['문서','규정에 걸리는 선택지에 경고가 보여요.'],
  plan:['계획','수요 예측의 폭이 좁게 보여요.'],
  field:['현장','고객이 진짜 걱정하는 것이 보여요.'],
  deal:['협상','같은 조건에서 신뢰를 덜 잃어요.']
};
/* 난이도. 힌트와 결재의 값은 본편 것을 물려 쓰고, 시작 현금과 분기마다 나오는 돌발 사건 수만 따로 둔다. 숫자는 모델을 만들 때 다시 잡는다 */
const diff={};
[['easy',{d:'현금이 넉넉해요. 힌트가 무료예요.',cash:3000,events:1}],
 ['mid',{d:'기본 난이도. 힌트를 쓰면 그 문제의 경험치가 절반이 돼요.',cash:2400,events:2}],
 ['hard',{d:'현금이 빠듯해요. 힌트가 없어요.',cash:2000,events:2}]
].forEach(x=>{diff[x[0]]=Object.assign({},AQ.diff[x[0]],x[1]);});
const CH={1:{name:'1분기',sub:'첫 양산'},2:{name:'2분기',sub:'채널과 고객'},3:{name:'3분기',sub:'재고와 민원'},4:{name:'4분기',sub:'변경과 결산'}};

/* 단계의 뼈대. [id, 분기, 순서, 제목, 배우는 것, 하는 일, 자리]
   자리가 적힌 것은 그 자리에게만 나오는 직무 단계다. 연말 결산은 내용이 들어올 때 결재(boss) 단계로 바꾼다 */
const PLAN=[
  ['d1-1',1,1,'허가증의 범위','허가 범위, 표시와 광고','허가받은 사용 목적, 검체, 장비를 읽고 영업 자료의 문구를 갈라요.'],
  ['d1-2',1,2,'첫 양산 계획','수요의 불확실성, 리드타임','폭이 있는 수요 예측과 원료가 들어오는 기간, 유효기간을 보고 배치의 크기와 시점을 정해요.'],
  ['d1-3',1,3,'로트 출하','출하 기준, 일탈, 추적성','출하 검사를 설계하고, 기준을 벗어난 로트를 처리해요.'],
  ['d1-j-chan',2,0.5,'신규 대리점 실사','내용 미정','','chan'],
  ['d1-4',2,1,'대리점 계약','채널 구조, 책임의 경계','지역 권한, 가격 구조, 최소 주문, 교육과 기술 지원의 책임, 불만을 전달할 의무를 조합해요.'],
  ['d1-5',2,2,'병원 평가','도입 평가, 약속의 범위','검사실의 도입 평가를 지원해요. 무엇을 약속하고 무엇을 약속하지 않을지 정해요.'],
  ['d1-j-sales',2,2.5,'기술 문의 응대','내용 미정','','sales'],
  ['d1-6',2,3,'견적과 입찰','마진 구조, 가격 보호','경쟁사가 가격을 내렸어요. 가격으로 답할지 총비용으로 답할지 정해요.'],
  ['d1-j-prod',3,0.5,'원가와 수율','내용 미정','','prod'],
  ['d1-7',3,1,'채널 재고','들여보낸 양과 팔린 양','대리점이 분기 말에 대량 주문을 넣고 석 달 뒤 반품을 요구해요.'],
  ['d1-8',3,2,'위양성 민원','불만 처리, 추적성, 시정·예방 조치','병원에서 불만이 들어와요. 접수, 조사, 원인, 조치, 보고 판단까지 가요.'],
  ['d1-9',4,1,'변경 관리','변경의 등급, 영향 평가','원료 공급사 변경, 반응 부피 변경, 검체 종류 추가. 셋의 무게를 가르고 무엇을 다시 검증할지 정해요.'],
  ['d1-j-ra',4,1.5,'내부 심사 준비','내용 미정','','ra'],
  ['d1-10',4,2,'연말 결산','기록이 곧 방어예요','사후 심사와 경영 검토. 한 해의 기록으로 방어해요.']
];
AQ.stages=AQ.stages||[];
PLAN.forEach(p=>AQ.stages.push({id:p[0],camp:CAMP,ch:p[1],o:p[2],cls:p[6],title:p[3],sub:p[4],
  steps:[{t:'say',lines:['*이 단계는 아직 뼈대예요.*'+(p[5]?' 다루려는 일: '+p[5]:'')]}]}));

/* 본편을 끝낸 기록이 있으면 그 키트에 끝까지 남은 약점을 물려받는다 */
function readMain(){const r=AQ.E.record('main');return r?{src:'main',deb:r.deb||[],v:r.v}:{src:null,deb:[]};}
function carryLine(c,start){
  if(!c.src)return '본편을 끝낸 기록이 없어요.'+(start?' 본편 없이도 시작할 수 있어요.':'');
  return '본편에서 끝낸 키트를 '+(start?'물려받아요.':'물려받았어요.')+(c.deb.length?' 남은 약점 '+c.deb.length+'개: '+c.deb.map(k=>AQ.debuffs[k]?AQ.debuffs[k].n:k).join(', ')+'.':' 남은 약점이 없어요.');
}

function newState(b){const d=diff[b.diff];return Object.assign(b,{budget:d.cash,trust:d.trust,carry:readMain()});}
function sheet(S){
  return `<p class="eyebrow">재고 시트</p><h2>물려받은 키트</h2><p>${carryLine(S.carry)}</p><h3>로트</h3><p class="mute">아직 만든 로트가 없어요. 재고 모델이 들어오면 로트의 수량, 유효기간, 위치가 여기에 나와요.</p>`;
}
function chapterEnd(S,ch,avg){
  return {html:`<p class="eyebrow">${ch}분기 마감</p><h2>${CH[ch].sub}</h2><table class="spec wide"><tr><th>평균 판단 점수</th><td>${avg}점</td></tr><tr><th>현금</th><td>${AQ.E.fmt(S.budget)}만원</td></tr><tr><th>신뢰</th><td>${S.trust}</td></tr></table>`,close:(ch+1)+'분기로'};
}
function end(S){
  const E=AQ.E,f=S.flags;
  return `<p class="eyebrow">한 해 결산</p><h1 class="end-h">${E.esc(S.name)}</h1><p class="mute">${classes[S.cls].name} · ${AQ.D(S).n} · Lv.${S.lvl}</p>
  <table class="spec wide">${[1,2,3,4].map(q=>`<tr><th>${q}분기</th><td>평균 ${f['avg'+q]}점</td></tr>`).join('')}<tr><th>현금</th><td>${E.fmt(S.budget)}만원</td></tr><tr><th>신뢰</th><td>${S.trust}</td></tr></table>
  <h3>물려받은 키트</h3><p>${carryLine(S.carry)}</p>
  <p class="mute">DLC 1은 뼈대만 있어요. 한 해의 평가는 내용이 들어온 뒤에 붙어요.</p>`;
}

AQ.camps[CAMP]={
  id:CAMP,name:'DLC 1 · 출시 이후',ready:/[?&]dev=dlc1(&|$)/.test(location.search),save:'assay-quest-dlc1-v1',sv:1,
  ch:CH,lastCh:4,autoEnd:true,
  classes,statInfo,stats:{doc:1,plan:1,field:1,deal:1},diff,mentor:'seo',
  clsQuiz:'직무 문제',quizStat:null,warnStat:'doc',
  lab:{b:'현금',bu:'만원',d:'기간',du:'주',t:'신뢰'},
  hud:S=>[{l:'현금',v:AQ.E.fmt(S.budget),u:'만원'},{l:'분기',v:S.ch,u:'/ 4'},{l:'신뢰',v:S.trust}],
  sheetName:'재고 시트',sheet,noteName:'업무 노트',noteHint:'자리에 따라 열리는 항목이 달라요.',shopName:'설비와 계약',
  title:{
    eyebrow:'DLC 1 · 출시 이후',
    lede:'허가받은 키트를 한 해 동안 만들고, 팔고, 지켜요. 같은 제품을 인허가, 생산, 영업, 대리점의 네 자리에서 봐요.',
    rows:[1,2,3,4].map(q=>[q+'분기',PLAN.filter(p=>p[1]===q&&!p[6]).map(p=>p[3]).join(' · ')]).concat([['자리','넷. '+Object.keys(classes).map(k=>classes[k].name).join(', ')],['상태','뼈대. 단계의 이름과 순서만 있고 내용은 아직 없어요']]),
    note:'회사, 병원, 대리점, 가격은 모두 가상이에요.'
  },
  start:{eyebrow:'발령장',h:'어느 자리에 앉을까요?',cls:'자리',go:'출근하기',
    note:()=>'자리에 따라 능력치 하나가 1 높게 시작하고 직무 단계가 달라져요. 레벨이 오르면 능력치는 어느 것이든 올릴 수 있어요. '+carryLine(readMain(),true)},
  newState,chapterEnd,end
};
})();
