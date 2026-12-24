/* SAR K24 — verificação comercial opcional. Não modifica dimensionamento/bitolas.
 * A curva do sistema é amostrada pelo motor autenticado calcular_rede, com
 * todos os diâmetros travados. Interpolação de catálogo somente no intervalo.
 */
(()=>{'use strict';
const F=n=>Number.isFinite(n)?n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}):'—';
const txt=(v,max=1000)=>String(v??'').trim().slice(0,max);
const num=(v,lab,min=0,max=100000,optional=false)=>{
 let raw=String(v??'').trim();if(!raw&&optional)return null;if(/^[+-]?\d{1,3}(?:\.\d{3})+,\d+$/.test(raw))raw=raw.replace(/\./g,'');
 if(!raw||!/^[-+]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(raw))throw Error(lab+': informe número válido.');
 const n=Number(raw.replace(',','.'));if(!Number.isFinite(n)||n<min||n>max)throw Error(lab+': valor fora do intervalo.');return n;
};
const el=(tag,text,cl)=>{const a=document.createElement(tag);if(text!=null)a.textContent=text;if(cl)a.className=cl;return a;};
const field=(label,e)=>{const l=el('label',null,'sm-field');l.append(el('span',label),e);e.setAttribute('aria-label',label);return l;};
const input=(v='',type='text')=>{const e=el('input');e.type=type;e.value=v??'';if(type==='text')e.inputMode='decimal';return e;};
const btn=(t,fn)=>{const e=el('button',t,'sm-btn');e.type='button';e.addEventListener('click',fn);return e;};
const table=(headers,rows)=>{const w=el('div',null,'sm-scroll'),t=el('table',null,'sm-table'),h=el('thead'),tr=el('tr'),b=el('tbody');headers.forEach(x=>tr.append(el('th',x)));h.append(tr);rows.forEach(r=>{const tr=el('tr');r.forEach(x=>tr.append(el('td',x??'—')));b.append(tr);});t.append(h,b);w.append(t);return w;};
const metaSpec=[['fabricante','Fabricante',160],['modelo','Modelo',160],['rotacao_rpm','Rotação (rpm)'],['rotor_mm','Rotor (mm)'],['vazao_nominal_lpm','Vazão nominal (L/min)'],['altura_nominal_mca','Altura nominal (m.c.a.)'],['potencia_motor_cv','Potência nominal do motor (cv)'],['fonte','Fonte do catálogo / página',1000],['revisao_catalogo','Revisão do catálogo',160]];
const cols=[['q_lpm','Vazão (L/min)',0,1e5],['h_mca','Altura (m.c.a.)',0,1e4],['eta_pct','Rendimento (%)',0,100],['npshr_m','NPSHr (m)',0,1000],['potencia_abs_cv','Potência absorvida (cv)',0,1e5]];
function normalize(raw){
 const m={};for(const [key,lab,max] of metaSpec){m[key]=max?txt(raw[key],max):num(raw[key],lab,.000001,key==='rotacao_rpm'?30000:key==='rotor_mm'||key==='altura_nominal_mca'?10000:100000,true);}
 if(!m.fabricante||!m.modelo||!m.fonte)throw Error('Identifique fabricante, modelo e fonte documental da curva.');
 if(!Array.isArray(raw.pontos)||raw.pontos.length<3||raw.pontos.length>40)throw Error('Informe de 3 a 40 pontos de curva.');
 m.pontos=raw.pontos.map((p,i)=>Object.fromEntries(cols.map(([k,l,a,b],j)=>[k,num(p[k],l+' — linha '+(i+1),a,b,j>1)])));
 if(m.pontos[0].q_lpm!==0||m.pontos.some((p,i)=>i&&p.q_lpm<=m.pontos[i-1].q_lpm))throw Error('Vazões devem ser crescentes e começar em zero (shut-off).');
 if(m.vazao_nominal_lpm!==null&&m.vazao_nominal_lpm>m.pontos.at(-1).q_lpm)throw Error('Vazão nominal fora da curva informada.');
 return m;
}
function interp(pts,key,q){
 if(!Number.isFinite(q)||q<pts[0].q_lpm-1e-8||q>pts.at(-1).q_lpm+1e-8)return null;
 for(let i=0;i<pts.length;i++){
  const a=pts[i];if(Math.abs(a.q_lpm-q)<1e-8)return a[key];
  const b=pts[i+1];if(b&&q>a.q_lpm&&q<b.q_lpm){if(!Number.isFinite(a[key])||!Number.isFinite(b[key]))return null;return a[key]+(q-a.q_lpm)/(b.q_lpm-a.q_lpm)*(b[key]-a[key]);}
 }return null;
}
function checks(m){
 const pts=m.pontos,Q=m.vazao_nominal_lpm,H=m.altura_nominal_mca,P=m.potencia_motor_cv,h0=pts[0].h_mca;
 const hnom=Q==null?null:interp(pts,'h_mca',Q),h150=Q==null?null:interp(pts,'h_mca',1.5*Q);
 const maxP=pts.every(p=>Number.isFinite(p.potencia_abs_cv))?Math.max(...pts.map(p=>p.potencia_abs_cv)):null;
 return {h0,hnom,h150,maxP,nominal:hnom===null||H===null?null:Math.abs(hnom-H)<=Math.max(.1,.01*H),ref150:h150===null||H===null?null:h150>=.65*H,ref0:H===null?null:h0<=1.4*H,potencia:P===null||maxP===null?null:P>=maxP};
}
function pedido(r,scenario,H){
 const d=r.entrada_hidraulica,rows=new Map(r.rede_comum.map(t=>[String(t.id),t]));
 if(!d||!scenario||!Array.isArray(d.hidrantes)||!Array.isArray(d.trechos))throw Error('Resultado não contém rede multicenário compatível.');
 const active=new Set(scenario.hidrantes.map(String)),hs=d.hidrantes.filter(h=>active.has(String(h.id)));
 if(hs.length!==active.size)throw Error('Expedições do cenário não localizadas.');
 return {modo:'verificar',fonte_no:d.fonte_no,nivel_agua_m:d.nivel_agua_m,nos:d.nos.map(n=>({id:n.id,cota_m:n.cota_m})),velocidade_max_ms:d.velocidade_max_ms,pressao_max_esguicho_mca:d.pressao_max_esguicho_mca??100,altura_max_bomba_mca:d.altura_max_bomba_mca??10000,altura_disponivel_mca:H,hidrantes_ativos:hs,trechos:d.trechos.map(t=>{const row=rows.get(String(t.id));if(!row?.tubo_id)throw Error('Diâmetro não localizado: '+t.id);return {id:t.id,de:t.de,para:t.para,comprimento_m:t.comprimento_m,tubo_id:row.tubo_id,travado:true,conexoes:t.conexoes||[]};})};
}
function validarSim(r,req,res){
 const original=r.resultado_altura_governante,ref=new Map(original.trechos.map(t=>[String(t.id),t]));
 if(res?.revisao_motor!==original.revisao_motor||res?.fonte?.no!==req.fonte_no||!Number.isFinite(res.fonte.vazao_lpm)||Math.abs(res.fonte.altura_adicionada_mca-req.altura_disponivel_mca)>1e-6||!Array.isArray(res.trechos)||res.trechos.length!==req.trechos.length||!Array.isArray(res.hidrantes)||res.hidrantes.length!==req.hidrantes_ativos.length||!req.hidrantes_ativos.every(h=>res.hidrantes.some(v=>String(v.id)===String(h.id))))throw Error('Resposta do motor incompatível. Recalcule a rede.');
 for(const t of res.trechos){const a=ref.get(String(t.id));if(!a||String(a.tubo_id)!==String(t.tubo_id)||['di_mm','c','leq_m','comprimento_m'].some(k=>!Number.isFinite(t[k])||Math.abs(t[k]-a[k])>1e-7))throw Error('Biblioteca ou rede mudou durante a verificação. Recalcule.');}
 return res;
}
async function operating(r,scenario,m,api,current=()=>true,progress=()=>{}){
 const pts=m.pontos;if(pts.some((p,i)=>i&&p.h_mca>pts[i-1].h_mca+1e-8))throw Error('Curva H×Q não monotônica: ponto de operação automático indisponível; confira a curva real.');
 const samples=[],memo=new Map();let calls=0;
 async function at(q){
  if(!current())throw Error('Verificação interrompida por alteração dos dados.');
  const H=interp(pts,'h_mca',q);if(H===null)throw Error('Fora da curva.');
  let res=memo.get(H);
  if(!res){progress('Verificando cenário '+scenario.id+' — simulação '+(++calls)+'…');const req=pedido(r,scenario,H);res=validarSim(r,req,await api('calcular_rede',req));if(!current())throw Error('Verificação interrompida.');memo.set(H,res);samples.push({q:res.fonte.vazao_lpm,h:H});}
  return {q,h:H,d:res.fonte.vazao_lpm-q,res};
 }
 let a=await at(pts[0].q_lpm),b=await at(pts.at(-1).q_lpm);
 const tol=Math.max(.05,scenario.vazao_operacao_lpm*.0002);let best;
 if(Math.abs(a.d)<=tol)best=a;else if(Math.abs(b.d)<=tol)best=b;
 else if(a.d<0||b.d>0)throw Error('Não há cruzamento demonstrável no intervalo da curva fornecida; não será extrapolada.');
 else{
  for(let i=0;i<25;i++){
   const mid=await at((a.q+b.q)/2);best=mid;
   if(Math.abs(mid.d)<=tol)break;
   if(mid.d>0)a=mid;else b=mid;
  }
 }
 if(!best||Math.abs(best.d)>tol)throw Error('Interseção não convergiu dentro da tolerância.');
 // Pontos auxiliares do gráfico, sem alterar o resultado.
 for(const q of [pts.at(-1).q_lpm*.25,pts.at(-1).q_lpm*.5,pts.at(-1).q_lpm*.75])await at(q);
 const s=r.resultado_vazao_governante?.succao,sids=new Set(s?.trechos||[]),sr=best.res.trechos.filter(x=>sids.has(x.id));
 const perda=s&&sr.length===sids.size&&sr.length?sr.reduce((a,t)=>a+t.perda_distribuida_mca+t.perda_localizada_mca,0):null;
 const vSuc=perda===null?null:Math.max(...sr.map(t=>t.velocidade_ms));
 const h=best.res.hidrantes,alerts=[...(best.res.alertas||[])];
 if(vSuc!==null&&vSuc>3+1e-8)alerts.push('Velocidade na sucção positiva acima de 3 m/s nesta operação.');
 return {cenario:scenario.id,q:best.q,q_sistema:best.res.fonte.vazao_lpm,h:best.h,residuo_q:best.d,amostras:samples.sort((a,b)=>a.q-b.q||a.h-b.h),npshr:interp(pts,'npshr_m',best.q),eta:interp(pts,'eta_pct',best.q),p_abs:interp(pts,'potencia_abs_cv',best.q),perda_succao:perda,v_succao:vSuc,atende:best.res.atende_criterios_informados===true&&!alerts.length,alertas:alerts,hidrantes:h.map(x=>({id:x.id,q:x.vazao_lpm,p:x.pressao_esguicho_mca,p_valvula:x.pressao_entrada_valvula_mca}))};
}
function chart(m,op,scenario){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 760 350');svg.setAttribute('role','img');svg.setAttribute('font-family','Segoe UI, Arial, sans-serif');svg.setAttribute('aria-label','Curvas bomba e sistema, vazão e altura manométrica');svg.style.cssText='width:100%;height:auto;background:white;border:1px solid #d4e0d5;border-radius:7px;';
 const add=(tag,a,t)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(a))e.setAttribute(k,v);if(t!==undefined)e.textContent=t;svg.append(e);return e;};
 const p=m.pontos.map(x=>({q:x.q_lpm,h:x.h_mca})),s=op?.amostras||[],d={q:scenario?.vazao_operacao_lpm||0,h:scenario?.altura_operacao_mca||0};
 const xmax=Math.max(1,...p.map(x=>x.q),...s.map(x=>x.q),d.q)*1.06,ymax=Math.max(1,...p.map(x=>x.h),...s.map(x=>x.h),d.h)*1.12;
 const X=q=>65+q/xmax*665,Y=h=>290-h/ymax*240;
 add('rect',{width:760,height:350,fill:'#fff'});
 for(let i=0;i<=5;i++){const q=xmax*i/5,h=ymax*i/5,x=X(q),y=Y(h);add('line',{x1:x,x2:x,y1:50,y2:290,stroke:'#dfe9e0'});add('line',{x1:65,x2:730,y1:y,y2:y,stroke:'#dfe9e0'});add('text',{x,y:307,'text-anchor':'middle','font-size':12,fill:'#50695a'},Math.round(q));add('text',{x:55,y:y+4,'text-anchor':'end','font-size':12,fill:'#50695a'},Math.round(h));}
 add('path',{d:'M65 50V290H730',fill:'none',stroke:'#315c46','stroke-width':1.5});
 for(const [v,color] of [[p,'#176044'],[s,'#3265a0']])if(v.length){add('polyline',{points:v.map(x=>X(x.q)+','+Y(x.h)).join(' '),fill:'none',stroke:color,'stroke-width':3});for(const pt of v)add('circle',{cx:X(pt.q),cy:Y(pt.h),r:3,fill:color});}
 if(d.q>0)add('circle',{cx:X(d.q),cy:Y(d.h),r:6,fill:'#fff',stroke:'#b77922','stroke-width':2.5});
 if(op)add('circle',{cx:X(op.q),cy:Y(op.h),r:7,fill:'#b92e32',stroke:'white','stroke-width':2});
 add('text',{x:15,y:30,'font-size':13,fill:'#164b38'},'H (m.c.a.)');add('text',{x:730,y:329,'text-anchor':'end','font-size':13,fill:'#164b38'},'Q (L/min)');
 const labels=[['#176044','Bomba'],['#3265a0','Sistema (amostras)'],['#b77922','Demanda hidráulica'],['#b92e32','Operação']];
 let x=85;for(const [c,l] of labels){add('circle',{cx:x,cy:22,r:4,fill:c});add('text',{x:x+9,y:26,'font-size':12,fill:'#264836'},l);x+=l.length*6.5+24;}
 return svg;
}
let active=null;
function mount(host,ctx){
 const r=ctx.r;if(!r?.analise_exaustiva_concluida||!r.entrada_hidraulica)return;
 const carry=ctx.basis&&active?.basis===ctx.basis&&!ctx.historico?active.rawData():null;const box=el('section',null,'sm-box');box.id='sar-k24-bomba-comercial';
 box.append(el('h3','Seleção comercial — curva da bomba'),el('p','Opcional. A verificação comercial não muda bitolas nem os cenários de dimensionamento. Informe somente pontos documentados.','sm-note'));
 const catalog=el('select');catalog.append(new Option('— Consultar catálogo SAR —',''));catalog.style.cssText='width:100%;min-height:35px;';const status=el('p','','sm-note');status.setAttribute('role','status');
 const f={},grid=el('div',null,'sm-grid');for(const [k,label,max] of metaSpec){const inp=input();if(max){inp.inputMode='text';inp.maxLength=max;}f[k]=inp;grid.append(field(label,inp));}
 const wrap=el('div',null,'sm-scroll'),tbl=el('table',null,'sm-table'),th=el('thead'),tr=el('tr'),body=el('tbody');cols.forEach(c=>tr.append(el('th',c[1])));tr.append(el('th',''));th.append(tr);tbl.append(th,body);wrap.append(tbl);
 let rows=[],revision=0,applied=null,op=null,selectedCatalog=null;const analysis=el('div'),scenario=el('select');for(const c of r.cenarios)scenario.append(new Option(c.id+' · '+c.hidrantes.join(' + '),c.id));scenario.value=r.cenario_altura_governante;
 function invalidate(){revision++;applied=null;op=null;analysis.replaceChildren(el('p','Curva alterada. Aplique e verifique novamente.','sm-note'));}
 function rowData(p={}){
  if(rows.length>=40)return;
  const tr=el('tr'),raw={};for(const [k,label] of cols){const td=el('td'),e=input(p[k]??'');e.setAttribute('aria-label',label);e.style.cssText='width:100%;min-width:90px;padding:6px;border:1px solid #cbded0;border-radius:4px';raw[k]=e;td.append(e);tr.append(td);}
  const t=el('td'),remove=btn('×',()=>{rows=rows.filter(x=>x.tr!==tr);tr.remove();invalidate();});remove.setAttribute('aria-label','Remover ponto');t.append(remove);tr.append(t);rows.push({tr,raw});body.append(tr);
 }
 function rawData(){return {...Object.fromEntries(Object.entries(f).map(([k,e])=>[k,e.value])),pontos:rows.map(x=>Object.fromEntries(Object.entries(x.raw).map(([k,e])=>[k,e.value]))),catalogo_id:selectedCatalog,cenario:scenario.value};}
 function load(raw){for(const [k,e] of Object.entries(f))e.value=String(raw?.[k]??'').slice(0,1000);rows=[];body.replaceChildren();for(const p of (Array.isArray(raw?.pontos)?raw.pontos:[]).slice(0,40))rowData(p);if(!rows.length)for(let i=0;i<3;i++)rowData(i?{}:{q_lpm:0});selectedCatalog=raw?.catalogo_id??null;if(r.cenarios.some(c=>c.id===raw?.cenario))scenario.value=raw.cenario;invalidate();}
 function refStatus(x){return x===null?'Não verificado':x?'Atende à comparação':'Não atende';}
 function npshAt(o){
  const pv=ctx.pumpValues();if(o.perda_succao===null)return null;
  try{const a=num(pv.alt,'Altitude',-500,5000),T=num(pv.temp,'Temperatura',0,60),zn=num(pv.level,'Nível',-10000,10000),zb=num(pv.axis,'Eixo',-10000,10000),m=num(pv.margin,'Margem',0,100);
   // Cotas precisam corresponder ao resultado físico antes de utilizar as perdas simuladas.
   const v=r.resultado_vazao_governante?.succao;
   if(!v||Math.abs(zn-v.nivel_agua_m)>1e-7||Math.abs(zb-v.cota_bomba_m)>1e-7)return null;
   const d=101325*Math.pow(1-2.25577e-5*a,5.25588)/9806.65+(zn-zb)-610.78*Math.exp(17.2694*T/(T+237.29))/9806.65-o.perda_succao;
   return {d,m,limite:d-m,req:o.npshr,atende:o.npshr===null?null:d>=o.npshr+m};
  }catch(_){return null;}
 }
 function summary(m,o){
  const c=checks(m),sc=r.cenarios.find(x=>x.id===scenario.value),qproj=r.cenarios.find(c=>c.id===r.cenario_vazao_governante)?.vazao_operacao_lpm,hproj=r.altura_dimensionamento_mca??r.altura_comum_mca,hdisp=interp(m.pontos,'h_mca',qproj);
  analysis.replaceChildren(chart(m,o,sc),table(['Verificação de catálogo','Valor','Situação'],[
   ['Altura da curva na vazão de projeto ('+F(qproj)+' L/min)',F(hdisp)+' m.c.a. · projeto '+F(hproj)+' m.c.a.',refStatus(hdisp===null?null:hdisp>=hproj)],['Shut-off H(Q=0)',F(c.h0)+' m.c.a.',refStatus(c.ref0)],['H no ponto nominal',F(c.hnom)+' m.c.a.',refStatus(c.nominal)],['H a 150% Q nominal',F(c.h150)+' m.c.a.',refStatus(c.ref150)],['Maior potência absorvida nos pontos',F(c.maxP)+' cv',refStatus(c.potencia)]
  ]),el('p','Comparações de referência (65% e 140% da altura nominal, conforme quadro existente). Confirmar toda a faixa aplicável, curva certificada e potência máxima absorvida.','sm-note'));
  if(o){
   const n=npshAt(o);
   analysis.append(el('h4','Ponto de operação simulado — '+o.cenario),table(['Parâmetro','Resultado'],[['Vazão da bomba',F(o.q)+' L/min'],['Vazão da rede',F(o.q_sistema)+' L/min'],['Altura manométrica',F(o.h)+' m.c.a.'],['Resíduo de vazão',F(o.residuo_q)+' L/min'],['Rendimento',F(o.eta)+' %'],['Potência absorvida',F(o.p_abs)+' cv'],['NPSHr na operação',F(o.npshr)+' m'],['Perda na sucção',F(o.perda_succao)+' m'],['NPSHd na operação',n?F(n.d)+' m':'Não verificado'],['NPSHr máximo com margem',n?F(Math.floor(n.limite*100)/100)+' m':'Não verificado'],['Comparação NPSH',n?refStatus(n.atende):'Não verificado'],['Velocidade máxima de sucção',F(o.v_succao)+' m/s']]),table(['Expedição','Vazão (L/min)','P esguicho (m.c.a.)'],o.hidrantes.map(h=>[h.id,F(h.q),F(h.p)])),el('p',o.atende?'O cenário simulado atende aos critérios hidráulicos verificados. Não constitui seleção ou aprovação comercial.':'O cenário simulado não atende a todos os critérios verificados: '+o.alertas.join('; '),o.atende?'sm-note':'sm-err'));
   if(n&&n.atende===false)analysis.append(el('p','NPSH insuficiente para a margem adotada.','sm-err'));
  }else analysis.append(el('p','Ponto de operação ainda não simulado. Selecione o cenário e verifique.','sm-note'));
 }
 const apply=btn('Aplicar curva',()=>{try{const m=normalize(rawData());applied=m;op=null;revision++;ctx.sync(m,checks(m));summary(m,null);status.textContent='Curva aplicada como referência comercial.';}catch(e){status.textContent=e.message;}});
 const verify=btn('Verificar ponto de operação',async()=>{
  try{if(!applied)throw Error('Aplique a curva primeiro.');const m=applied,seq=++revision;op=null;summary(m,null);verify.disabled=true;apply.disabled=true;const s=r.cenarios.find(x=>x.id===scenario.value);
   if(ctx.historico)throw Error('Recalcule o estudo histórico antes de verificar a curva.');
   const result=await operating(r,s,m,ctx.api,()=>active?.box===box&&seq===revision&&ctx.current(),v=>status.textContent=v);
   if(active?.box!==box||seq!==revision||!ctx.current())return;op=result;status.textContent='Simulação concluída para '+s.id+'.';summary(m,op);
  }catch(e){status.textContent=e.message;}finally{verify.disabled=false;apply.disabled=false;}
 });
 box.append(field('Curva oficial cadastrada',catalog),btn('Consultar catálogo SAR',async()=>{
  try{status.textContent='Consultando catálogo de bombas…';const get=window.SARHidrantesConfiguracoes?.clienteCadastro;if(!get)throw Error('Cliente SAR indisponível.');const sb=await get(),auth=await sb.auth.getSession();if(!auth?.data?.session?.access_token)throw Error('Sessão indisponível.');let items=[];for(let i=0;i<1000;i+=100){const {data,error}=await sb.from('sareng_bombas_incendio').select('id,fabricante,modelo,rotacao_rpm,rotor_mm,vazao_nominal_lpm,altura_nominal_mca,potencia_motor_cv,fonte,revisao_catalogo,pontos').eq('ativo',true).order('fabricante').order('modelo').order('id').range(i,i+99);if(error)throw Error('Catálogo indisponível. Use preenchimento manual.');items.push(...(data||[]));if(!data||data.length<100)break;}catalog.replaceChildren(new Option('— Selecionar ou preencher manualmente —',''));for(const v of items){const o=new Option(v.fabricante+' · '+v.modelo+' · '+v.rotacao_rpm+' rpm · rotor '+v.rotor_mm+' mm',v.id);o._bomba=v;catalog.append(o);}status.textContent=items.length?items.length+' curvas publicadas.'+(items.length===1000?' Lista limitada a 1.000.':''):'Catálogo ainda não possui curvas publicadas. Preencha manualmente.';}catch(e){status.textContent=e.message;}
 }),grid,el('h4','Pontos reais da curva (Q crescente, inicie em Q=0)'),wrap,btn('Adicionar ponto',()=>{rowData();invalidate();}),el('p','Rendimento, NPSHr e potência absorvida podem ficar em branco quando não constarem no catálogo. Não há extrapolação.','sm-note'),apply,field('Cenário para verificação',scenario),verify,status,analysis);
 catalog.addEventListener('change',()=>{const v=catalog.selectedOptions[0]?._bomba;if(v){load({...v,catalogo_id:v.id});status.textContent='Curva carregada; confira e clique em Aplicar curva.';}});
 box.addEventListener('input',e=>{if(e.target===scenario){op=null;revision++;if(applied)summary(applied,null);return;}if(e.target===catalog)return;selectedCatalog=null;invalidate();});
 // Se parâmetros ambientais mudarem, o NPSH do ponto comercial é atualizado sem refazer o motor.
 host.addEventListener('input',e=>{if(box.isConnected&&applied&&op&&['alt','temp','level','axis','margin'].includes(e.target.dataset?.pumpKey))summary(applied,op);});
 host.append(box);active={box,basis:ctx.basis,rawData,load,get:()=>({dados:rawData(),curva:applied,operacao:op,npsh:op?npshAt(op):null}),restore:v=>{load(v?.dados||v);if(v?.curva){try{applied=normalize(rawData());summary(applied,null);status.textContent='Curva recuperada do estudo histórico. Recalcule e verifique novamente o ponto de operação.';}catch(e){status.textContent=e.message;}}}};load(carry);
}
window.SARHidrantesBombasK24=Object.freeze({mount,coletar:()=>active?.box?.isConnected?active.get():null,restaurar:v=>active?.restore(v),relatorio:()=>active?.box?.isConnected?active.get():null,_test:{normalize,interp,checks,pedido,validarSim,operating}});
})();
