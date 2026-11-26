/* 어세이 퀘스트 · 난이도, 그리고 새로 시작할 때마다 다시 만드는 시나리오.
   후보 유전자, 정렬 구간, 올리고 후보, 최적 조건, 멀티플렉스 세트가 판마다 달라진다. 서열과 수치는 전부 가상이다. */
(function(){
'use strict';
const AQ=window.AQ,R=AQ.R;
const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),f1=x=>x.toFixed(1),pick=R.pick;

/* i 순번, hint 힌트 방식, noise 실험 편차 배율, contam 오염 배율, out 이상치 배율, warn 결함 경고가 보이는 설계 감각 문턱 가산,
   cand 올리고 후보 수, panel 특이도 패널 한도, cite·admit 결재에서 의심이 줄어드는 폭, appr·cond 승인·조건부 문턱, bq 결재 즉석 질문 수 */
AQ.diff={
  easy:{i:0,n:'초급',d:'예산과 기한이 넉넉해요. 힌트가 무료예요. 후보가 적고, 정렬 구간마다 설명이 붙어요.',budget:[1900,1900],deadline:[70,70],trust:55,hint:'free',events:4,noise:0.8,contam:0.6,out:0.6,warn:0,cand:3,panel:9,cite:1.25,admit:0.8,appr:20,cond:55,bq:0,desc:1,r2:0.98},
  mid:{i:1,n:'중급',d:'기본 난이도. 힌트를 쓰면 그 문제의 경험치가 절반이 돼요. 최적 온도와 농도가 판마다 달라요.',budget:[1400,1400],deadline:[60,60],trust:50,hint:'half',events:6,noise:1,contam:1,out:1,warn:0,cand:4,panel:8,cite:1.15,admit:0.75,appr:15,cond:50,bq:2,desc:0,r2:0.98},
  hard:{i:2,n:'고급',d:'예산과 기한이 빠듯해요. 힌트가 없어요. 후보가 늘고 결함 경고가 덜 보여요. 실험 편차와 오염이 크고, 결재에서 즉석 질문이 나와요.',budget:[1150,1200],deadline:[55,56],trust:45,hint:'none',events:8,noise:1.3,contam:1.6,out:1.5,warn:1,cand:5,panel:7,cite:1.05,admit:0.6,appr:10,cond:42,bq:4,desc:0,r2:0.99}
};
/* 지금 판의 난이도. 캠페인이 자기 난이도 표(diff)를 가지고 있으면 그것을 쓴다 */
AQ.D=S=>{const c=S&&AQ.camps&&AQ.camps[S.camp];return ((c&&c.diff)||AQ.diff)[(S&&S.diff)||'mid'];};

/* ── 서열 ── */
const B='ACGT';
function rseq(n){for(;;){let s='';for(let i=0;i<n;i++)s+=B[Math.floor(Math.random()*4)];const gc=s.replace(/[AT]/g,'').length/n;if(gc>=0.4&&gc<=0.6&&!/(.)\1\1\1/.test(s))return s;}}
function sub(s,pos){const a=s.split('');pos.forEach(p=>{let c;do{c=B[Math.floor(Math.random()*4)];}while(c===a[p]);a[p]=c;});return a.join('');}

/* ── 1-1 후보 유전자. kind: good 정답, rrna 16S, plasmid, hk 하우스키핑, homolog 근연종에 상동 유전자, island 병원성 섬 ── */
const VG={nlxA:'nlxA 독소 유전자',ludB:'ludB 용혈소 유전자',nxpC:'nxpC 외막 단백질 유전자'};
function mkGenes(D){
  const v=R.shuffle(Object.keys(VG)),hard=D.i===2,tot=pick([186,212,240]),all=hard?'공개 게놈 '+tot+'개 전부':'전부',g=[];
  g.push({id:v[0],kind:'good',n:VG[v[0]],cpg:1,g:2,rows:[['카피 수','게놈당 1개'],['표적 균주 보유',all],['근연종','없음 (가장 닮은 서열과 '+pick([79,81,82,84])+'%)']],out:'염색체에 한 벌. 병원성 균주는 모두 가지고 있고 근연종에는 없어요. 카피가 하나라 감도는 설계로 벌어야 해요.'});
  const c16=pick([6,7,8]),i16=pick(['98.8','99.1','99.4']);
  g.push({id:'16S',kind:'rrna',n:'16S rRNA 유전자',cpg:c16,g:0,xr:2,rows:[['카피 수','게놈당 '+c16+'개'],['표적 균주 보유',all],['근연종과 동일성',i16+'%',{w:'거의 같아요',lv:2}]],out:'카피 수가 많아 감도는 좋아요. 그런데 근연종과 서열이 '+i16+'% 같아요. 구분할 자리가 거의 없어요.',cx:['multicopy']});
  const cp=pick([8,12,15]),hp=pick([7,8]);
  g.push({id:'plasmid',kind:'plasmid',n:'플라스미드 pNX의 repA',cpg:cp,g:0,incl:2,rows:[['카피 수','세포당 약 '+cp+'개'],['표적 균주 보유',hard?'공개 게놈 '+tot+'개 중 '+Math.round(tot*hp/10)+'개':'10주 중 '+hp+'주',{w:'플라스미드가 없는 균주가 있어요',lv:2}],['근연종','없음']],out:'카피가 많아 Ct가 일찍 떠요. 그런데 플라스미드가 없는 균주가 있어요. 그 균주에 감염된 환자는 음성으로 나와요.',cx:['multicopy']});
  R.shuffle(['hk','homolog','island']).slice(0,Math.max(0,D.cand-3)).forEach(k=>{
    if(k==='hk')g.push({id:'gyrB',kind:'hk',n:'gyrB (하우스키핑 유전자)',cpg:1,g:1,incl:1,rows:[['카피 수','게놈당 1개'],['표적 균주 보유',all],['균주 간 변이','많음',{w:'보존 구간이 좁아요',lv:3}]],out:'종 수준 구분은 돼요. 다만 균주끼리도 변이가 많아 프라이머를 놓을 보존 구간이 좁아요. 유전형이 다른 균주에서 늦게 뜨거나 안 뜰 수 있어요.'});
    if(k==='homolog'){const h=pick([92,93,94]);g.push({id:v[1],kind:'homolog',n:VG[v[1]],cpg:1,g:1,xr:1,rows:[['카피 수','게놈당 1개'],['표적 균주 보유',all],['근연종','상동 유전자 있음 (동일성 '+h+'%)',{w:'근연종에도 있어요',lv:2}]],out:'표적 균주는 모두 가지고 있어요. 그런데 근연종도 같은 계열의 유전자를 가지고 있고 서열이 '+h+'% 같아요. 다른 자리를 골라 설계할 수는 있어도 여유가 좁아요.'});}
    if(k==='island'){const miss=pick([3,5,8]);g.push({id:v[2],kind:'island',n:VG[v[2]],cpg:1,g:0,incl:1,rows:[['카피 수','게놈당 1개'],['표적 균주 보유',hard?'공개 게놈 '+tot+'개 중 '+(tot-miss*4)+'개':'분리주 40주 중 '+(40-miss)+'주',{w:'유전자가 없는 균주가 있어요',lv:2}],['근연종','없음']],out:'근연종에는 없어요. 그런데 이 유전자는 병원성 섬에 실려 있고, 섬이 통째로 빠진 균주가 보고돼 있어요. 그 균주는 음성으로 나와요.'});}
  });
  return {list:R.shuffle(g),good:v[0]};
}

/* ── 1-1 정렬 구간. role: shared 근연종과 같음, variant 표적 균주에 변이, good 정답, weak5 차이가 5′ 쪽뿐, end1 3′ 끝 한 자리만 다름 ── */
function mkWins(D){
  const roles=['shared','variant','good'];if(D.i>=1)roles.push('weak5');if(D.i>=2)roles.push('end1');
  return R.shuffle(roles).map((role,i)=>{
    const ref=rseq(30),t=[ref,ref,ref,ref,ref];let n;
    if(role==='shared')n=[sub(ref,[ri(8,14)]),ref];
    else if(role==='variant'){const a=ri(1,4);let b;do{b=ri(1,4);}while(b===a);t[a]=sub(ref,[ri(10,18),29]);t[b]=sub(ref,[28]);n=[sub(ref,[2,5,9,13,17,21,24,28]),sub(ref,[1,6,10,15,19,22,26,29])];}
    else if(role==='good')n=[sub(ref,[3,10,16,22,28,29]),sub(ref,[5,12,18,23,28,29])];
    else if(role==='weak5')n=[sub(ref,[1,4,8]),sub(ref,[2,6])];
    else n=[sub(ref,[29]),sub(ref,[2,29])];
    return {k:'ABCDE'[i],role,t,n};
  });
}

/* ── 1-2 올리고 후보. set = 고르면 생기는 약점 ── */
const END=['TTGCA','ACTGA','CAGTA','GTCAT','TCACT','AGTCA','CTTGT','TGACA','ACATC','CTTCA','GAAGT','TCTGA'];
const PAL=['CTGCAG','GGATCC','GAGCTC','GTCGAC','ACGCGT','CCATGG','AAGCTT'];
const dG=(a,b)=>'−'+f1(rnd(a,b))+' kcal/mol',tmv=(a,b)=>f1(rnd(a,b))+'°C',row=(k,v,w)=>w?[k,v,w]:[k,v];
function mkOligos(D){
  const i=D.i,hard=i===2,take=(pool,n)=>R.shuffle(pool).slice(0,n);
  const Fr=o=>[row('길이',(o.len||ri(19,22))+' nt'),row('Tm',o.tm||tmv(59.3,60.8),o.tmw),row('GC',(o.gc||ri(45,55))+'%',o.gcw),row('3′ 끝','…'+(o.end||pick(END)),o.endw),row('3′ 자기 상보 ΔG',o.self||dG(1.4,2.9),o.selfw)];
  const Ft={
    ok:()=>({g:2,rows:Fr({}),out:'길이, Tm, GC 모두 기준 안이에요. 3′ 끝도 조용해요.'}),
    grun:()=>({g:0,set:{grun:1},h:'3′ 끝이 G 넷으로 끝나는 후보',rows:Fr({gc:ri(52,58),end:pick(['AGGGG','TGGGG','CGGGG']),endw:{w:'G 4연속',lv:2}}),out:'Tm과 길이는 좋아요. 3′ 끝이 G 넷이에요. G가 몰린 3′ 끝은 비슷한 서열 아무 데나 단단히 붙어요.'}),
    gcc:()=>({g:0,set:{grun:1},h:'3′ 끝 다섯 자리가 전부 G·C인 후보',rows:Fr({gc:ri(54,59),end:pick(['GCGCC','CGGCG','GCCGC']),endw:{w:'끝 5자리가 모두 G·C',lv:3}}),out:'3′ 끝 다섯 자리가 전부 G와 C예요. 끝이 이렇게 단단하면 몇 자리만 맞아도 연장이 시작돼요. 끝 다섯 자리 가운데 G·C는 셋 이하가 보통이에요.'}),
    tmhigh:()=>{const tm=f1(rnd(65.6,67.4));return {g:0,set:{tmgap:1},h:'Tm이 혼자 높은 후보',rows:Fr({len:ri(24,26),tm:tm+'°C',tmw:{w:'다른 후보보다 6°C쯤 높아요',lv:2},gc:ri(56,60)}),out:'Tm이 '+tm+'°C예요. 짝이 될 역방향 후보들은 60°C 근처예요. 한 온도에서 두 프라이머가 같이 잘 붙을 수 없어요.'};},
    tmlow:()=>{const tm=f1(rnd(52.6,54.4));return {g:0,set:{tmgap:1},h:'Tm이 혼자 낮은 후보',rows:Fr({len:ri(16,17),tm:tm+'°C',tmw:{w:'다른 후보보다 6°C쯤 낮아요',lv:2},gc:ri(40,44)}),out:'Tm이 '+tm+'°C예요. 짝이 될 역방향 후보들은 60°C 근처예요. 그 온도에서 이 프라이머는 절반쯤 떨어져 있어요.'};},
    self:()=>{const e=pick(PAL);return {g:0,set:{dimer:2},h:'3′ 끝이 회문인 후보',rows:Fr({len:ri(20,22),end:e,endw:{w:'회문 → 자기 다이머',lv:2},self:dG(8.2,9.8),selfw:{w:'강해요',lv:3}}),out:'3′ 끝 '+e+'는 상보 가닥을 거꾸로 읽어도 '+e+'다. 같은 프라이머 두 분자가 3′ 끝끼리 붙어 서로를 연장해요.'};},
    mild:()=>{const gc=ri(62,65);return {g:1,rows:Fr({tm:tmv(60.6,61.6),gc,gcw:{w:'기준을 조금 넘어요',lv:3}}),out:'쓸 수는 있어요. GC가 '+gc+'%로 기준(40~60%)을 조금 넘어요. 흠 없는 후보가 따로 있었어요.'};}
  };
  const Rr=o=>[row('길이',(o.len||ri(20,23))+' nt'),row('Tm',o.tm||tmv(59.3,60.7),o.tmw),row('3′ 끝','…'+(o.end||pick(END)),o.endw),row('3′ 자기 상보 ΔG',o.self||dG(1.4,2.8),o.selfw),row('F와의 3′ 상보 ΔG',o.cross||dG(1.8,3.4),o.crossw),row('앰플리콘',(o.amp||ri(84,138))+' bp',o.ampw)].concat(hard?[row('표적 균주 변이',o.snp||'3′ 끝과 겹치지 않음',o.snpw)]:[]);
  const Rt={
    ok:()=>{const amp=ri(84,138);return {g:2,rows:Rr({amp}),out:'Tm이 정방향 후보들과 맞고, 3′ 끝이 조용하고, 앰플리콘이 '+amp+' bp예요.'};},
    self:()=>{const e=pick(PAL);return {g:0,set:{dimer:2},h:'3′ 끝이 회문인 후보',rows:Rr({end:e,endw:{w:'회문 → 자기 다이머',lv:2},self:dG(8.2,9.8),selfw:{w:'강해요',lv:3}}),out:'3′ 끝 '+e+'는 상보 가닥을 거꾸로 읽어도 '+e+'다. 같은 프라이머 두 분자가 3′ 끝끼리 붙어 서로를 연장해요.'};},
    cross:()=>{const x=f1(rnd(7.6,9.2));return {g:0,set:{dimer:1},h:'정방향과 3′ 끝이 맞물리는 후보',rows:Rr({cross:'−'+x+' kcal/mol',crossw:{w:'F와 3′ 끝이 맞물려요',lv:2}}),out:'혼자서는 깨끗해요. 그런데 정방향 프라이머와 3′ 끝끼리 −'+x+' kcal/mol로 붙어요. 서로를 주형 삼아 짧은 산물을 만들어요. 다이머는 한 프라이머 안에서만 생기지 않아요.'};},
    long:()=>{const amp=ri(290,460);return {g:0,set:{long:1},h:'앰플리콘이 긴 후보',rows:Rr({amp,ampw:{w:'qPCR에는 길어요',lv:2}}),out:'프라이머 자체는 깨끗해요. 앰플리콘이 '+amp+' bp예요. 짧은 연장 시간 안에 끝까지 못 가는 가닥이 사이클마다 생겨요.'};},
    tm:()=>{const hi=Math.random()<0.5,tm=f1(hi?rnd(65.4,67.0):rnd(52.8,54.4));return {g:0,set:{tmgap:1},h:'Tm이 정방향과 안 맞는 후보',rows:Rr({len:hi?ri(25,27):ri(16,17),tm:tm+'°C',tmw:{w:'정방향 후보와 6°C쯤 달라요',lv:2}}),out:'Tm이 '+tm+'°C예요. 정방향 후보들은 60°C 근처예요. 두 프라이머가 같은 온도에서 함께 잘 붙을 수 없어요.'};},
    snp:()=>({g:0,set:{snp:1},h:'3′ 끝이 균주 변이 자리에 걸린 후보',rows:Rr({snp:'해외주 2의 변이가 3′ 끝에 걸림',snpw:{w:'일부 균주와 3′ 불일치',lv:3}}),out:'숫자는 전부 기준 안이에요. 그런데 이 프라이머의 3′ 끝이 해외 분리주의 변이 자리에 놓였어요. 그 계통에서는 연장이 시작되지 않아요. 설계 프로그램은 표준주 서열 하나만 보고 점수를 매겼어요.'}),
    mild:()=>{const amp=ri(162,188);return {g:1,rows:Rr({amp,ampw:{w:'권장 범위를 조금 넘어요',lv:3}}),out:'쓸 수는 있어요. 앰플리콘이 '+amp+' bp로 권장 범위(70~150 bp)를 조금 넘어요. 흠 없는 후보가 따로 있었어요.'};}
  };
  const Pr=o=>{const g=o.g!=null?o.g:ri(4,6),c=o.c!=null?o.c:g+ri(2,4);return [row('길이',(o.len||ri(24,28))+' nt',o.lenw),row('Tm',o.tm||tmv(68.2,70.2),o.tmw),row('5′ 첫 염기',o.b5||pick(['C','A','T']),o.b5w),row('G / C 개수','G '+g+' / C '+c+(o.gx||''),o.gcw)];};
  const Pt={
    ok:()=>({g:2,rows:Pr({}),out:'프라이머보다 9°C쯤 높고, 5′ 끝이 G가 아니고, G보다 C가 많아요.'}),
    g5:()=>({g:0,set:{lowsig:1},h:'5′ 첫 염기가 G인 후보',rows:Pr({b5:'G',b5w:{w:'G가 형광을 약하게 해요',lv:2}}),out:'Tm은 좋아요. 5′ 첫 염기가 G예요. 형광단 바로 옆의 G는 프로브가 잘린 뒤에도 형광을 일부 꺼 버려요.'}),
    lowtm:()=>{const tm=f1(rnd(60.2,62.0));return {g:0,set:{lowsig:2},h:'Tm이 프라이머와 비슷한 후보',rows:Pr({len:ri(17,19),tm:tm+'°C',tmw:{w:'프라이머와 비슷해요',lv:2}}),out:'Tm이 '+tm+'°C로 프라이머와 같아요. 프라이머가 붙어 연장을 시작할 때 프로브는 아직 반쯤 떨어져 있어요. 잘릴 프로브가 없으면 신호도 없어요.'};},
    long:()=>{const len=ri(34,37);return {g:0,set:{lowsig:1},h:'길이가 유난히 긴 후보',rows:Pr({len,lenw:{w:'형광단과 소광단이 멀어요',lv:3},tm:tmv(71.6,73.4)}),out:'길이가 '+len+' nt예요. 형광단과 소광단 사이가 멀어 소광이 덜 돼요. 배경이 높아지고 증폭으로 늘어나는 형광은 작게 보여요. 긴 프로브가 꼭 필요하면 가운데에 소광단을 하나 더 넣어요.'};},
    g4:()=>({g:0,set:{lowsig:1},h:'G가 넷 연속으로 든 후보',rows:Pr({g:ri(8,9),c:ri(10,11),gx:' · GGGG 포함',gcw:{w:'G 4연속',lv:3}}),out:'Tm과 5′ 끝은 좋아요. 가운데에 G가 넷 연속으로 있어요. G가 몰린 올리고는 저희끼리 겹쳐 쌓여 주형에 덜 붙고 형광도 눌려요.'}),
    mild:()=>{const g=ri(9,10),c=ri(4,5);return {g:1,rows:Pr({g,c,gcw:{w:'G가 C보다 많아요',lv:3}}),out:'쓸 수는 있어요. G가 '+g+'개, C가 '+c+'개예요. 같은 자리를 반대 가닥으로 잡으면 C가 더 많은 프로브가 되고, 보통 그쪽이 신호가 좋아요.'};}
  };
  const build=(tab,kinds,pre)=>{
    const hs=[],list=R.shuffle(['ok'].concat(kinds).map(k=>{const o=tab[k]();if(o.h)hs.push(o.h);return o;}));
    list.forEach((o,j)=>{o.l=pre+'-'+(j+1);});
    return {list,hint:'걸러야 할 건 '+hs.join(', ')+'야. 남는 하나가 답이야.'};
  };
  const f=build(Ft,i===0?take(['grun','tmhigh','self'],2):i===1?take(['grun','tmhigh','tmlow','self'],3):take(['grun','gcc','tmhigh','tmlow','self'],3).concat(['mild']),'F');
  const r=build(Rt,i===0?['self','long']:i===1?take(['self','cross','long','tm'],3):take(['self','cross','long','tm','snp'],3).concat(['mild']),'R');
  const p=build(Pt,i===0?['g5','lowtm']:i===1?['g5','lowtm','long']:take(['g5','lowtm','long','g4'],3).concat(['mild']),'P');
  return {F:f.list,R:r.list,P:p.list,hint:{F:f.hint,R:r.hint,P:p.hint}};
}

/* ── 2-2 멀티플렉스 세트. 단독 효율이 가장 좋은 세트끼리는 꼭 부딪치고, 깨끗한 조합은 몇 개만 남게 만든다 ── */
function mkSets(D){
  const ns={LVA:3,LVB:3,NXB:2,IC:D.i===2?3:2},L='ABC',ts=Object.keys(ns);
  let all=[{}];ts.forEach(t=>{const nx=[];all.forEach(c=>{for(let i=0;i<ns[t];i++){const d=Object.assign({},c);d[t]=L[i];nx.push(d);}});all=nx;});
  const active=(hot,c)=>Object.keys(hot).filter(k=>k.split('|').every(x=>{const p=x.split(':');return c[p[0]]===p[1];}));
  const ol=[];ts.forEach(t=>{for(let i=0;i<ns[t];i++)['F','R'].forEach(o=>ol.push(t+':'+L[i]+':'+o));});
  const want=[5,7,9][D.i],lim=[8,5,4][D.i];
  for(let tr=0;tr<800;tr++){
    const E={LVA:{},LVB:{},NXB:{A:null,B:0.97},IC:{}};
    R.shuffle([0.99,0.97,0.93]).forEach((e,i)=>{E.LVA[L[i]]=e;});
    R.shuffle([0.98,0.96,0.92]).forEach((e,i)=>{E.LVB[L[i]]=e;});
    R.shuffle(ns.IC===3?[0.98,0.97,0.94]:[0.98,0.96]).forEach((e,i)=>{E.IC[L[i]]=e;});
    const top={NXB:'A'};['LVA','LVB','IC'].forEach(t=>{top[t]=Object.keys(E[t]).sort((a,b)=>E[t][b]-E[t][a])[0];});
    const hot={};let g=0;
    while(Object.keys(hot).length<want&&g++<500){const a=pick(ol),b=pick(ol);if(a.split(':')[0]===b.split(':')[0])continue;const k=a<b?a+'|'+b:b+'|'+a;if(hot[k])continue;hot[k]=-Math.round((7.1+Math.random()*2.6)*10)/10;}
    const cleanA=all.filter(c=>c.NXB==='A'&&!active(hot,c).length).length;
    if(!active(hot,top).length||cleanA<1||cleanA>lim)continue;
    return {setE:E,hot,top,nset:ns};
  }
  return {setE:{LVA:{A:0.99,B:0.97,C:0.93},LVB:{A:0.98,B:0.92,C:0.96},NXB:{A:null,B:0.97},IC:{A:0.98,B:0.96}},
    hot:{'LVA:A:F|NXB:A:R':-9.4,'IC:A:F|LVB:A:R':-8.1,'LVA:B:R|LVB:A:F':-7.6,'IC:B:R|LVA:C:F':-7.2,'LVB:B:R|NXB:B:R':-8.8},top:{LVA:'A',LVB:'A',NXB:'A',IC:'A'},nset:{LVA:3,LVB:3,NXB:2,IC:2}};
}

AQ.makeScenario=function(dk){
  const D=AQ.diff[dk]||AQ.diff.mid,gs=mkGenes(D),ol=mkOligos(D),st=mkSets(D);
  const need=D.i===0?[300,300]:pick(D.i===1?[[300,300],[300,100],[100,300]]:[[300,100],[100,300],[300,900],[900,300],[100,100]]);
  return {genes:gs.list,good:gs.good,wins:mkWins(D),nb:R.shuffle(['N. mitis','N. aquaticus']),F:ol.F,R:ol.R,P:ol.P,hint:ol.hint,
    taOpt:D.i===0?60:pick([58,60,62]),mgOpt:D.i===0?4:pick([3,4,5]),need:{F:need[0],R:need[1]},tmP:ri(82,87),tmD:ri(73,76),
    setE:st.setE,hot:st.hot,top:st.top,nset:st.nset,
    xt:[[100,+f1(rnd(6.5,10.5)),0.3,0.1],[1.1,100,+f1(rnd(3,5)),0.1],[0.1,0.8,100,+f1(rnd(1.6,2.6))],[0.1,0.1,0.4,100]],
    rtT:D.i===0?50:pick([50,55]),rtM:D.i===0?10:pick([5,10]),
    pl:D.i===0?{o:[400,150,75],opt:150}:pick([{o:[400,200,100,50],opt:200},{o:[400,200,100,50],opt:100}])};
};
})();
