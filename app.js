
(function(){
  const el=id=>document.getElementById(id);
  const root=document.documentElement;
  const themeToggle=el('themeToggle');
  const printBtn=el('printBtn');
  function applyTheme(mode){ if(mode==='light') root.classList.add('light'); else root.classList.remove('light'); }
  (function(){ const s=localStorage.getItem('theme'); if(s) applyTheme(s); })();
  themeToggle.addEventListener('click',()=>{ const isLight=root.classList.toggle('light'); localStorage.setItem('theme', isLight?'light':'dark');});
  printBtn.addEventListener('click',()=>window.print());

  const round=(v,p=2)=>(!isFinite(v)?'-':Math.round((+v+Number.EPSILON)*10**p)/10**p);
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const STD=[6,8,10,12,14,16,20,25,28,32,40,50];
  const area=phi=>Math.PI*phi*phi/4;
  const fctm=fck=> (fck<=50)? 0.3*Math.pow(fck,2/3) : 2.12*Math.log(1+(fck+8)/10);
  const fctd_capped=(fck,gc)=>{ const raw=0.7*fctm(fck)/gc; const cap=0.7*((60<=50)?0.3*Math.pow(60,2/3):2.12*Math.log(1+(60+8)/10))/gc; return Math.min(raw,cap); };
  const eta1=code=> (code==='a'||code==='b')?1.0:0.7; const eta2=phi=> phi<=32?1.0:(132-phi)/100;
  const cd=(form,a,c,c1)=> form==='straight'?Math.min(a/2,c1,c): (form==='bent'?Math.min(a/2,c1):c);
  const a1=(form,cdv,phi,isT)=> !isT?1.0 : ((form==='bent'||form==='looped')? (cdv>3*phi?0.7:1.0):1.0);
  const a2=(form,cdv,phi,isT)=> !isT?1.0 : clamp((form==='straight'? 1-0.15*((cdv-phi)/phi) : 1-0.15*((cdv-3*phi)/phi)),0.7,1.0);
  const K=(pos)=> (pos==='fully'?0.1:(pos==='partial'?0.05:0.0));
  const a3=(sumAst,phi,sigma,fyk,gs,pos,isT)=>{ if(!isT) return 1.0; const As=area(phi), fyd=fyk/gs, smin=As*sigma/fyd; const lam=(sumAst-smin)/As; return clamp(Math.min(1,1-K(pos)*lam),0.7,1.0); };
  const a5=(p,isT)=> isT? clamp(1-0.04*(p||0),0.7,1.0):1.0;
    const a6=rho=>{
    const r=Math.max(0,(rho||0));
    const val=Math.sqrt(r/25);
    return Math.round((clamp(val,1.0,1.5)+Number.EPSILON)*1e4)/1e4;
  };
function compute(phi,I){ const isT=I.sigmaSd>=0; const fyd=I.fyk/I.gammaS; const sigRaw=Math.abs(I.sigmaSd); const sig=Math.min(sigRaw,fyd); const fctd=fctd_capped(I.fck,I.gammaC); const e1=eta1(I.bondCond), e2=eta2(phi); const fbd=2.25*e1*e2*fctd; const lb=phi*sig/(4*fbd); const cdv=cd(I.barForm,I.a,I.c,I.c1); const A1=a1(I.barForm,cdv,phi,isT); const A2=a2(I.barForm,cdv,phi,isT); const A3raw=a3(I.sumAst,phi,sig,I.fyk,I.gammaS,I.barPos,isT); let A3=A3raw; const A5=a5(I.p,isT); const A6=a6(I.rho1); const minProd=0.7; const prod=A2*A3*A5; if(prod<minProd){ const need=Math.min(1.0,minProd/(A2*A5)); A3=clamp(need,0.7,1.0);} const l0u=A1*A2*A3*A5*A6*lb; const l0min=Math.max(0.3*A6*lb,15*phi,200); const l0=Math.max(l0u,l0min); return {isT,fctd,eta1:e1,eta2:e2,fbd,lb_rqd:lb,cd:cdv,a1:A1,a2:A2,a3:A3,a3_raw:A3raw,a5:A5,a6:A6,l0_min:l0min,l0,sigmaSd_used:sig,sigmaSd_raw:sigRaw,sigmaSd_limit:fyd}; }

  function read(){ const v=id=>parseFloat(el(id).value), s=id=>el(id).value; return { phiUser:v('phiInput'), sigmaSd:v('sigmaSd'), fck:v('fck'), fyk:v('fyk'), gammaC:v('gammaC'), gammaS:v('gammaS'), a:v('aSpacing'), c:v('cCover'), c1:v('c1Cover'), sumAst:v('sumAst'), p:v('pressureP'), rho1:v('rho1'), bondCond:s('bondCond'), barForm:s('barForm'), barPos:s('barPosition'), elementType:s('elementType') }; }
  function validate(I){ const req=['sigmaSd','fck','fyk','gammaC','gammaS','a','c','c1','sumAst','rho1']; const miss=req.filter(k=>!isFinite(I[k])); if(miss.length) return 'Please fill all required numeric inputs.'; if(I.gammaC<=0||I.gammaS<=0) return 'γc and γs must be positive.'; return null; }

  function summary(phi,o,I){ document.getElementById('summary').innerHTML=`
    <div class="chip"><div class="label">ϕ (mm)</div><div class="value">${round(phi,1)}</div></div>
    <div class="chip"><div class="label">Concrete grade</div><div class="value">C${round(I.fck,0)}</div></div>
    <div class="chip"><div class="label">Bond: η₁</div><div class="value">${round(o.eta1,3)}</div></div>
    <div class="chip"><div class="label">Size: η₂</div><div class="value">${round(o.eta2,3)}</div></div>
    <div class="chip"><div class="label">f<sub>ctd</sub> (MPa)</div><div class="value">${round(o.fctd,3)}</div></div>
    <div class="chip"><div class="label">f<sub>bd</sub> (MPa)</div><div class="value">${round(o.fbd,3)}</div></div>
    <div class="chip"><div class="label">l<sub>b,rqd</sub> (mm)</div><div class="value">${round(o.lb_rqd,1)}</div></div>
    <div class="chip"><div class="label">α₁/α₂/α₃/α₅/α₆</div><div class="value">${round(o.a1,3)} / ${round(o.a2,3)} / ${round(o.a3,3)} / ${round(o.a5,3)} / ${round(o.a6,3)}</div></div>
    <div class="chip"><div class="label">l<sub>0,min</sub> (mm)</div><div class="value">${round(o.l0_min,1)}</div></div>
    <div class="chip"><div class="label">Design l<sub>0</sub> (mm)</div><div class="value"><b>${Math.round(o.l0)}</b></div></div>`; }

  function table(I,phiSel){ const T=document.getElementById('resultsTable').querySelector('tbody'); T.innerHTML=''; const rows=[]; const userPhi=I.phiUser; const userStd=STD.some(d=>Math.abs(d-userPhi)<1e-6);
    for(const d of STD) rows.push({phi:d,out:compute(d,I)});
    if(isFinite(userPhi)&&userPhi>0&&!userStd){ rows.push({split:true}); rows.push({phi:userPhi,out:compute(userPhi,I),user:true}); }
    for(const r of rows){ if(r.split){ const tr=document.createElement('tr'); tr.className='split-row'; const td=document.createElement('td'); td.colSpan=12; td.textContent='— User‑specified diameter —'; tr.appendChild(td); T.appendChild(tr); continue; }
      const o=r.out; const tr=document.createElement('tr'); tr.dataset.phi=r.phi;
      const cells=[ r.phi, round(o.eta1,3), round(o.eta2,3), round(o.fbd,3), round(o.lb_rqd,1), round(o.a1,3), round(o.a2,3), round(o.a3_raw,3), round(o.a5,3), round(o.a6,3), round(o.l0_min,1), Math.round(o.l0) ];
      cells.forEach((v,i)=>{ const td=document.createElement('td'); if(i===0) td.style.textAlign='center'; td.textContent=v; tr.appendChild(td); });
      tr.addEventListener('click',()=>details(r.phi,I,o)); T.appendChild(tr);
    }
    const sel=rows.find(x=>!x.split && Math.abs(x.phi-(phiSel||0))<1e-9) || rows.find(x=>!x.split); if(sel) details(sel.phi,I,sel.out);
  }

  function details(phi,I,o){ const D=document.getElementById('details'); const As=area(phi); const fyd=I.fyk/I.gammaS; const prod=o.a2*o.a3*o.a5; const prodRaw=o.a2*o.a3_raw*o.a5; const wasAdj=o.isT && Math.abs(o.a3-o.a3_raw)>1e-9; const note=wasAdj?'Adjusted to satisfy α₂·α₃·α₅ ≥ 0.7':'OK (≥ 0.7)';
    D.innerHTML=`
      <div class=block><strong>Given / Derived</strong><div class=formula>
        ϕ=${round(phi,2)} mm | σ<sub>sd</sub>=${round(I.sigmaSd,2)} MPa → used ${round(o.sigmaSd_used,2)} MPa (limit f<sub>yd</sub>=${round(o.sigmaSd_limit,2)} MPa) (${o.isT?'Tension':'Compression'})<br/>
        f<sub>ck</sub>=${round(I.fck,2)} MPa, f<sub>yk</sub>=${round(I.fyk,2)} MPa, γ<sub>c</sub>=${I.gammaC}, γ<sub>s</sub>=${I.gammaS}<br/>
        a=${round(I.a,2)} mm, c=${round(I.c,2)} mm, c<sub>1</sub>=${round(I.c1,2)} mm, c<sub>d</sub>=${round(o.cd,2)} mm<br/>
        ΣA<sub>st</sub>=${round(I.sumAst,2)} mm², A<sub>s</sub>(1 bar)=${round(As,2)} mm², f<sub>yd</sub>=${round(fyd,2)} MPa<br/>
        p=${round(I.p||0,2)} MPa, ρ<sub>1</sub>=${round(I.rho1||0,2)}%
      </div></div>
      <div class=block><strong>Concrete tensile design strength</strong><div class=formula>
        f<sub>ctd</sub> = min[ 0.7·f<sub>ctm</sub>(f<sub>ck</sub>)/γ<sub>c</sub>, capped@C60/75 ] = <b>${round(o.fctd,3)} MPa</b>
      </div></div>
      <div class=block><strong>Design bond strength</strong><div class=formula>
        f<sub>bd</sub> = 2.25·η₁·η₂·f<sub>ctd</sub> = <b>${round(o.fbd,3)} MPa</b>
      </div></div>
      <div class=block><strong>Basic required anchorage</strong><div class=formula>
        l<sub>b,rqd</sub> = ϕ·|σ<sub>sd</sub>|/(4·f<sub>bd</sub>) = <b>${round(o.lb_rqd,1)} mm</b>
      </div></div>
      <div class=block><strong>Modification factors</strong><div class=formula>
        <u>α₃ calculation (tension only)</u><br/>
        K=${round(K(I.barPos),3)}, A<sub>s</sub>=${round(As,2)} mm², σ<sub>sd</sub>=${round(o.sigmaSd_used,2)} MPa, f<sub>yd</sub>=${round(fyd,2)} MPa<br/>
        A<sub>s,req</sub>=A<sub>s</sub>·σ<sub>sd</sub>/f<sub>yd</sub> = ${round(As*o.sigmaSd_used/fyd,2)} mm², λ=(ΣA<sub>st</sub>-A<sub>s,req</sub>)/A<sub>s</sub> = ${round((I.sumAst-(As*o.sigmaSd_used/fyd))/As,3)}<br/>
        α₃,raw = clamp(min(1, 1-K·λ), 0.7, 1.0) = ${round(o.a3_raw,3)}${wasAdj?' (then adjusted to satisfy α₂·α₃·α₅ ≥ 0.7)':''}<br/><br/>
        <u>α₆ calculation</u><br/>
        α₆ = sqrt(ρ<sub>1</sub>/25) = sqrt(${round(I.rho1,3)}/25) = ${round(Math.sqrt(Math.max(0,(I.rho1||0))/25),3)} → limited to [1.0, 1.5] ⇒ ${round(o.a6,3)}<br/><br/>
        α₁=${round(o.a1,3)}, α₂=${round(o.a2,3)}, α₃=${round(o.a3,3)} (raw ${round(o.a3_raw,3)}), α₅=${round(o.a5,3)}, α₆=${round(o.a6,3)}<br/>
        Check: α₂·α₃·α₅ = ${round(prod,3)}${wasAdj?` (raw ${round(prodRaw,3)})`:``} → ${note}<br/>
      </div></div>
      <div class=block><strong>Lap length</strong><div class=formula>
        l<sub>0</sub> = α₁α₂α₃α₅α₆·l<sub>b,rqd</sub> → Raw ${round(o.a1*o.a2*o.a3*o.a5*o.a6*o.lb_rqd,1)} mm<br/>
        l<sub>0,min</sub> = max(0.3·α₆·l<sub>b,rqd</sub>, 15ϕ, 200) = ${round(o.l0_min,1)} mm<br/>
        <b>Design l<sub>0</sub> = ${Math.round(o.l0)} mm</b>
      </div></div>`;
  }

  document.getElementById('calcBtn').addEventListener('click',()=>{ const I=read(); const err=validate(I); if(err) return alert(err); const phi=(isFinite(I.phiUser)&&I.phiUser>0)?I.phiUser:20; const out=compute(phi,I); summary(phi,out,I); table(I,phi); details(phi,I,out); });
})();
