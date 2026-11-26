/* 어세이 퀘스트 · 교육용 간이 모델과 그래프.
   개념을 보여 주려고 단순화한 수식이다. 실제 설계·분석 도구의 계산이 아니다. */
(function(){
'use strict';
const AQ=window.AQ=window.AQ||{};
const C=AQ.C={ink:'#1c2b4a',red:'#c8102e',gray:'#8a94a6',teal:'#0f8b8d',brown:'#8a5a2b',FAM:'#12a150',HEX:'#c99700',ROX:'#e2571c',CY5:'#7d3cc8'};

/* ── 난수 ── */
const R=AQ.R={
  n(m,s){let u=0;while(!u)u=Math.random();return (m||0)+(s==null?1:s)*Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*Math.random());},
  pois(l){if(l<=0)return 0;if(l>60)return Math.max(0,Math.round(R.n(l,Math.sqrt(l))));const L=Math.exp(-l);let k=0,p=1;do{k++;p*=Math.random();}while(p>L);return k-1;},
  pick(a){return a[Math.floor(Math.random()*a.length)];},
  shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;},
  binom(n,p){let k=0;for(let i=0;i<n;i++)if(Math.random()<p)k++;return k;}
};

/* ── 모델 ── */
const M=AQ.M={
  K:2.97e11,                                   // threshold에 닿는 산물 수. 효율 100%에서 10⁵ 카피가 Ct 21.5쯤 되게 잡은 값
  ct(n,E){return Math.log(M.K/Math.max(n,1e-6))/Math.log(1+E);},
  eff(slope){return Math.pow(10,-1/slope)-1;},
  mean(a){return a.reduce((s,x)=>s+x,0)/a.length;},
  sd(a){if(a.length<2)return 0;const m=M.mean(a);return Math.sqrt(a.reduce((s,x)=>s+(x-m)*(x-m),0)/(a.length-1));},
  fit(pts){
    const n=pts.length;let sx=0,sy=0,sxx=0,sxy=0,syy=0;
    for(const p of pts){sx+=p.x;sy+=p.y;sxx+=p.x*p.x;sxy+=p.x*p.y;syy+=p.y*p.y;}
    const den=n*sxx-sx*sx,slope=(n*sxy-sx*sy)/den,int=(sy-slope*sx)/n,r=(n*sxy-sx*sy)/Math.sqrt(den*(n*syy-sy*sy));
    return {slope,int,r2:r*r,E:M.eff(slope)};
  },
  /* 1장 어세이의 현재 성질. A = S.assay. o = {ta} 로 온도만 바꿔 보거나 {neutral:1} 로 프라이머 농도의 영향을 빼고 볼 수 있다.
     최적 어닐링 온도(taOpt)와 Mg²⁺(mgOpt)는 시나리오가 정한다. */
  assay(A,o){
    o=o||{};const d=A.d,T0=A.taOpt||60,ta=o.ta!=null?o.ta:A.ta,under=o.neutral?0:(A.under||0),over=o.neutral?0:(A.over||0);
    const mgO=A.mgOpt||4,mgOk=A.mg!=null&&A.mg===mgO,mgLow=A.mg!=null&&A.mg<=mgO-2;
    const opt=T0-(d.tmgap?2:0);
    let E=0.985-(d.long?(A.ext?0.05:0.11):0)-(d.tmgap?0.05:0)-(d.grun?0.02:0)-(d.dimer>=2?0.02:0);
    E-=Math.max(0,ta-(opt+1))*0.035; if(under)E-=0.06; if(mgOk)E+=0.01; if(mgLow)E-=0.06;
    E=Math.max(0.62,Math.min(1.0,E));
    let dimer=0; if(d.dimer){dimer=d.dimer+(over?1:0)-(under?1:0)-(ta>=T0+2?1:0);dimer=Math.max(0,Math.min(2,dimer));}
    let xr=0; if(d.xr){xr=d.xr-(ta>=T0+2?1:0)-(ta>=T0+6?1:0)+(ta<=T0-4?1:0);xr=Math.max(0,Math.min(2,xr));}
    const pl=(d.lowsig===1?0.45:d.lowsig===2?0.35:1)*(A.pboost&&d.lowsig?1.3:1)*(under?0.7:1)*(ta>=T0+4?0.7:1)*(mgOk?1.06:1);
    const cpg=A.cpg||1;
    const k=(dimer===1?0.7:dimer===2?0.45:1)*(d.lowsig===2?0.7:d.lowsig===1?0.85:1)*(E<0.9?0.8:1);
    return {E,dimer,xr,pl,cpg,k,opt,T0};
  }
};

/* ── 그래프 ── */
const P=AQ.P={};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const nz=i=>{const x=Math.sin(i*12.9898+4.1)*43758.5453;return x-Math.floor(x)-0.5;};
const SUP='⁰¹²³⁴⁵⁶⁷⁸⁹';
P.sup=n=>String(n).split('').map(c=>c==='-'?'⁻':SUP[+c]).join('');
const fig=(title,body,after)=>`<figure class="fig">${title?`<figcaption>${title}</figcaption>`:''}${body}${after||''}</figure>`;
const svg=(w,h,inner,label)=>`<svg class="plot" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(String(label||'그래프').replace(/<[^>]+>/g,''))}">${inner}</svg>`;
const legend=items=>items&&items.length?`<div class="lg">${items.map(i=>`<span><i class="${i.dash?'dash':''}" style="--c:${i.color}"></i>${i.label}</span>`).join('')}</div>`:'';
const note=t=>t?`<p class="fig-note">${t}</p>`:'';
function niceStep(range){const raw=range/4,p=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/p;return (f<1.5?1:f<3.5?2:f<7.5?5:10)*p;}

/* 증폭 곡선. series: {ct|null, pl 플래토, s 완만함, mid, color, dash, w, drift} */
P.amp=o=>{
  const W=340,H=190,l=34,r=8,t=10,b=26,cy=o.cycles||40,thr=o.thr!=null?o.thr:0.1;
  const ymax=o.ymax||Math.max(1.15,...o.series.map(s=>(s.pl!=null?s.pl:1)*1.12));
  const X=c=>l+(W-l-r)*c/cy,Y=v=>H-b-(H-t-b)*Math.max(-0.02,Math.min(ymax,v))/ymax;
  let g='';
  for(let c=0;c<=cy;c+=10)g+=`<line class="gr" x1="${X(c)}" x2="${X(c)}" y1="${t}" y2="${H-b}"/><text class="tx" x="${X(c)}" y="${H-b+13}" text-anchor="middle">${c}</text>`;
  const ys=ymax>0.6?0.5:ymax>0.25?0.1:0.05;
  for(let v=0;v<=ymax+1e-9;v+=ys)g+=`<line class="gr" x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="tx" x="${l-5}" y="${Y(v)+3}" text-anchor="end">${v.toFixed(ys<0.1?2:1)}</text>`;
  g+=`<text class="tx" x="${(l+W-r)/2}" y="${H-2}" text-anchor="middle">사이클</text><text class="tx" x="9" y="${(t+H-b)/2}" text-anchor="middle" transform="rotate(-90 9 ${(t+H-b)/2})">${o.ylab||'ΔRn'}</text>`;
  if(thr)g+=`<line class="thr" x1="${l}" x2="${W-r}" y1="${Y(thr)}" y2="${Y(thr)}"/><text class="tx thr-t" x="${W-r-2}" y="${Y(thr)-3}" text-anchor="end">threshold</text>`;
  o.series.forEach((s,si)=>{
    const pl=s.pl!=null?s.pl:1,st=s.s||1.7;let d='';
    const mid=s.ct==null?0:(s.mid!=null?s.mid:s.ct+st*Math.log(Math.max(1.05,pl/(thr||0.1))-1));
    for(let c=0;c<=cy;c+=0.5){
      let v=s.ct==null?0:pl/(1+Math.exp(-(c-mid)/st));
      v+=(s.drift||0)*c/cy+nz(si*97+c*2)*(s.nz!=null?s.nz:0.008)*Math.max(0.3,ymax);
      if(s.saw)v+=Math.sin(c*2.6+si)*s.saw;
      d+=(c?'L':'M')+X(c).toFixed(1)+' '+Y(v).toFixed(1);
    }
    g+=`<path d="${d}" fill="none" stroke="${s.color||C.ink}" stroke-width="${s.w||1.8}"${s.dash?' stroke-dasharray="4 3"':''} stroke-linejoin="round"/>`;
  });
  return fig(o.title,svg(W,H,g,o.title),legend(o.legend)+note(o.note));
};

/* 멜트 커브. series: {peaks:[{tm,h,w}], color} */
P.melt=o=>{
  const W=340,H=160,l=34,r=8,t=10,b=26,ymax=o.ymax||1.15;
  const X=T=>l+(W-l-r)*(T-65)/30,Y=v=>H-b-(H-t-b)*Math.min(ymax,Math.max(0,v))/ymax;
  let g='';
  for(let T=65;T<=95;T+=5)g+=`<line class="gr" x1="${X(T)}" x2="${X(T)}" y1="${t}" y2="${H-b}"/><text class="tx" x="${X(T)}" y="${H-b+13}" text-anchor="middle">${T}</text>`;
  g+=`<line class="gr" x1="${l}" x2="${W-r}" y1="${Y(0)}" y2="${Y(0)}"/><text class="tx" x="${(l+W-r)/2}" y="${H-2}" text-anchor="middle">온도 (°C)</text><text class="tx" x="9" y="${(t+H-b)/2}" text-anchor="middle" transform="rotate(-90 9 ${(t+H-b)/2})">−dF/dT</text>`;
  o.series.forEach((s,si)=>{
    let d='';
    for(let T=65;T<=95;T+=0.25){let v=0.015+nz(si*31+T*4)*0.012;for(const p of s.peaks)v+=p.h*Math.exp(-Math.pow(T-p.tm,2)/(2*(p.w||1.2)*(p.w||1.2)));d+=(T===65?'M':'L')+X(T).toFixed(1)+' '+Y(v).toFixed(1);}
    g+=`<path d="${d}" fill="none" stroke="${s.color||C.ink}" stroke-width="1.8" stroke-linejoin="round"/>`;
  });
  return fig(o.title,svg(W,H,g,o.title),legend(o.legend)+note(o.note));
};

/* 표준곡선. pts: {x: log10 카피, y: Ct, out}, fit: {slope,int} */
P.std=o=>{
  const W=340,H=200,l=36,r=10,t=10,b=28,xs=o.pts.map(p=>p.x),ys=o.pts.map(p=>p.y);
  const x0=Math.min(...xs)-0.4,x1=Math.max(...xs)+0.4,y0=Math.floor(Math.min(...ys)-1.5),y1=Math.ceil(Math.max(...ys)+1.5);
  const X=v=>l+(W-l-r)*(v-x0)/(x1-x0),Y=v=>H-b-(H-t-b)*(v-y0)/(y1-y0);
  let g='';
  for(let v=Math.ceil(x0);v<=x1;v++)g+=`<line class="gr" x1="${X(v)}" x2="${X(v)}" y1="${t}" y2="${H-b}"/><text class="tx" x="${X(v)}" y="${H-b+13}" text-anchor="middle">10${P.sup(v)}</text>`;
  for(let v=Math.ceil(y0/5)*5;v<=y1;v+=5)g+=`<line class="gr" x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="tx" x="${l-5}" y="${Y(v)+3}" text-anchor="end">${v}</text>`;
  g+=`<text class="tx" x="${(l+W-r)/2}" y="${H-2}" text-anchor="middle">반응당 카피 수</text><text class="tx" x="9" y="${(t+H-b)/2}" text-anchor="middle" transform="rotate(-90 9 ${(t+H-b)/2})">Ct</text>`;
  if(o.fit)g+=`<line x1="${X(x0)}" y1="${Y(o.fit.int+o.fit.slope*x0)}" x2="${X(x1)}" y2="${Y(o.fit.int+o.fit.slope*x1)}" stroke="${C.ink}" stroke-width="1.4"/>`;
  for(const p of o.pts)g+=`<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="3.2" fill="${p.out?'#fff':C.FAM}" stroke="${p.out?C.red:'#fff'}" stroke-width="${p.out?1.8:0.8}"/>`;
  return fig(o.title,svg(W,H,g,o.title),note(o.note));
};

/* 막대. items: {label, v|null, color, note} */
P.bars=o=>{
  const W=340,H=o.h||176,l=34,r=8,t=16,b=30,vs=o.items.map(i=>i.v).filter(v=>v!=null),refs=o.refs||[];
  const y0=o.ymin!=null?o.ymin:Math.min(0,...vs);let y1=o.ymax!=null?o.ymax:Math.max(...vs,...refs.map(x=>x.v),y0+0.5);y1+=(y1-y0)*0.16;
  const Y=v=>H-b-(H-t-b)*(Math.max(y0,v)-y0)/(y1-y0),n=o.items.length,bw=(W-l-r)/n,st=niceStep(y1-y0);
  let g='';
  for(let v=Math.ceil(y0/st)*st;v<=y1+1e-9;v+=st)g+=`<line class="gr" x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="tx" x="${l-5}" y="${Y(v)+3}" text-anchor="end">${st<1?v.toFixed(1):Math.round(v)}</text>`;
  if(o.ylab)g+=`<text class="tx" x="9" y="${(t+H-b)/2}" text-anchor="middle" transform="rotate(-90 9 ${(t+H-b)/2})">${o.ylab}</text>`;
  o.items.forEach((it,i)=>{
    const x=l+bw*i+bw*0.18,w=bw*0.64;
    if(it.v==null)g+=`<text class="tx" x="${x+w/2}" y="${H-b-6}" text-anchor="middle">미검출</text>`;
    else{const y=Y(it.v);g+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(1,Y(y0)-y).toFixed(1)}" fill="${it.color||C.ink}" rx="1.5"/><text class="tx val" x="${x+w/2}" y="${y-3}" text-anchor="middle">${it.note!=null?it.note:it.v.toFixed(1)}</text>`;}
    g+=`<text class="tx" x="${x+w/2}" y="${H-b+13}" text-anchor="middle">${it.label}</text>`;
  });
  refs.forEach(rf=>{g+=`<line class="thr" x1="${l}" x2="${W-r}" y1="${Y(rf.v)}" y2="${Y(rf.v)}"/><text class="tx thr-t" x="${W-r-2}" y="${Y(rf.v)-3}" text-anchor="end">${rf.label}</text>`;});
  return fig(o.title,svg(W,H,g,o.title),legend(o.legend)+note(o.note));
};

/* 히트맵 표. vals[r][c], lo → 옅음, hi → 진함 (lo > hi 여도 된다) */
P.heat=o=>{
  const col=v=>{if(v==null)return '';let k=(v-o.lo)/(o.hi-o.lo);k=Math.max(0,Math.min(1,k));return `background:rgba(${o.rgb||'200,16,46'},${(0.06+0.74*k).toFixed(2)});${k>0.62?'color:#fff;':''}`;};
  const body=o.rows.map((rw,i)=>`<tr><th>${rw}</th>${o.cols.map((c,j)=>{const v=o.vals[i][j];const dg=o.diag&&i===j;return `<td${dg?' class="dg"':` style="${col(v)}"`}>${v==null?'':(o.fmt?o.fmt(v,i,j):v)}</td>`;}).join('')}</tr>`).join('');
  return fig(o.title,`<div class="tbl-wrap"><table class="heat"><thead><tr><th>${o.corner||''}</th>${o.cols.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`,note(o.note));
};

/* 양성률 표. rows: {label|c, pos, n} */
P.hits=o=>fig(o.title,`<table class="tbl hits"><thead><tr><th>${o.unit||'농도'}</th><th>양성/반복</th><th>양성률</th><th></th></tr></thead><tbody>${o.rows.map(r=>{const h=r.pos/r.n;return `<tr><th>${r.label!=null?r.label:r.c}</th><td>${r.pos}/${r.n}</td><td>${Math.round(h*100)}%</td><td><span class="hb"><i style="width:${h*100}%" class="${h>=0.95?'ok':''}"></i></span></td></tr>`;}).join('')}</tbody></table>`,note(o.note));

/* 일반 표. 셀은 문자열 또는 {t, c: 'ok'|'bad'|'mid'} */
P.table=o=>fig(o.title,`<div class="tbl-wrap"><table class="tbl">${o.head?`<thead><tr>${o.head.map(h=>`<th>${h}</th>`).join('')}</tr></thead>`:''}<tbody>${o.rows.map(r=>`<tr>${r.map((c,i)=>{const tt=c&&c.t!=null?c.t:c,cl=c&&c.c?` class="${c.c}"`:'';return o.rh&&i===0?`<th${cl}>${tt}</th>`:`<td${cl}>${tt}</td>`;}).join('')}</tr>`).join('')}</tbody></table></div>`,note(o.note));

/* 서열 정렬. 첫 줄이 기준, 같은 글자는 점으로 */
P.align=o=>{
  const ref=o.rows[0].seq;
  return fig(o.title,`<div class="aln">${o.rows.map((rw,i)=>`<div class="aln-r ${rw.g||''}"><span class="lb">${rw.label}</span><span class="sq">${rw.seq.split('').map((ch,j)=>i===0?ch:(ch===ref[j]?'·':`<b>${ch}</b>`)).join('')}</span></div>`).join('')}</div>`,note(o.note));
};

/* 형광 방출 스펙트럼 (모양만 흉내 낸 그림) */
P.spectra=o=>{
  const W=340,H=150,l=10,r=10,t=14,b=24,X=nm=>l+(W-l-r)*(nm-480)/240,Y=v=>H-b-(H-t-b)*v;
  let g='';
  (o.bands||[]).forEach(bd=>{g+=`<rect x="${X(bd.lo)}" y="${t}" width="${X(bd.hi)-X(bd.lo)}" height="${H-t-b}" fill="${bd.color}" opacity=".1"/><text class="tx" x="${X((bd.lo+bd.hi)/2)}" y="${t-3}" text-anchor="middle">${bd.label}</text>`;});
  for(let nm=500;nm<=700;nm+=50)g+=`<text class="tx" x="${X(nm)}" y="${H-b+13}" text-anchor="middle">${nm}</text>`;
  g+=`<line class="gr" x1="${l}" x2="${W-r}" y1="${Y(0)}" y2="${Y(0)}"/><text class="tx" x="${W-r}" y="${H-2}" text-anchor="end">방출 파장 (nm)</text>`;
  o.dyes.forEach(d=>{
    let p='';
    for(let nm=480;nm<=720;nm+=2){const w=nm<d.peak?d.w*0.55:d.w*1.3,v=Math.exp(-Math.pow(nm-d.peak,2)/(2*w*w));p+=(nm===480?'M':'L')+X(nm).toFixed(1)+' '+Y(v*0.92).toFixed(1);}
    g+=`<path d="${p} L${X(720)} ${Y(0)} L${X(480)} ${Y(0)}Z" fill="${d.color}" fill-opacity=".13" stroke="${d.color}" stroke-width="1.6"/>`;
  });
  return fig(o.title,svg(W,H,g,o.title),legend(o.dyes.map(d=>({label:d.name,color:d.color})))+note(o.note));
};
})();
