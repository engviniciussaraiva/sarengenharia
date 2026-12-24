/* SAR — Integração hidráulica REV01. Somente este módulo, sem alterar geometria.
   Backend existente HW-V1. Reutiliza cliente autenticado da Aba 03. */
(()=>{'use strict';
const aba=document.getElementById('aba4'),mem=document.querySelector('#aba5');
if(!aba||!mem)return;
const create=(tag,txt,cl)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cl)e.className=cl;return e;};
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
// Não substituir famílias explicitamente escolhidas pelo projetista na Aba 04.
const familiaPermitida=(trecho,key)=>{if(!trecho?.material&&!trecho?.serie&&!trecho?.norma_tubo)return true;const [mat,norma,serie]=JSON.parse(key);return (!trecho.material||norm(mat)===norm(trecho.material)||norm(trecho.material)==='aco carbono preto'&&norm(mat)==='aco carbono'||norm(trecho.material)==='aco carbono galvanizado'&&norm(mat)==='aco galvanizado')&&(!trecho.norma_tubo||norm(norma)===norm(trecho.norma_tubo))&&(!trecho.serie||norm(serie)===norm(trecho.serie));};

function familiaTrecho(t,key,groups){
 const allowed=[...groups.keys()].filter(k=>familiaPermitida(t,k));
 if(allowed.includes(key))return key;
 if(allowed.length===1)return allowed[0];
 throw Error(t.id+': selecione material, norma e série completos em Material em lote.');
}
const fmt=n=>Number(n).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
// Somente apresentação: altura de projeto e potência conservadoras retornadas pelo Railway.
const alturaProjeto=r=>r.altura_dimensionamento_mca??r.altura_comum_mca;
const alturaFonteProjeto=f=>f.altura_dimensionamento_mca??f.altura_adicionada_mca;
const potenciaProjeto=c=>c.potencia_dimensionamento_cv??c.potencia_eixo_teorica_cv;
const numeric=(v,label,min=0,max=100000)=>{let s=String(v??'').trim().replace(/\s/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');const n=Number(s);if(!s||!Number.isFinite(n)||n<min||n>max)throw Error(label+': informe valor entre '+min+' e '+max+'.');return n;};
const input=(v='',placeholder='')=>{const e=create('input');e.type='text';e.inputMode='decimal';e.value=v??'';e.placeholder=placeholder;return e;};
const select=(items,placeholder='— Selecionar —')=>{const s=create('select');s.append(new Option(placeholder,''));for(const [v,l] of items)s.append(new Option(l,String(v)));return s;};
const button=(txt,fn)=>{const b=create('button',txt,'sm-btn');b.type='button';b.addEventListener('click',fn);return b;};
const field=(label,e)=>{const l=create('label',null,'sm-field');e.setAttribute('aria-label',label);l.append(create('span',label),e);return l;};
const box=(title)=>{const e=create('section',null,'sm-box');e.append(create('h3',title));return e;};
const grid=()=>create('div',null,'sm-grid');
const row=(...els)=>{const r=grid();r.append(...els);return r;};
const api=(op,d)=>{const fn=window.SARHidrantesConfiguracoes?.solicitarMotor;if(!fn)throw Error('Integração da Aba 03 indisponível. Atualize a página.');return fn(op,d);};
const readGraph=()=>window.SARHidrantesRede?.coletar?.();
// Desconsidera metadados de salvamento e posição XY, que não alteram o cálculo.
function signature(){const g=readGraph();return JSON.stringify([g?.nodes?.map(({x,y,...n})=>n),g?.segments,g?.equipment,window.SARHidrantesConfiguracoes?.listarParaRede?.(),window.SARHidrantesConfiguracoes?.coletar?.()]);}
const style=create('style');style.textContent=`#sar-motor-bar{display:flex;gap:12px;align-items:center;flex-wrap:wrap;background:#edf6ef;padding:10px 14px;margin-bottom:8px;border:1px solid #cbded0;border-radius:8px} .sm-btn{border:0;border-radius:6px;padding:10px 15px;background:#14553b;color:white;font-weight:700;cursor:pointer} .sm-btn:disabled{opacity:.55;cursor:wait} #sar-motor-dialog{font-family:'Segoe UI',Arial,sans-serif;width:min(1220px,96vw);max-height:90vh;padding:0;border:1px solid #95b4a0;border-radius:12px;color:#173b2c;background:#f4f7f3;box-shadow:0 18px 70px #0005} #sar-motor-dialog::backdrop{background:#08291e99} .sm-head{position:sticky;top:0;z-index:2;background:#103f2d;color:white;padding:13px 20px;display:flex;align-items:center;justify-content:space-between;gap:15px}.sm-head h2{margin:0;font-size:20px;color:white}.sm-content{padding:16px 20px}.sm-box{background:white;border:1px solid #d4e0d5;border-radius:8px;padding:13px;margin:0 0 13px}.sm-box h3{margin:0 0 10px;color:#175338}.sm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:9px;align-items:end}.sm-field{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:600;min-width:0}.sm-field select,.sm-field input{width:100%;min-width:0;height:35px;padding:5px;border:1px solid #b9cdbd;border-radius:5px;background:white;color:#18362a}.sm-field input[type=checkbox]{width:auto;height:auto;align-self:flex-start}.sm-line{border-top:1px solid #e0e9e0;padding:10px 0}.sm-note{font-size:13px;color:#50695a;margin:5px 0 10px}.sm-warn{color:#a14a12;background:#fff4df;padding:10px;border-radius:5px}.sm-ok{color:#125638;background:#e2f2de;padding:10px;border-radius:5px}.sm-err{color:#9c2525;background:#fce5e3;padding:10px;border-radius:5px}.sm-scroll{overflow-x:auto}.sm-table{width:100%;border-collapse:collapse;font-size:13px}.sm-table th,.sm-table td{padding:8px;border-bottom:1px solid #dbe6db;text-align:left;white-space:nowrap}.sm-table th{background:#e6f0e6}.sm-kpi{padding:12px;border-radius:7px;background:#e4f1e5;font-weight:700}.sm-kpi strong{display:block;font-size:25px;margin-top:6px}.sm-actions{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0}.sm-muted{background:#637c6a}.sm-status{white-space:pre-wrap;overflow-wrap:anywhere}.sm-check{display:flex;gap:8px;align-items:center;font-size:13px;margin:8px 0}.sm-check input{width:auto;min-width:0}.sm-rowtitle{font-weight:700;color:#174e37;margin:0 0 6px}.sm-field select:disabled,.sm-field input:disabled{opacity:.6}.sm-pump-kpis{grid-template-columns:repeat(auto-fit,minmax(155px,1fr));align-items:stretch}.sm-pump-kpis .sm-kpi{display:flex;flex-direction:column;align-items:center;text-align:center;justify-content:center;padding:10px 7px;min-height:120px;min-width:0;box-sizing:border-box}.sm-pump-kpis .sm-kpi-title{font-size:13px;line-height:1.25;margin-bottom:6px}.sm-pump-kpis .sm-kpi strong{font-size:clamp(15px,1.45vw,19px);line-height:1.3;margin:2px 0;white-space:nowrap}.sm-pump-kpis .sm-kpi small{font-size:10px;font-weight:600}`;document.head.append(style);
const bar=create('div',null);bar.id='sar-motor-bar';const badge=create('span','Motor HW-V3A · cálculo rápido · rede ramificada');const open=button('▶ CALCULAR REDE',()=>abrir());bar.append(open,badge);aba.prepend(bar);
const dlg=create('dialog');dlg.id='sar-motor-dialog';const header=create('div',null,'sm-head');const printBtn=button('Imprimir PDF',imprimirResultado);const headActions=create('div',null,'sm-actions');headActions.append(printBtn,button('Fechar ×',()=>dlg.close()));header.append(create('h2','SAR | Cálculo hidráulico da rede'),headActions);const content=create('div',null,'sm-content');dlg.append(header,content);document.body.append(dlg);
let last=null, busy=false, epoch=0;
const k24Exports=window.SARHidrantesEntregaveisK24;
const exportHeader=k24Exports?.menu?.(()=>exportContext(),{error:msg=>alert(msg)});
if(exportHeader){exportHeader.hidden=true;exportHeader.style.display='none';headActions.prepend(exportHeader);}
function exportMode(on){if(exportHeader){exportHeader.hidden=!on;exportHeader.style.display=on?'inline-block':'none';}printBtn.hidden=Boolean(exportHeader&&on);}
function exportContext(){
 stale();if(!last?.r?.analise_exaustiva_concluida||!last.r.entrada_hidraulica||!last.cat)return null;
 const {r,cat,payload}=last,g=readGraph(),criteria=payload.criterios||{},ref=window.SARHidrantesReferencia?.coletar?.()||{},pump=pumpValues();
 const cs=(payload.configuracoes||[]),configs=window.SARHidrantesConfiguracoes?.listarParaRede?.()||[];
 const configRows=cs.map(c=>{const x=configs.find(a=>String(a.id)===String(c.id));return [x?.nome||c.id,[c.tipo,c.norma].filter(Boolean).join(' · '),c.vazao??x?.vazao??'—',c.pressao??x?.pressao??'—',x?.data?.volume??'—'];});
 const plans=[dadosPrancha(r.resultado_altura_governante,r.entrada_hidraulica,cat,r.cenario_altura_governante+' — altura governante',r.ramais_potenciais?.[r.cenario_altura_governante],criteria)];
 if(r.cenario_vazao_governante!==r.cenario_altura_governante)plans.push(dadosPrancha(r.resultado_vazao_governante,r.entrada_hidraulica,cat,r.cenario_vazao_governante+' — vazão governante',r.ramais_potenciais?.[r.cenario_vazao_governante],criteria));
 plans.forEach((d,i)=>d.titulo='Planilha '+String(i+1).padStart(2,'0')+' · '+d.titulo);
 const labels={qn:'Vazão nominal da bomba (L/min)',hn:'Altura nominal (m.c.a.)',h150:'Altura a 150% Qn (m.c.a.)',shutoff:'Shut-off (m.c.a.)',alt:'Altitude (m)',temp:'Temperatura (°C)',level:'Nível mínimo da água (m)',axis:'Cota do eixo da bomba (m)',loss:'Perda de sucção informada (m)',npshr:'NPSHr de catálogo (m)',margin:'Margem NPSH (m)',jockey_q:'Vazão Jockey (L/min)',jockey_eta:'Rendimento Jockey (%)',jockey_liga:'Partida Jockey (m.c.a.)',jockey_desliga:'Desligamento Jockey (m.c.a.)',principal_liga:'Partida principal (m.c.a.)'};
 const q=r.cenarios.find(c=>c.id===r.cenario_vazao_governante),v=r.resultado_vazao_governante?.succao;
 const pumpRows=[['Vazão de projeto (L/min)',q?.vazao_operacao_lpm],['Altura manométrica de projeto (m.c.a.)',alturaProjeto(r)],['Potência de eixo de projeto (cv)',potenciaProjeto(q||{})],['Rendimento adotado (%)',criteria.rendimento_bomba_pct]];
 if(v)pumpRows.push(['Perda calculada de sucção (m)',v.perda_total_mca],['Pressão estimada na entrada (m.c.a.)',v.pressao_entrada_bomba_mca],['Pressão estimada na saída (m.c.a.)',v.pressao_saida_bomba_mca]);
 for(const [k,x] of Object.entries(pump))if(labels[k])pumpRows.push([labels[k],x||'Não informado']);
 const ids=new Set((g?.nodes||[]).filter(n=>n.type==='H').map(n=>String(n.configId))),conf=configs.filter(x=>ids.has(String(x.id)));
 const min=conf.length===1&&!conf[0].data?.reserva_pendente&&Number(conf[0].data?.volume)>0?Number(conf[0].data.volume):null,ad=(g?.equipment||[]).find(x=>x.tipo==='rti')?.rti_config?.volume_efetivo_l;
 return {r,cat,g,criteria,ref,pump,pumpRows,pumpHost,commercial:window.SARHidrantesBombasK24?.relatorio?.(),historico:!!last.historico,edificacoes:window.SARHidrantesEdificacoes?.coletar?.()?.edificacoes||[],configRows,plans,planHeaders:headersPrancha,performanceHeaders:headersDesempenho,rtiMin:min===null?'Não determinada na configuração':fmt(min)+' L',rtiAdotada:Number.isFinite(ad)?fmt(ad)+' L':'Não informada',rtiStatus:min!==null&&Number.isFinite(ad)?(ad>=min?'Atende à capacidade mínima calculada':'Não atende à capacidade mínima calculada'):'Não verificado',exportPlanDXF:(i=null)=>exportDXF(i===null?plans:[plans[i]])};
}
const painelMemorial=document.querySelector('#aba7 .bloco');
function renderMemorialK24(){
 if(!painelMemorial||!k24Exports)return;const ctx=exportContext();painelMemorial.replaceChildren();
 if(!ctx){painelMemorial.append(create('p','Calcule a rede para disponibilizar o memorial e os arquivos.','sm-note'));return;}
 const x=box('Entregáveis técnicos SAR');x.append(k24Exports.menu(()=>exportContext(),{error:msg=>alert(msg)}),create('p',ctx.historico?'Resultado histórico — recalcule para validar antes do uso.':'Memorial, planilhas, isométrico e quantitativos da rede calculada.','sm-note'));
 try{const b=k24Exports.materials(ctx.g,ctx.r,ctx.cat,ctx.criteria,ctx.pump,ctx.commercial);x.append(create('h3','Lista de materiais'),table(k24Exports.matHeaders,k24Exports.matRows(b)));for(const a of b.pending)x.append(create('p',a,'sm-warn'));}catch(e){x.append(create('p',e.message,'sm-warn'));}
 painelMemorial.append(x);
}
document.querySelector('[data-tab="aba7"]')?.addEventListener('click',renderMemorialK24);
 function imprimirResultado(){
  stale();if(!last){window.SARCabecalhoModulo?.avisar('Calcule a rede antes de imprimir.',true);return;}
  const w=window.open('','_blank');if(!w){alert('Permita a abertura de janelas para imprimir o relatório.');return;}
  w.opener=null;const d=w.document;d.title='SAR — Memória de cálculo hidráulico';
  const css=d.createElement('style');css.textContent='@page{size:A4 landscape;margin:10mm}body{font:11px Arial,sans-serif;color:#172f25}h1{font-size:18px;color:#103f2d;border-bottom:2px solid #6a9a35}h3{font-size:13px;margin:14px 0 5px}p{margin:5px 0}.sm-grid{display:flex;gap:14px;flex-wrap:wrap}.sm-kpi{padding:6px;background:#edf6ef}.sm-kpi strong{display:block}table{border-collapse:collapse;width:100%;font-size:8.5px;margin-bottom:8px}th,td{border:1px solid #8eaa96;padding:3px;white-space:normal;overflow-wrap:anywhere}th{background:#e6f0e6}thead{display:table-header-group}tr{break-inside:avoid}button{display:none!important}.sm-warn,.sm-err{font-weight:bold}.sm-scroll{overflow:visible}';d.head.append(css);
  const title=d.createElement('h1');title.textContent='SAR Engenharia — Memória de cálculo hidráulico';d.body.append(title);
  const ref=window.SARHidrantesReferencia?.coletar?.()||{};const line=d.createElement('p');line.textContent=[ref.cliente,ref.obra,ref.referencia,ref.rt,ref.crea].filter(Boolean).join(' · ');d.body.append(line);
  const copy=d.importNode(resultHost,true);copy.querySelectorAll('button').forEach(e=>e.remove());copy.querySelectorAll('details').forEach(e=>e.open=true);d.body.append(copy);
  w.focus();w.print();
 }

const resultHost=create('div');mem.append(resultHost);
let formRevision=0;
content.addEventListener('input',()=>{formRevision++;if(last)clearResult();content.querySelectorAll('[data-sm-output]').forEach(e=>e.replaceChildren());content.querySelectorAll('.sm-status.sm-ok').forEach(e=>{e.className='sm-status';e.textContent='Critérios alterados. Calcule novamente.';});});
const originalTable=mem.querySelector('table');
function clearResult(){last=null;exportMode(false);if(painelMemorial)painelMemorial.replaceChildren(create('p','Calcule a rede para disponibilizar o memorial e os arquivos.','sm-note'));paintCalculated([]);pumpHost?.replaceChildren();resultHost.replaceChildren();if(originalTable)originalTable.hidden=false;badge.textContent='Motor HW-V3A · cálculo rápido · rede ramificada';}
function stale(){if(!last)return;const changed=last.historico?last.basis!==studyBasis():last.sig!==signature()||(last.r?.versao==='HIDRANTES-REDE-HW-V3A'&&quickSaved?.key!==quickSignature());if(changed){clearResult();badge.textContent='Rede/configuração alterada · recalcule';}}
function stable(v){if(Array.isArray(v))return v.map(stable);if(v&&typeof v==='object')return Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])]));return v;}
function studyBasis(){const g=readGraph();const c=window.SARHidrantesConfiguracoes?.coletar?.();return JSON.stringify(stable({uf:window.SARHidrantesReferencia?.coletar?.()?.estado,edificacoes:window.SARHidrantesEdificacoes?.coletar?.()?.edificacoes||[],config:c?{...c,automaticas:[...c.automaticas].sort((a,b)=>a.id.localeCompare(b.id)),personalizadas:[...c.personalizadas].sort((a,b)=>a.id.localeCompare(b.id))}:null,rede:g?{nodes:g.nodes,segments:g.segments,equipment:g.equipment}:null}));}
function pumpValues(){return Object.fromEntries([...pumpHost?.querySelectorAll('[data-pump-key]')||[]].map(e=>[e.dataset.pumpKey,e.value]));}
function restorePumpValues(values){for(const e of pumpHost?.querySelectorAll('[data-pump-key]')||[]){const v=values?.[e.dataset.pumpKey];if(typeof v==='string'&&v.length<=100){e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));}}}
function snapshot(){stale();if(!last?.r?.entrada_hidraulica||!last.cat)return null;return structuredClone({schema:'sar.hidrantes.resultado-salvo',versao:1,basis:studyBasis(),salvo_em:last.salvo_em||new Date().toISOString(),r:last.r,payload:last.payload,cat:last.cat,bomba:pumpValues(),bomba_comercial:window.SARHidrantesBombasK24?.coletar?.()||null});}
function restoreSnapshot(v){if(!v)return;try{if(v.schema!=='sar.hidrantes.resultado-salvo'||v.versao!==1||v.basis!==studyBasis()||!v.r?.analise_exaustiva_concluida||!Array.isArray(v.r.rede_comum)||!Array.isArray(v.cat?.tubos)||!Array.isArray(v.cat?.perdas)||!v.payload?.criterios)throw Error('Resultado salvo não corresponde aos dados do estudo.');clearResult();last={sig:signature(),basis:v.basis,historico:true,salvo_em:v.salvo_em,r:v.r,payload:v.payload,cat:v.cat};renderSaved(v.r,v.payload,v.cat);restorePumpValues(v.bomba);if(v.bomba_comercial)window.SARHidrantesBombasK24?.restaurar?.(v.bomba_comercial);badge.textContent='Resultado salvo · recalcule para validar dados atuais';}catch(e){clearResult();window.SARCabecalhoModulo?.avisar('Resultado anterior não restaurado: '+e.message,true);}}
function renderSaved(r,payload,cat){if(originalTable)originalTable.hidden=true;showMulti(resultHost,r,payload);renderAutoAudit(resultHost,r);renderPranchas(resultHost,r,cat,payload.criterios);resultHost.prepend(create('p','Resultado histórico recuperado do JSON. Não foi recalculado nem validado com a biblioteca atual. Recalcule antes de utilizar em projeto.','sm-warn'));showPump(r,payload.criterios,cat);pumpHost?.prepend(create('p','Resultado histórico — confirme com novo cálculo.','sm-warn'));paintCalculated(r.rede_comum,cat,r.conexoes_automaticas);}

// Invalidar inclusive se o estudo for aberto ou alterado por outra aba.
setInterval(stale,700);
const tabMem=document.querySelector('[data-tab="aba5"]');tabMem?.addEventListener('click',stale);
function table(headers,rows){const wrap=create('div',null,'sm-scroll'),t=create('table',null,'sm-table'),h=create('thead'),hr=create('tr');headers.forEach(x=>hr.append(create('th',x)));h.append(hr);const b=create('tbody');for(const r of rows){const tr=create('tr');r.forEach(x=>tr.append(create('td',x??'—')));b.append(tr);}t.append(h,b);wrap.append(t);return wrap;}
function showResult(host,r,payload){host.replaceChildren();const x=box('Resultado · '+(r.modo==='dimensionar'?'Dimensionamento':'Verificação'));const k=grid();for(const [name,value] of [['Vazão total',fmt(r.fonte.vazao_lpm)+' L/min'],[Number.isFinite(r.fonte.altura_dimensionamento_mca)?'Altura manométrica de projeto':'Altura adicionada na fonte',fmt(alturaFonteProjeto(r.fonte))+' m.c.a.'],['Hidrante(s) com menor margem de vazão',r.hidrantes_limitantes_do_cenario.join(', ')]]){const card=create('div',name,'sm-kpi');card.append(create('strong',value));k.append(card);}x.append(k,create('p',r.atende_criterios_informados?(r.alcance_verificado_automaticamente===false?'ATENDE aos critérios hidráulicos verificados neste cenário.':'ATENDE aos critérios informados neste cenário.'):(r.alcance_verificado_automaticamente===false?'NÃO ATENDE aos critérios hidráulicos verificados neste cenário.':'NÃO ATENDE aos critérios informados neste cenário.'),r.atende_criterios_informados?'sm-ok':'sm-err'),create('p','Resultado hidráulico preliminar; não constitui aprovação normativa nem seleção de bomba.','sm-warn'));
for(const a of r.alertas||[])x.append(create('p',a,'sm-err'));
x.append(create('h3','Trechos dimensionados / verificados'),table(['Trecho','Fluxo','Bitola / DN','DI (mm)','Vazão (L/min)','V (m/s)','L (m)','Leq (m)','Perda dist. (m.c.a.)','Perda loc. (m.c.a.)','P início (m.c.a.)','P fim (m.c.a.)','ΔP início − fim (m.c.a.)'],r.trechos.map(t=>[t.id,t.de_fluxo+' → '+t.para_fluxo,t.dn_pol+'" / DN '+t.dn_mm,fmt(t.di_mm),fmt(t.vazao_lpm),fmt(t.velocidade_ms),fmt(t.comprimento_m),fmt(t.leq_m),fmt(t.perda_distribuida_mca),fmt(t.perda_localizada_mca),fmt(t.pressao_origem_fisica_mca??t.pressao_origem_mca),fmt(t.pressao_destino_fisica_mca??t.pressao_destino_mca),fmt((t.pressao_origem_fisica_mca??t.pressao_origem_mca)-(t.pressao_destino_fisica_mca??t.pressao_destino_mca))])),create('h3','Hidrantes ativos'),table(['Hidrante','Vazão (L/min)','Mín. efetiva','P entrada válvula','P saída válvula','Perda válvula','Perda mangueira','P esguicho','K (L/min/√mca)','Alcance (m)','Verificação de alcance'],r.hidrantes.map(h=>[h.id,fmt(h.vazao_lpm),fmt(h.vazao_min_efetiva_lpm),fmt(h.pressao_entrada_valvula_mca),fmt(h.pressao_saida_valvula_mca),fmt(h.perda_valvula_mca),fmt(h.perda_mangueira_mca),fmt(h.pressao_esguicho_mca),h.k_lmin_mca==null?'—':fmt(h.k_lmin_mca)+(h.k_tipo==='efetivo no ponto'?' *':''),h.alcance_m==null?'—':fmt(h.alcance_m),h.status_alcance||'Não comprovado'])),create('p','* K efetivo no ponto de operação (curva), não constante do fabricante.','sm-note'),create('h3','Nós — cota e pressão'),table(['Nó','Cota (m)','Pressão (m.c.a.)'],r.nos.map(n=>[n.id,fmt(n.cota_m),fmt(n.pressao_fisica_mca??n.pressao_mca)])));
const details=create('details');details.append(create('summary','Premissas e limitações do motor'));for(const p of r.premissas||[])details.append(create('p',p,'sm-note'));x.append(details);x.append(button('Baixar cálculo JSON',()=>{stale();if(!last)return;const blob=new Blob([JSON.stringify({formato:last.r.analise_exaustiva_concluida?'sar.hidrantes.calculo-hw-v2a':'sar.hidrantes.calculo-hw-v1',entrada:payload,resultado:last.r},null,2)],{type:'application/json'});const u=URL.createObjectURL(blob),a=create('a');a.href=u;a.download='SAR_Hidrantes_Calculo.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);}));host.append(x);}
function showMulti(host,r,payload){host.replaceChildren();const summary=box('Análise automática · '+r.quantidade_cenarios+' cenários · '+r.jatos_simultaneos+' jatos');if(r.equacao_hazen_williams)summary.append(create('p','Hazen-Williams: '+r.equacao_hazen_williams,'sm-note'));if(r.limites_pressao)summary.append(create('p','Limites de projeto: esguicho ≤ '+fmt(r.limites_pressao.esguicho_mca)+' m.c.a. (ou menor limite de catálogo) · bomba ideal ≤ '+fmt(r.limites_pressao.bomba_mca)+' m.c.a.','sm-note'));summary.append(create('p',r.atende_criterios_informados?(r.alcance_verificado_automaticamente===false?'Todos os cenários atendem aos critérios hidráulicos verificados.':'Todos os cenários atendem aos critérios informados.'):(r.alcance_verificado_automaticamente===false?'Há cenários que não atendem aos critérios hidráulicos verificados.':'Há cenários que não atendem aos critérios informados.'),r.atende_criterios_informados?'sm-ok':'sm-err'),create('p',(Number.isFinite(r.altura_dimensionamento_mca)?'Altura manométrica de projeto (sem crédito da RTI): ':'Altura manométrica requerida (fonte ideal): ')+fmt(alturaProjeto(r))+' m.c.a. · Cenário mais desfavorável em pressão: '+r.cenario_altura_governante+' · Cenário mais desfavorável em vazão: '+r.cenario_vazao_governante,'sm-note'),table(['Cenário','Hidrantes',Number.isFinite(r.altura_dimensionamento_mca)?'H requerida de projeto (m.c.a.)':'H requerida (m.c.a.)','Q na H requerida (L/min)','Q na altura comum (L/min)',Number.isFinite(r.altura_dimensionamento_mca)?'Potência de projeto (cv)':'Potência teórica (cv)','Atende'],r.cenarios.map(c=>[c.id,c.hidrantes.join(' + '),fmt(c.altura_requerida_dimensionamento_mca??c.altura_requerida_mca),fmt(c.vazao_na_altura_requerida_lpm),fmt(c.vazao_operacao_lpm),potenciaProjeto(c)==null?'—':fmt(potenciaProjeto(c)),c.atende_criterios_informados?'Sim':'Não'])));if(r.alcance_verificado_automaticamente===false)summary.append(create('p','Alcance mínimo do jato de 10 m: comprovação pelo responsável técnico (IT 22/2026). Não verificado automaticamente; o resultado hidráulico não constitui aprovação normativa.','sm-note'));for(const c of r.cenarios)for(const a of c.alertas||[])summary.append(create('p',c.id+': '+a,'sm-err'));summary.append(create('h3','Rede comum a todos os cenários'),table(['Trecho','Bitola','DI (mm)','Q máx. (L/min)','V máx. (m/s)','Cenário'],r.rede_comum.map(t=>[t.id,t.dn_pol+'"',fmt(t.di_mm),fmt(t.vazao_max_lpm),fmt(t.velocidade_max_ms),t.cenario_vazao_max])),create('h3','Envoltória de pressão nos nós'),table(['Nó','P mín. (m.c.a.)','P máx. (m.c.a.)','Cenário mín.','Cenário máx.'],r.envoltoria_nos.map(n=>[n.id,fmt(n.pressao_min_mca),fmt(n.pressao_max_mca),n.cenario_pressao_min,n.cenario_pressao_max])));host.append(summary);const h=box('Detalhamento · '+r.cenario_altura_governante+' (altura governante)');const hh=create('div');h.append(hh);showResult(hh,r.resultado_altura_governante,payload);host.append(h);if(r.cenario_vazao_governante!==r.cenario_altura_governante){const q=box('Detalhamento · '+r.cenario_vazao_governante+' (vazão governante)');const qq=create('div');q.append(qq);showResult(qq,r.resultado_vazao_governante,payload);host.append(q);}const notes=create('details');notes.append(create('summary','Premissas da análise multicenário'));for(const a of r.premissas||[])notes.append(create('p',a,'sm-note'));host.append(notes);}
async function abrir(){if(busy)return;busy=true;open.disabled=true;try{await window.SARHidrantesConfiguracoes?.atualizar?.();}catch(e){window.SARCabecalhoModulo?.avisar(e.message,true);return;}finally{busy=false;open.disabled=false;}const g=readGraph();if(!g?.nodes?.length||!g?.segments?.length){window.SARCabecalhoModulo?.avisar('Lance os hidrantes, trechos e a RTI na Aba 04 primeiro.',true);return;}try{rtiCriteria(g);}catch(e){window.SARCabecalhoModulo?.avisar(e.message,true);return;}const sig=signature(),id=++epoch;content.replaceChildren(create('p','Consultando bancos oficiais.....'));dlg.showModal();busy=true;open.disabled=true;try{const cat=await api('listar_bibliotecas',{});if(id!==epoch||!dlg.open)return;if(sig!==signature())throw Error('Rede alterada. Feche e abra o cálculo novamente.');busy=false;if(quickSaved?.key===quickSignature()){const b=quickBase(g,cat);await quickRun(g,cat,sig,b.cs,quickSaved.p);}else{try{quickForm(g,cat,sig);}catch(e){content.replaceChildren(create('p',e.message,'sm-err'),button('Configurações avançadas',()=>montar(g,cat,sig)));}}}catch(e){content.replaceChildren(create('p',e.message,'sm-err'));}finally{busy=false;open.disabled=false;}}
function montar(g,cat,sig){content.replaceChildren();if(rtiInfo(g)){content.append(create('p','A RTI configurada é integrada pelo cálculo automático nesta revisão. Para editar a tomada e o nível, feche e edite o reservatório no isométrico. A configuração avançada antiga não é compatível com a nova RTI.','sm-warn'),button('Voltar aos critérios gerais',()=>{try{quickForm(g,cat,sig);}catch(e){content.replaceChildren(create('p',e.message,'sm-err'));}}));return;}const ns=g.nodes,ts=g.segments,es=g.equipment||[],hm=ns.filter(n=>n.type==='H');const attached=new Map(hm.filter(h=>h.attachedToNode).map(h=>[h.id,h.attachedToNode]));const mapNo=id=>attached.get(id)||id;const sources=[...new Set([...ns.filter(n=>n.type==='R').map(n=>n.id),...es.filter(e=>e.tipo==='rti'&&e.targetKind==='node').map(e=>e.targetId)])];if(sources.length!==1)throw Error('Esta versão exige exatamente uma RTI na rede. Encontradas: '+sources.length+'.');const src=sources[0];if(!ns.some(n=>n.id===src))throw Error('RTI sem nó válido.');if(!hm.length)throw Error('Nenhum hidrante lançado.');for(const h of hm){if(h.attachedToNode){const n=ns.find(x=>x.id===h.attachedToNode);if(!n||Math.abs(n.z-h.z)>1e-6)throw Error(h.id+': ligação lógica com cota divergente.');}}
const nodes=ns.filter(n=>!attached.has(n.id)).map(n=>({id:n.id,cota_m:n.z}));const adjacency=new Map(nodes.map(n=>[n.id,[]]));for(const t of ts){const a=mapNo(t.from),b=mapNo(t.to);if(a===b||!adjacency.has(a)||!adjacency.has(b))throw Error(t.id+': ligação inválida.');adjacency.get(a).push([b,t.id]);adjacency.get(b).push([a,t.id]);}const seen=new Set([src]),q=[[src,null]];for(const [a,prev] of q)for(const [b,e] of adjacency.get(a)||[]){if(e===prev)continue;if(seen.has(b))throw Error('Rede em anel/malha: não suportada por HW-V1.');seen.add(b);q.push([b,e]);}if(seen.size!==nodes.length)throw Error('Rede desconectada da RTI.');if(nodes.length>300||ts.length>299)throw Error('Rede excede os limites do motor REV01.');
const tubes=cat.tubos||[],noz=cat.esguichos||[],loss=cat.perdas||[];if(!tubes.length||!noz.length||!loss.length)throw Error('Bibliotecas vazias.');const groups=new Map();for(const t of tubes){const k=JSON.stringify([t.material,t.norma,t.modo_exibicao]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(t);}const groupOptions=[...groups].map(([k,v])=>[k,[v[0].material,v[0].norma,v[0].modo_exibicao].join(' · ')]);const tubeLabel=t=>`${t.dn_pol}" (DN${t.dn_mm}) · DI ${fmt(t.diametro_interno_mm)} mm · ${t.modo_exibicao}`;const tubeOptions=tubes.map(t=>[t.id,tubeLabel(t)]);const names=[...new Set(loss.map(l=>l.conexao))].sort((a,b)=>a.localeCompare(b,'pt-BR'));const conf=window.SARHidrantesConfiguracoes?.listarParaRede?.()||[];const saved=window.SARHidrantesConfiguracoes?.coletar?.()||{};const savedConf=[...(saved.automaticas||[]),...(saved.personalizadas||[])];
content.append(create('p','Rede ramificada · uma RTI · cenário de hidrantes simultâneos definido pelo projetista. A geometria não será alterada.','sm-note'));
const basic=box('01 · Alimentação e critérios');const modo=select([['dimensionar','Dimensionar diâmetros'],['verificar','Verificar rede existente']]);modo.value='dimensionar';const level=input(Number(ns.find(n=>n.id===src).z).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:9,useGrouping:false}));const speed=input('','Ex.: 2,00');const head=input('','Altura ideal em m.c.a.');head.disabled=true;modo.addEventListener('change',()=>{head.disabled=modo.value!=='verificar';for(const a of segRows)a.refresh();});basic.append(row(field('Modo',modo),field('Nível livre da RTI (m, cota absoluta)',level),field('Velocidade máxima adotada (m/s)',speed),field('Altura adicionada disponível (m.c.a.)',head)),create('p','RTI no nó '+src+' · cota do nó '+fmt(ns.find(n=>n.id===src).z)+' m. O nível livre deve ser igual ou superior à cota da fonte. Bombas no desenho são apenas indicações; não há curva de bomba/sucção separada.','sm-note'));content.append(basic);
const maxNozzle=input('100'),maxPump=input('100');content.append(boxLimits(maxNozzle,maxPump));const hs=box('02 · Cenário e hidrantes');const tipoCenario=select([['auto','Automático — todas as combinações'],['manual','Manual — hidrantes selecionados']]);tipoCenario.value='auto';const jatos=input('','Ex.: 2');const rendimento=input('','Opcional: ex. 50');hs.append(row(field('Seleção do cenário',tipoCenario),field('Jatos simultâneos — informe o critério adotado',jatos),field('Rendimento bomba (%) — opcional',rendimento)),create('p','No automático, cada hidrante lançado representa um jato. Expedições duplas ainda não são dimensionadas automaticamente; o cenário manual modela somente os jatos explicitamente lançados. A quantidade deve ser confirmada conforme a norma aplicável.','sm-warn'));hs.append(create('p','No cenário manual, marque apenas os hidrantes desejados. No automático, confira todos. Vazão e pressão na válvula são sugeridas pela Aba 03 quando disponíveis. Confirme DI real da mangueira, esguicho e referência da válvula angular. Pressão adicional de esguicho: 0 somente se não houver requisito adicional; o motor considera a mínima do catálogo.','sm-note'));const hydRows=[];const marcar=button('Marcar todos (até 16)',()=>{if(hydRows.length>16){alert('Selecione até 16 hidrantes.');return;}hydRows.forEach(a=>a.active.checked=true);content.dispatchEvent(new Event('input',{bubbles:true}));});hs.append(marcar);for(const h of hm){const c=conf.find(x=>x.id===h.configId);const s=savedConf.find(x=>x.id===h.configId);const active=create('input');active.type='checkbox';const act=create('label',null,'sm-check');act.append(active,create('strong',h.id+' · '+(c?.nome||'Sem configuração vinculada')+' · cota '+fmt(h.z)+' m'));const eligible=noz.filter(x=>x.disponivel_calculo!==false&&(!c?.data?.diam_esguicho||Number(x.diametro_nominal)===Number(c.data.diam_esguicho)));const e=select(eligible.map(x=>[x.id,(x.nome||x.nome_equipamento||x.codigo||x.id)+(x.forma_dimensionamento==='curva_hidraulica'?' · curva':' · K '+(x.k_lmin_mca??x.fator_k_lmin_bar??'—'))]));const ref=c?.esguichoCatalogo;const escolhido=eligible.find(x=>String(x.id)===String(s?.esguicho))||eligible.find(x=>ref?.id!=null&&String(x.id)===String(ref.id));if(escolhido)e.value=String(escolhido.id);const v=select(tubeOptions);const len=input(h.mangueiraComprimentoM??'');const di=input(Number(c?.mangueiraDN)===40?'38,1':Number(c?.mangueiraDN)===65?'63,5':'',c?.mangueiraDN!=null?'DN nominal '+c.mangueiraDN:'DI em mm');const vaz=input(c?.vazao??'');const pv=input(c?.pressao??'');const pe=input('','0 se sem requisito adicional');const block=create('div',null,'sm-line');block.append(act,row(field('Esguicho regulável',e),field('Tubo referência da válvula',v),field('Mangueira (m)',len),field('DI real mangueira (mm)',di),field('Vazão mínima (L/min)',vaz),field('Pressão mínima na saída da válvula (m.c.a.)',pv),field('Pressão mínima esguicho (m.c.a.)',pe)));hs.append(block);hydRows.push({h,active,e,v,len,di,vaz,pv,pe});}function atualizarCenario(){const auto=tipoCenario.value==='auto';jatos.disabled=!auto;rendimento.disabled=!auto;marcar.hidden=auto;for(const a of hydRows){a.active.disabled=auto;if(auto)a.active.checked=true;}}tipoCenario.addEventListener('change',atualizarCenario);atualizarCenario();content.append(hs);
const ss=box('03 · Tubulações por trecho');ss.append(create('p','Escolha série e DN mínimo aplicável aos trechos automáticos. Os diâmetros travados no desenho são preservados; selecione a série correta. O filtro de DN mínimo é critério informado pelo projetista, não regra normativa automática.','sm-note'));const globalGroup=select(groupOptions);const globalMin=input('','Ex.: 50');const segRows=[];const applyGroup=button('Aplicar série e DN mínimo aos trechos livres',()=>{if(!globalGroup.value)return alert('Selecione a série.');for(const a of segRows)if(!a.t.travado&&familiaPermitida(a.t,globalGroup.value)){a.group.value=globalGroup.value;a.min.value=globalMin.value;a.refresh();}content.dispatchEvent(new Event('input',{bubbles:true}));});ss.append(row(field('Série para preenchimento em lote',globalGroup),field('DN mínimo (mm)',globalMin),applyGroup));for(const t of ts){const block=create('div',null,'sm-line');block.append(create('p',`${t.id} · ${t.from} → ${t.to} · ${fmt(t.comprimento)} m · ${t.material||''} ${t.serie||''} ${t.diam||''}${t.travado?' · TRAVADO':''}`,'sm-rowtitle'));const group=select(groupOptions.filter(([key])=>familiaPermitida(t,key)));if(group.options.length===2)group.selectedIndex=1;const min=input('','DN mínimo');const fixed=select([]);const dn=t.diam?Number(String(t.diam).match(/\d+/)?.[0]):null;const gm=groupOptions.filter(([k])=>{if(!familiaPermitida(t,k))return false;const [mat,_,serie]=JSON.parse(k);return t.serie&&norm(serie).includes(norm(t.serie))&&(norm(t.material)===norm(mat)||(norm(t.material)==='aco-carbono preto'&&norm(mat)==='aco carbono')||(norm(t.material)==='aco-carbono galvanizado'&&norm(mat)==='aco galvanizado'));});if(gm.length===1)group.value=gm[0][0];function refresh(){const arr=groups.get(group.value)||[];const was=fixed.value;const preserve=t.travado||(modo.value==='verificar'&&t.diam);const allowed=arr.filter(x=>!preserve||(Number.isFinite(dn)&&Number(x.dn_mm)===dn&&(!t.di||Math.abs(Number(x.diametro_interno_mm)-Number(t.di))<=.01)));fixed.replaceChildren(new Option('— Selecione o tubo —',''),...allowed.map(x=>new Option(tubeLabel(x),String(x.id))));if(allowed.some(x=>String(x.id)===was))fixed.value=was;else if(preserve&&allowed.length===1)fixed.value=String(allowed[0].id);const isFixed=t.travado||modo.value==='verificar';min.disabled=isFixed;fixed.disabled=!isFixed;}group.addEventListener('change',refresh);refresh();block.append(row(field('Material / norma / série',group),field('DN mínimo (auto)',min),field('Tubo definido (travado / verificar)',fixed)));ss.append(block);segRows.push({t,group,min,fixed,refresh});}content.append(ss);
const ls=box('04 · Conexões e perdas localizadas');ls.append(create('p','Associe cada componente ao trecho e à perda oficial. Um tê pode exigir atribuições distintas nos ramais; confirme os caminhos. A válvula angular terminal já é calculada em cada hidrante, não a duplique. Reduções/ampliações sem perda por premissa aprovada. K e Leq avulsos não são suportados nesta versão.','sm-note'));const fittingRows=[];const extras=[];const fitOpts=[...names.map(n=>[n,n]),['Redução','Redução (perda desprezada)'],['Ampliação','Ampliação (perda desprezada)']];const fitRow=(holder,allowed,pref,mandatory)=>{const t=select(allowed.map(x=>[x.id,x.id+' · '+x.from+' → '+x.to]));if(allowed.length===1)t.value=allowed[0].id;const n=select(fitOpts);if(pref&&fitOpts.some(x=>norm(x[0])===norm(pref)))n.value=fitOpts.find(x=>norm(x[0])===norm(pref))[0];const qty=input('1');const r=row(field('Trecho que recebe a perda',t),field('Conexão da biblioteca',n),field('Quantidade',qty));holder.append(r);return {t,n,qty,mandatory};};
for(const e of es.filter(e=>!['bomba','rti'].includes(e.tipo))){if(e.k!=null||e.leq!=null)throw Error(e.id+': K/Leq avulso informado. REV01 usa somente a biblioteca; revise esse componente no lançamento.');const allowed=ts.filter(t=>e.targetKind==='segment'?t.id===e.targetId:[mapNo(t.from),mapNo(t.to)].includes(mapNo(e.targetId)));if(!allowed.length)throw Error(e.id+': componente sem trecho associado.');const holder=create('div',null,'sm-line');holder.append(create('p',e.id+' · '+e.nome+' · '+e.targetId,'sm-rowtitle'));let pref=e.tipo==='reducao'?'Redução':e.nome;const rows=[fitRow(holder,allowed,pref,true)];holder.append(button('Adicionar outro caminho para este componente',()=>{rows.push(fitRow(holder,allowed,'',false));content.dispatchEvent(new Event('input',{bubbles:true}));}));ls.append(holder);fittingRows.push({e,rows});}const extraHolder=create('div');ls.append(extraHolder,button('+ Conexão adicional não desenhada',()=>{const a=fitRow(extraHolder,ts,'',false);extras.push(a);content.dispatchEvent(new Event('input',{bubbles:true}));}));content.append(ls);
const ack=create('input');ack.type='checkbox';const ackLabel=create('label',null,'sm-check');ackLabel.append(ack,create('span','Conferi cenário, dados da mangueira, diâmetros mínimos, conexões e critérios. Não há perdas ou equipamentos relevantes omitidos.'));const status=create('p','','sm-status');const out=create('div');out.dataset.smOutput='1';const calc=button('CALCULAR NO RAILWAY',async()=>{status.className='sm-status';status.textContent='';out.replaceChildren();try{if(sig!==signature())throw Error('O lançamento/configuração mudou. Feche e abra o cálculo novamente.');if(!ack.checked)throw Error('Confirme a revisão dos dados antes de calcular.');const currentRevision=formRevision;const mode=modo.value;if(!mode)throw Error('Selecione o modo.');const auto=tipoCenario.value==='auto';if(auto&&hm.some(h=>{const c=conf.find(x=>x.id===h.configId);return !c||!/^simples$/i.test(String(c.expedicao||'').trim());}))throw Error('Automático REV02A: somente expedições simples confirmadas. Confira Aba 03.');const hyd=hydRows.filter(a=>auto||a.active.checked).map(a=>{if(!a.e.value||!a.v.value)throw Error(a.h.id+': selecione esguicho e referência da válvula.');return {id:a.h.id,no:mapNo(a.h.id),esguicho_id:a.e.value,valvula_tubo_id:a.v.value,mangueira_comprimento_m:numeric(a.len.value,a.h.id+' comprimento mangueira',.001,500),mangueira_di_mm:numeric(a.di.value,a.h.id+' DI mangueira',1,200),vazao_min_lpm:numeric(a.vaz.value,a.h.id+' vazão mínima',.01,20000),pressao_min_valvula_mca:0,pressao_min_saida_valvula_mca:numeric(a.pv.value,a.h.id+' pressão mínima na saída da válvula',0,1000),pressao_min_esguicho_mca:numeric(a.pe.value,a.h.id+' pressão mínima esguicho',0,1000)};});if(!hyd.length||hyd.length>(auto?24:16))throw Error('Quantidade de hidrantes excede o limite desta revisão.');const edges=segRows.map(a=>{const t=a.t;const r={id:t.id,de:mapNo(t.from),para:mapNo(t.to),comprimento_m:numeric(t.comprimento,t.id+' comprimento',.001,100000),conexoes:[],travado:t.travado||mode==='verificar'};if(r.travado){if(!a.fixed.value)throw Error(t.id+': selecione a tubulação definida.');r.tubo_id=a.fixed.value;}else{const min=numeric(a.min.value,t.id+' DN mínimo',1,2000);r.tubos_candidatos_ids=(groups.get(a.group.value)||[]).filter(x=>Number(x.dn_mm)>=min).map(x=>x.id);if(!r.tubos_candidatos_ids.length)throw Error(t.id+': selecione série e DN mínimo com candidatos disponíveis.');}return r;});const by=new Map(edges.map(x=>[x.id,x]));function add(a,label){if(!a.t.value&&!a.n.value&&!a.mandatory)return;if(!a.t.value||!a.n.value)throw Error(label+': atribua trecho e conexão oficial.');if(norm(a.n.value).includes('valvula angular hidrante'))throw Error(label+': não duplique a válvula angular terminal.');const count=numeric(a.qty.value,label+' quantidade',1,10000);if(!Number.isInteger(count))throw Error(label+': quantidade deve ser inteira.');const dst=by.get(a.t.value).conexoes;const same=dst.find(x=>x.conexao===a.n.value);if(same)same.quantidade+=count;else dst.push({conexao:a.n.value,quantidade:count});}for(const f of fittingRows)for(const a of f.rows)add(a,f.e.id);for(const a of extras)add(a,'Conexão adicional');const payload={pressao_max_esguicho_mca:numeric(maxNozzle.value,'Pressão máxima esguicho',.01,100),altura_max_bomba_mca:numeric(maxPump.value,'Altura máxima bomba',.01,10000),modo:mode,fonte_no:src,nivel_agua_m:numeric(level.value,'Nível livre da RTI',-10000,10000),velocidade_max_ms:numeric(speed.value,'Velocidade máxima',.01,30),nos:nodes,trechos:edges,hidrantes_ativos:hyd};if(mode==='verificar')payload.altura_disponivel_mca=numeric(head.value,'Altura adicionada disponível',0,10000);const zFonte=nodes.find(n=>n.id===src).cota_m;if(Math.abs(payload.nivel_agua_m-zFonte)<1e-8)payload.nivel_agua_m=zFonte;if(payload.nivel_agua_m<zFonte)throw Error('Nível livre abaixo da cota da fonte: sucção não modelada.');if(auto){const n=numeric(jatos.value,'Jatos simultâneos',1,Math.min(16,hyd.length));if(!Number.isInteger(n))throw Error('Jatos simultâneos deve ser inteiro.');payload.hidrantes=hyd;delete payload.hidrantes_ativos;payload.jatos_simultaneos=n;if(rendimento.value.trim())payload.rendimento_bomba_pct=numeric(rendimento.value,'Rendimento bomba',.01,100);}calc.disabled=true;busy=true;open.disabled=true;status.textContent='Calculando na API SAR…';clearResult();const r=await api(auto?'calcular_cenarios':'calcular_rede',payload);if(sig!==signature()||currentRevision!==formRevision||!dlg.open||!content.contains(out))throw Error('Dados alterados ou janela fechada durante o cálculo. Resultado descartado.');const ref=auto?r?.resultado_altura_governante:r;if(!ref?.fonte||!Array.isArray(ref.trechos)||!Array.isArray(ref.hidrantes)||(auto&&(!r.analise_exaustiva_concluida||!Array.isArray(r.cenarios))))throw Error('Resposta hidráulica inválida.');last={sig,payload,r};badge.textContent=auto?'Último cálculo: '+r.quantidade_cenarios+' cenários · '+fmt(alturaProjeto(r))+' m.c.a.': 'Último cálculo: '+fmt(ref.fonte.vazao_lpm)+' L/min · '+fmt(ref.fonte.altura_adicionada_mca)+' m.c.a.';if(originalTable)originalTable.hidden=true;if(auto){showMulti(resultHost,r,payload);showMulti(out,r,payload);}else{showResult(resultHost,r,payload);showResult(out,r,payload);}status.textContent='Cálculo concluído. Resultado disponível também na Memória de Cálculo.';status.className='sm-ok sm-status';out.scrollIntoView({block:'start',behavior:'instant'});}catch(e){status.textContent=e.message;status.className='sm-err sm-status';}finally{calc.disabled=false;busy=false;open.disabled=false;}});content.append(ackLabel,calc,status,out);}
// REV03A: configuração global única, sem repetir os campos de cada hidrante/trecho.
// Mantém o formulário anterior como alternativa avançada.
let quickSaved=null, criteriosImportados=null;
window.SARHidrantesMotor=Object.freeze({
 coletarCriterios:()=>structuredClone(quickSaved?.p||criteriosImportados||null),
 aplicarCriterios:(p)=>{quickSaved=null;criteriosImportados=p&&typeof p==='object'&&!Array.isArray(p)?structuredClone(p):null;clearResult();},coletarResultados:snapshot,aplicarResultados:restoreSnapshot
});
const quickSignature=()=>JSON.stringify([readGraph()?.nodes,readGraph()?.segments,readGraph()?.equipment,window.SARHidrantesConfiguracoes?.listarParaRede?.(),window.SARHidrantesReferencia?.coletar?.()?.estado]);
function quickConfigs(g,cat){
 const cs=window.SARHidrantesConfiguracoes?.listarParaRede?.()||[];
 const saved=window.SARHidrantesConfiguracoes?.coletar?.()||{};
 const selections=[...(saved.automaticas||[]),...(saved.personalizadas||[])];
 const result=new Map();
 for(const h of g.nodes.filter(n=>n.type==='H')){
  const c=cs.find(c=>c.id===h.configId);if(!c)throw Error(h.id+': confira a configuração da Aba 03.');
  const id=selections.find(x=>x.id===c.id)?.esguicho,ref=c.esguichoCatalogo;
  const e=cat.esguichos.find(x=>id&&String(x.id)===String(id))||cat.esguichos.find(x=>ref?.id!=null&&String(x.id)===String(ref.id));
  if(e?.disponivel_calculo===false)throw Error(h.id+': '+(e.pendencia_desempenho||'Esguicho pendente de validação')+' Selecione outro modelo na Aba 03.');
  if(!e)throw Error(h.id+': selecione o esguicho na Aba 03.');
  if(!['simples','duplo','dupla'].includes(norm(c.expedicao)))throw Error(h.id+': confira o tipo de expedição na Aba 03.');
  result.set(c.id,{id:c.id,expedicao:c.expedicao,mangueiraDN:c.mangueiraDN,diam_esguicho:c.data?.diam_esguicho,vazao:c.vazao,pressao:c.pressao,esguicho_id:e.id,tipo:c.tipo,reserva_pendente:!!c.data?.reserva_pendente,norma:c.data?.norma||'Critério do projetista',...(c.data?.dn_rede_adotado?{dn_rede_adotado:c.data.dn_rede_adotado}:{})});
 }
 return [...result.values()];
}
function rtiInfo(g){
 const rr=(g?.equipment||[]).filter(e=>e.tipo==='rti'&&e.targetKind==='node');
 if(rr.length!==1||!rr[0].rti_config)return null;
 return {e:rr[0],c:rr[0].rti_config};
}
function rtiCriteria(g){
 const info=rtiInfo(g);if(!info)return null;const {e,c}=info;
 if(c.versao!==1||!['solo','semi','sub','elev'].includes(c.instalacao)||!['lateral','fundo','superior'].includes(c.tomada)||!['principal','gravidade','reforco'].includes(c.alimentacao)||!Number.isFinite(c.cota_nivel_x_m))throw Error('Revise a configuração da RTI no isométrico.');
 if(c.instalacao==='elev'||c.alimentacao!=='principal')throw Error('RTI configurada: alimentação por gravidade/reforço será integrada na próxima etapa. Configuração salva, cálculo ainda não disponível.');
 if(c.tomada==='superior')throw Error('RTI configurada com tomada superior. O cálculo da sucção e escorva ainda não está disponível nesta revisão.');
 const root=g.nodes.find(n=>n.id===e.targetId);
 const pumps=[...new Set([...g.nodes.filter(n=>n.type==='B').map(n=>n.id),...(g.equipment||[]).filter(x=>x.tipo==='bomba'&&x.targetKind==='node').map(x=>x.targetId)])];
 const pump=pumps.length===1?g.nodes.find(n=>n.id===pumps[0]):null;
 if(!root||!pump||root.id===pump.id)throw Error('Indique um nó de RTI e um nó distinto para a bomba principal.');
 if(c.cota_nivel_x_m<Math.max(root.z,pump.z)-1e-8)throw Error('Nível mínimo inferior à cota da fonte ou ao eixo da bomba. Esta condição exige o motor de sucção/escorva ainda pendente.');
 return {nivel_agua_m:c.cota_nivel_x_m,saida_rti:c.tomada==='lateral'?'Saída de reservatório lateral':'Saída de reservatório fundo',e,c,pump};
}
function quickBase(g,cat){
 const cs=quickConfigs(g,cat);const hydrants=g.nodes.filter(x=>x.type==='H');
 const dn=[...new Set(cs.map(c=>Number(c.mangueiraDN)))];if(dn.length!==1||!dn[0])throw Error('Mangueiras de DN distintos ou não informados. Utilize cálculo avançado.');
 const roots=[...new Set([...g.nodes.filter(n=>n.type==='R').map(n=>n.id),...(g.equipment||[]).filter(e=>e.tipo==='rti'&&e.targetKind==='node').map(e=>e.targetId)])];
 if(roots.length!==1)throw Error('Indique uma única RTI no desenho.');const root=g.nodes.find(n=>n.id===roots[0]);if(!root)throw Error('RTI sem nó válido.');
 const groups=new Map();for(const t of cat.tubos.filter(t=>/^(aco|pvc|pead)/.test(norm(t.material)))){const k=JSON.stringify([t.material,t.norma,t.modo_exibicao]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(t);}
 const valid=new Map([...groups].filter(([k])=>g.segments.every(t=>{try{familiaTrecho(t,k,groups);return true;}catch(_){return false;}})));
 if(!valid.size)throw Error('Defina a família completa dos trechos com material/norma/série ambíguos em Material em lote.');
 const dupla=cs.every(c=>['duplo','dupla'].includes(norm(c.expedicao))&&/^tipo 5\b/i.test(c.tipo));
 if(!dupla&&cs.some(c=>norm(c.expedicao)!=='simples'))throw Error('Configurações simples e duplas misturadas exigem modelagem por ocupação.');
 const redeDN=cs.length===1&&[50,65].includes(cs[0].dn_rede_adotado)?cs[0].dn_rede_adotado:null;
 return {cs,hydrants,dn:dn[0],root,groups:valid,dupla,redeDN};
}
function boxLimits(nozzle,pump){const x=box('Limites de projeto');x.append(row(field('Pressão máxima no esguicho (m.c.a.) — até 100',nozzle),field('Altura máxima adicionada pela bomba (m.c.a.)',pump)),create('p','O menor limite entre projeto e catálogo prevalece no esguicho. Altura ideal verificada em operação; shutoff depende da bomba comercial.','sm-note'));return x;}
function quickForm(g,cat,sig){
 content.replaceChildren();const b=quickBase(g,cat);const form=box('Critérios gerais — confirmar uma vez por rede nesta sessão');
 form.append(create('p',`${b.hydrants.length} hidrantes · ${g.segments.length} trechos · ${b.cs.map(c=>c.norma).join(', ')}. Esguichos, vazões, pressões e comprimentos das mangueiras importados das Abas 03/04.`, 'sm-note'));
 if(!b.cs.every(c=>String(c.norma).trim()==='IT 22/2026'))form.append(create('p','Estudo preliminar. A edição normativa de cada configuração é indicada acima. IT 22/2026 publicada em 07/12/2026; não atribuir essa edição a resultados calculados pela base anterior. Os critérios devem ser confirmados pelo projetista.','sm-warn'));
 const series=select([...b.groups].map(([k])=>[k,JSON.parse(k).join(' · ')]));
 const prefer=[...b.groups.keys()].find(k=>{const [m,n,s]=JSON.parse(k);return norm(m)==='aco carbono'&&norm(n)==='nbr 5590'&&/sch\s*40/i.test(s)});if(prefer)series.value=prefer;else series.value=[...b.groups.keys()][0];
 const min=input(String(b.redeDN||65)),speed=input('5'),level=input(String(Number(b.root.z.toFixed(9))).replace('.',',')),jatos=input(String(b.dupla?2:Math.min(2,b.hydrants.length))),eta=input('50'),di=input(b.dn===40?'38,10':b.dn===65?'63,50':'');
 const maxNozzle=input('100'),maxPump=input('100');
 const outlet=select([['Saída de reservatório lateral','Lateral'],['Saída de reservatório fundo','Fundo'],['superior_negativa','Superior — sucção negativa / válvula de pé com crivo']]);
 const old=criteriosImportados;
 if(old&&Number(old.mangueira_dn_mm)===b.dn){
   if(Array.isArray(old.serie)&&b.groups.has(JSON.stringify(old.serie)))series.value=JSON.stringify(old.serie);
   for(const [el,key] of [[min,'dn_min'],[speed,'velocidade_max_ms'],[level,'nivel_agua_m'],[jatos,'jatos_simultaneos'],[eta,'rendimento_bomba_pct'],[di,'mangueira_di_mm']])if(typeof old[key]==='number'&&Number.isFinite(old[key]))el.value=String(old[key]).replace('.',',');
   if(Number.isFinite(old.pressao_max_esguicho_mca))maxNozzle.value=String(old.pressao_max_esguicho_mca);if(Number.isFinite(old.altura_max_bomba_mca))maxPump.value=String(old.altura_max_bomba_mca);
   if([...outlet.options].some(o=>o.value===old.saida_rti))outlet.value=old.saida_rti;
   form.append(create('p','Critérios recuperados do JSON. Confira antes de confirmar a nova sessão.','sm-note'));
 }
 if(b.redeDN){min.value=String(b.redeDN);min.readOnly=true;}
 if(b.dupla){jatos.value='2';jatos.readOnly=true;}
 const rti=rtiCriteria(g);if(rti){level.value=String(rti.nivel_agua_m).replace('.',',');level.readOnly=true;outlet.value=rti.saida_rti;outlet.disabled=true;form.append(create('p',rti.e.id+' · dados importados da RTI: nível X '+fmt(rti.nivel_agua_m)+' m; '+rti.saida_rti+'. Para alterar, edite a RTI no isométrico. Volume efetivo '+(rti.c.volume_efetivo_l==null?'não informado':fmt(rti.c.volume_efetivo_l)+' L (declarado)')+'.','sm-note'));}
 const ack=create('input');ack.type='checkbox';const label=create('label',null,'sm-check');label.append(ack,create('span','Confirmo os valores, DI real da mangueira e tipo de saída da RTI. Aceito inferir joelhos/tês pela geometria ortogonal; conferirei as conexões no resultado. Não há acessórios relevantes omitidos.'));
 const familiaField=field('Família padrão (trechos sem família própria)',series);if(g.segments.every(t=>t.material&&t.norma_tubo&&t.serie))familiaField.style.display='none';
 form.append(row(familiaField,field('DN mínimo da rede (mm)',min),field('Velocidade máxima (m/s)',speed),field('Nível livre da RTI (cota m)',level)),create('p','Informe a cota da superfície livre no nível mínimo operacional, na mesma referência vertical do desenho. A diferença para a cota do eixo da bomba é a carga estática de sucção; as perdas e o NPSH exigem verificação própria.','sm-note'),row(field('Jatos simultâneos',jatos),field('DI real mangueira DN'+b.dn+' (mm)',di),field('Saída da RTI',outlet),field('Rendimento bomba (%)',eta)),create('p','Valores pré-preenchidos são sugestões para teste: revise o nível real da água, a série, a velocidade, o DI real, a simultaneidade e o rendimento. Válvula angular: referência hidráulica do DN adotado e perda equivalente da biblioteca. As famílias específicas de cada trecho são preservadas.','sm-note'),boxLimits(maxNozzle,maxPump),label);
 const status=create('p','','sm-status');const calc=button('CONFIRMAR E CALCULAR',async()=>{try{if(!ack.checked)throw Error('Confirme os critérios antes de calcular.');if(!series.value||!outlet.value)throw Error('Selecione série e saída da RTI.');if(outlet.value==='superior_negativa')throw Error('Sucção negativa com válvula de pé e crivo: cálculo automático ainda não habilitado. A versão atual não separa a sucção do recalque. Nenhum resultado foi gerado.');const pumpIds=[...new Set([...g.nodes.filter(n=>n.type==='B').map(n=>n.id),...(g.equipment||[]).filter(e=>e.tipo==='bomba'&&e.targetKind==='node').map(e=>e.targetId)])];const pumpAxis=pumpIds.length===1?g.nodes.find(n=>n.id===pumpIds[0])?.z:null;if(Number.isFinite(pumpAxis)&&numeric(level.value,'Nível RTI',-10000,10000)<pumpAxis-1e-8)throw Error('Nível mínimo da água abaixo do eixo da bomba: sucção negativa. Esta revisão ainda não separa hidraulicamente sucção e recalque; não será emitido cálculo automático nessa condição.');const n=numeric(jatos.value,'Jatos',1,Math.min(16,b.dupla?2*b.hydrants.length:b.hydrants.length));if(!Number.isInteger(n))throw Error('Jatos: informe um inteiro.');const p={confirmado:true,serie:JSON.parse(series.value),dn_min:numeric(min.value,'DN mínimo',1,2000),velocidade_max_ms:numeric(speed.value,'Velocidade',.01,30),nivel_agua_m:numeric(level.value,'Nível RTI',-10000,10000),jatos_simultaneos:n,mangueira_dn_mm:b.dn,mangueira_di_mm:numeric(di.value,'DI mangueira',1,200),pressao_max_esguicho_mca:numeric(maxNozzle.value,'Pressão máxima esguicho',.01,100),altura_max_bomba_mca:numeric(maxPump.value,'Altura máxima bomba',.01,10000),ajustes_conexoes: Array.isArray(old?.ajustes_conexoes)?structuredClone(old.ajustes_conexoes):[],saida_rti:outlet.value,rendimento_bomba_pct:numeric(eta.value,'Rendimento',.01,100)};if(sig!==signature())throw Error('Rede alterada. Reabra o cálculo.');await quickRun(g,cat,sig,b.cs,p);}catch(e){status.textContent=e.message;status.className='sm-err sm-status';}});
 form.append(calc,button('Configurações avançadas (formulário anterior)',()=>montar(g,cat,sig)),status);content.append(form);
}


// REV03E2: simulações auxiliares com o mesmo motor do Railway.
// Não alteram o cenário principal nem os diâmetros finais.
function pedidoRamalPotencial(resultado,entrada,h,grupo=[h]){
 const nos=new Map(resultado.nos.map(n=>[n.id,n]));
 const incoming=new Map(resultado.trechos.map(t=>[t.para_fluxo,t]));
 const caminho=[];let n=h.no;const visited=new Set();
 while(n!==resultado.fonte.no){
  if(visited.has(n))throw Error('Topologia inválida.');visited.add(n);
  const t=incoming.get(n);if(!t)throw Error('Ramal não localizado.');
  if(!Number.isFinite(t.vazao_lpm))throw Error('Vazão do trecho indisponível.');
  if(t.vazao_lpm>1e-7)break;
  caminho.unshift(t);n=t.de_fluxo;
 }
 if(!caminho.length)throw Error('Hidrante diretamente sobre trecho ativo: simulação terminal isolada ainda indisponível.');
 const fonte=nos.get(n);if(!fonte||!Number.isFinite(fonte.pressao_mca)||fonte.pressao_mca<0)throw Error('Pressão de referência indisponível ou negativa.');
 const ids=[n,...caminho.map(t=>t.para_fluxo)];
 const trechos=caminho.map(t=>({id:t.id,de:t.de_fluxo,para:t.para_fluxo,comprimento_m:t.comprimento_m,tubo_id:t.tubo_id,travado:true,conexoes:t.conexoes.map(c=>({conexao:c.conexao,quantidade:c.quantidade}))}));
 return {no_derivacao:n,pressao_derivacao_mca:fonte.pressao_mca,caminho,payload:{modo:'verificar',fonte_no:n,nivel_agua_m:fonte.cota_m,altura_disponivel_mca:fonte.pressao_mca,velocidade_max_ms:entrada.velocidade_max_ms,pressao_max_esguicho_mca:entrada.pressao_max_esguicho_mca??100,altura_max_bomba_mca:10000,nos:ids.map(id=>({id,cota_m:nos.get(id).cota_m})),trechos,hidrantes_ativos:grupo}};
}
async function calcularRamaisPotenciais(r,stillCurrent){
 const dados=r.entrada_hidraulica;const casos=[r.resultado_altura_governante];if(r.cenario_vazao_governante!==r.cenario_altura_governante)casos.push(r.resultado_vazao_governante);
 const jobs=[];r.ramais_potenciais={};
 for(const caso of casos){const ativos=new Set(caso.hidrantes.map(h=>String(h.id)));const saida=[];r.ramais_potenciais[caso.cenario_id]=saida;
 const grupos=Array.isArray(r.grupos_jatos)?r.grupos_jatos.map(ids=>ids.map(id=>dados.hidrantes.find(h=>String(h.id)===String(id)))):dados.hidrantes.map(h=>[h]);
 for(const grupo of grupos){if(grupo.some(h=>!h||ativos.has(String(h.id))))continue;const recs=grupo.map(h=>({id:h.id,no:h.no,estado:'pendente'}));saida.push(...recs);jobs.push({caso,grupo,recs});}}
 // Limite de chamadas extras para não sobrecarregar Railway em redes extensas.
 const limite=8;
 for(const j of jobs.slice(limite))for(const rec of j.recs)rec.motivo='Limite de oito simulações auxiliares por cálculo nesta revisão.';
 for(const {caso,grupo,recs} of jobs.slice(0,limite)){
  if(!stillCurrent())throw Error('Rede alterada ou janela fechada. Resultado descartado.');
  try{const pedido=pedidoRamalPotencial(caso,dados,grupo[0],grupo);for(const rec of recs){rec.no_derivacao=pedido.no_derivacao;rec.pressao_derivacao_mca=pedido.pressao_derivacao_mca;}
   const sim=await api('calcular_rede',pedido.payload);const vs=grupo.map(h=>sim?.hidrantes?.find(x=>String(x.id)===String(h.id)));
   if(vs.some(v=>!v)||sim.revisao_motor!==caso.revisao_motor||sim.fonte?.no!==pedido.no_derivacao||!Array.isArray(sim.trechos)||sim.trechos.length!==pedido.caminho.length)throw Error('Resposta auxiliar incompatível com o cenário.');
   for(const t of pedido.caminho){const novo=sim.trechos.find(x=>x.id===t.id);if(!novo||novo.tubo_id!==t.tubo_id||['di_mm','c','leq_m','comprimento_m'].some(k=>!Number.isFinite(novo[k])||Math.abs(novo[k]-t[k])>1e-7))throw Error('Biblioteca hidráulica mudou durante a simulação. Recalcule.');}
   if(vs.some(v=>['vazao_lpm','pressao_entrada_valvula_mca','pressao_saida_valvula_mca','pressao_esguicho_mca','perda_mangueira_mca'].some(k=>!Number.isFinite(v[k]))))throw Error('Resultado auxiliar incompleto.');
   recs.forEach((rec,i)=>Object.assign(rec,{estado:sim.atende_criterios_informados?'calculado':'fora_criterios',hidrante:vs[i],alertas:sim.alertas||[],trechos:sim.trechos}));
  }catch(e){for(const rec of recs)rec.motivo=e.message||'Falha na simulação auxiliar.';}
 }
}
const headersDesempenho=['Hidrante','Condição','Nó de derivação','P derivação (m.c.a.)','Q efetiva (L/min)','Q potencial (L/min)','P alimentação (m.c.a.)','P saída válvula (m.c.a.)','P esguicho (m.c.a.)','Situação'];
function dadosDesempenho(r,hyd,potenciais){
 const pn=new Map(r.nos.map(n=>[n.id,n.pressao_mca])),ativos=new Map(r.hidrantes.map(h=>[String(h.id),h])),pot=new Map((potenciais||[]).map(h=>[String(h.id),h]));const f=n=>Number.isFinite(n)?fmt(n):'—';
 return hyd.map(h=>{const a=ativos.get(String(h.id)),p=pot.get(String(h.id)),v=p?.hidrante;
 if(a)return [h.id,'Em operação','—','—',f(a.vazao_lpm),'—',f(a.pressao_entrada_valvula_mca),f(a.pressao_saida_valvula_mca),f(a.pressao_esguicho_mca),'Resultado do cenário'];
 if(v)return [h.id,'Fechado / ramal simulado',p.no_derivacao,f(p.pressao_derivacao_mca),'0,00',f(v.vazao_lpm),f(v.pressao_entrada_valvula_mca),f(v.pressao_saida_valvula_mca),f(v.pressao_esguicho_mca),p.estado==='calculado'?'Potencial — não somar':('Potencial — '+(p.alertas||[]).join('; '))];
 return [h.id,'Fechado',p?.no_derivacao||'—',f(p?.pressao_derivacao_mca),'0,00','—',f(pn.get(h.no)),'—','—',p?.motivo||'Recalcule para simular o ramal.'];});
}

const headersPrancha=['Pressão inicial (m.c.a.)','Trecho','Q (L/min)','K cadastro (L/min/√bar)','K cálculo (L/min/√mca)','C','DN (mm / pol)','DI (mm)','L real (m)','Leq (m)','L total (m)','J (m/m)','hf (m.c.a.)','Δz (m)','hf + Δz (m)','Pressão total (m.c.a.)','V (m/s)'];
const f4=n=>Number.isFinite(n)?n.toLocaleString('pt-BR',{minimumFractionDigits:4,maximumFractionDigits:4}):'—';
function dadosPrancha(r,entrada,cat,titulo,potenciais,criterios){
 const z=new Map(r.nos.map(n=>[n.id,n.cota_m])),pn=new Map(r.nos.map(n=>[n.id,n.pressao_fisica_mca??n.pressao_mca]));
 const hyd=entrada.hidrantes||entrada.hidrantes_ativos||[],rows=[],active=new Map(r.hidrantes.map(h=>[String(h.id),h]));
 const display=n=>Number.isFinite(n)?fmt(n):'—';
 const add=(a,b,q,kbar,k,c,dn,di,l,le,hf,dz,end,v)=>rows.push([display(a),b,display(q),kbar==null?'—':String(kbar).replace('.',','),display(k),display(c),dn,display(di),display(l),display(le),l==null||le==null?'—':fmt(l+le),l==null||le==null||l+le===0?'—':f4(hf/(l+le)),f4(hf),f4(dz),f4(hf+dz),f4(end),display(v)]);
 const polNorm=v=>String(v??'').replace(/½/g,' 1/2').replace(/¼/g,' 1/4').replace(/¾/g,' 3/4').replace(/(?<=\d)[.-](?=\d+\/)/g,' ').replace(/["″\s]/g,'');
 const nominal=(dn,pol)=>{if(dn==null||!Number.isFinite(Number(dn))||Number(dn)<=0)return '—';const p=String(pol??'').trim();return 'DN '+Number(dn)+(p?' / '+p.replace(/["″]+$/,'')+'"':' / —');};
 const valorPositivo=v=>v!=null&&String(v).trim()!==''&&Number.isFinite(Number(v))&&Number(v)>0?Number(v):null;
 const children=new Map();for(const t of r.trechos){const arr=children.get(t.de_fluxo)||[];arr.push(t);children.set(t.de_fluxo,arr);}
 const terminal=new Map();for(const a of hyd){const arr=terminal.get(a.no)||[];arr.push(a);terminal.set(a.no,arr);}
 function terminalRow(a){
  const h=active.get(String(a.id));const nozzle=cat.esguichos?.find(t=>String(t.id)===String(a.esguicho_id));
  const fixo=['fator_k','fator k'].includes(norm(nozzle?.forma_dimensionamento));
  const kb=fixo?valorPositivo(nozzle?.fator_k_lmin_bar):null;
  const k=valorPositivo(h?.k_lmin_mca)??(fixo?valorPositivo(nozzle?.fator_k_lmin_mca)??(kb==null?null:kb*Math.sqrt(.0980665)):null);
  // Never represent a historical curve's effective K as a catalog constant.
  const kbar=h?.k_tipo==='efetivo no ponto'?null:kb;
  const t=cat.tubos.find(t=>String(t.id)===String(a.valvula_tubo_id));
  const hoseDn=valorPositivo(a.mangueira_dn_mm)??valorPositivo(criterios?.mangueira_dn_mm);
  // Nominal inch reference: use the same steel standard/series as the terminal valve.
  // Do not infer the nominal diameter from the real internal diameter.
  const hoseRefs=t&&hoseDn!=null?cat.tubos.filter(x=>x.material===t.material&&x.norma===t.norma&&x.modo_exibicao===t.modo_exibicao&&Number(x.dn_mm)===hoseDn&&polNorm(x.dn_pol)):[];
  const hosePol=new Set(hoseRefs.map(x=>polNorm(x.dn_pol))).size===1?hoseRefs[0].dn_pol:null;
  if(!h){const potencial=(potenciais||[]).find(p=>String(p.id)===String(a.id));const qpot=potencial?.hidrante?.vazao_lpm;rows.push([display(pn.get(a.no)),'Hidrante fechado · '+a.id+(Number.isFinite(qpot)?' (Q potencial: '+fmt(qpot)+' L/min; não somar)':''),'0,00',kbar==null?'—':String(kbar).replace('.',','),display(k),...Array(12).fill('—')]);return;}
  const d=Number(a.mangueira_di_mm),l=Number(a.mangueira_comprimento_m),q=h.vazao_lpm;
  add(h.pressao_esguicho_mca,'Mangueira · '+h.id,q,kbar,k,140,nominal(hoseDn,hosePol),d,l,0,h.perda_mangueira_mca,0,h.pressao_saida_valvula_mca,(q/60000)/(Math.PI*(d/1000)**2/4));
  const pol=polNorm(t?.dn_pol);const loss=cat.perdas.find(l=>norm(l.conexao)===norm(a.valvula_conexao||'Válvula angular hidrante')&&norm(l.material)==='aco'&&polNorm(l.referencia_pol)===pol);
  add(h.pressao_saida_valvula_mca,'Válvula angular · '+h.id,q,null,null,t?Number(t.fator_c):null,nominal(t?.dn_mm,t?.dn_pol),t?Number(t.diametro_interno_mm):null,0,loss?Number(loss.comprimento_equivalente_m):null,h.perda_valvula_mca,0,h.pressao_entrada_valvula_mca,null);
  if(h.conexoes_terminais?.length)add(h.pressao_entrada_valvula_mca,h.conexoes_terminais.map(c=>c.conexao).join(' + ')+' · '+h.id,q,null,null,t?Number(t.fator_c):null,nominal(t?.dn_mm,t?.dn_pol),t?Number(t.diametro_interno_mm):null,0,h.conexoes_terminais.reduce((sum,c)=>sum+c.quantidade*c.leq_unitario_m,0),h.perda_conexoes_terminais_mca,0,h.pressao_no_mca,null);
 }
 // A planilha de projeto acumula a pressão requerida do esguicho até a RTI.
 // Os campos físicos de sucção permanecem nos quadros específicos de auditoria.
 const nomeNo=n=>n===r.fonte.no?'RTI':n===r.succao?.bomba_no?'Bomba':n;
 const seen=new Set();function walk(n){if(seen.has(n))throw Error('Memória: topologia inválida.');seen.add(n);for(const t of children.get(n)||[]){walk(t.para_fluxo);const dz=z.get(t.para_fluxo)-z.get(t.de_fluxo);add(t.pressao_destino_mca,t.id+' · '+nomeNo(t.para_fluxo)+' → '+nomeNo(t.de_fluxo),t.vazao_lpm,null,null,t.c,nominal(t.dn_mm,t.dn_pol),t.di_mm,t.comprimento_m,t.leq_m,t.perda_distribuida_mca+t.perda_localizada_mca,dz,t.pressao_origem_mca,t.velocidade_ms);}for(const a of terminal.get(n)||[])terminalRow(a);}
 walk(r.fonte.no);
 // A chegada única à RTI já contém Q total e H de projeto, sem linha de desconto.
 const semCredito=Number.isFinite(r.fonte.altura_dimensionamento_mca);
 const unicoTrecho=(children.get(r.fonte.no)||[]).length===1&&!(terminal.get(r.fonte.no)||[]).length;
 if(semCredito&&unicoTrecho){
  if(rows.at(-1)?.[2]!==display(r.fonte.vazao_lpm)||rows.at(-1)?.[15]!==f4(r.fonte.altura_dimensionamento_mca))throw Error('Memória: trecho final não confere com a vazão e altura de projeto retornadas pelo motor.');
 }else{
  const total=Array(headersPrancha.length).fill('—');total[1]='RTI — Vazão total / altura manométrica necessária';total[2]=display(r.fonte.vazao_lpm);total[15]=f4(alturaFonteProjeto(r.fonte));rows.push(total);
 }
 const incoming=new Map(r.trechos.map(t=>[t.para_fluxo,t]));const checks=r.nos.map(n=>{const vals=[];const t0=incoming.get(n.id);if(t0)vals.push((t0.pressao_origem_fisica_mca??t0.pressao_origem_mca)-t0.perda_distribuida_mca-t0.perda_localizada_mca+z.get(t0.de_fluxo)-z.get(t0.para_fluxo)+(r.succao?.bomba_no===n.id?r.succao.altura_bomba_mca:0));for(const a of terminal.get(n.id)||[]){const h=active.get(String(a.id));if(h)vals.push(h.pressao_esguicho_mca+h.perda_mangueira_mca+h.perda_valvula_mca+(h.perda_conexoes_terminais_mca||0));}for(const t of children.get(n.id)||[])vals.push((t.pressao_destino_fisica_mca??t.pressao_destino_mca)+t.perda_distribuida_mca+t.perda_localizada_mca+z.get(t.para_fluxo)-z.get(t.de_fluxo));const actual=n.pressao_fisica_mca??n.pressao_mca;const residual=vals.length?Math.max(...vals.map(v=>Math.abs(v-actual))):null;const delta=vals.length>=2?Math.max(...vals)-Math.min(...vals):null;return [nomeNo(n.id), f4(actual),vals.length?vals.map(f4).join(' / '):'—',residual==null?'—':f4(residual),delta==null?'—':f4(delta)];});
 return {titulo,rows,checks,semCredito,succao:r.succao,desempenho:dadosDesempenho(r,hyd,potenciais)};
}
function quadroPrancha(host,d,exporter){const x=box('PLANILHA DE CÁLCULO DO DIMENSIONAMENTO DA REDE DE HIDRANTES');x.append(create('p',d.titulo+' · leitura do esguicho para a RTI; Δz = cota do nó a jusante − cota a montante, positiva quando o fluxo físico sobe. J = perda unitária; hf = perda total. Hidrante fechado: pressão a montante da válvula, sem vazão ou pressão de jato. K cadastro em √bar e K cálculo em √mca. DN de tubos conforme resultado do motor; DN da mangueira conforme critério de cálculo e referência comercial da série de aço da válvula. — indica dado não disponível ou não aplicável.','sm-note'));x.append(create('p',d.semCredito?'Pressões acumuladas até a RTI; a última linha apresenta a vazão total e a altura manométrica de projeto, sem descontar a coluna de água da RTI.':'Pressões da planilha: requeridas e acumuladas até a RTI, não pressões físicas na sucção. Na última linha, a coluna Pressão total apresenta a altura manométrica necessária, referida ao nível mínimo da água.','sm-note'));if(d.succao)x.append(create('p','As pressões físicas estimadas e a conferência de sucção permanecem nos quadros específicos. No quadro de equilíbrio, Bomba refere-se à saída. NPSH e seleção comercial pendentes.','sm-note'));if(exporter)x.append(button('Exportar esta planilha em DXF',exporter));x.append(table(headersPrancha,d.rows),create('h3','Desempenho de todos os hidrantes — cenário e ramal potencial'),create('p','Q efetiva integra o cenário. Q potencial é uma simulação isolada com pressão de derivação fixa, não é operação simultânea adicional. Para os ramais simulados, as pressões de alimentação, válvula e esguicho são dinâmicas; quando não simulados, P alimentação é estática.','sm-note'),table(headersDesempenho,d.desempenho),create('h3','Conferência de pressão em todos os nós'),table(['Nó','P calculada (m.c.a.)','P recomposta pelos caminhos (m.c.a.)','Resíduo máx. (m.c.a.)','ΔP entre caminhos (m.c.a.)'],d.checks),create('p','Resíduo calculado a partir das pressões e perdas do motor; — indica ausência de caminho para recomposição. Valores próximos de zero são tolerância numérica, não medição.','sm-note'));host.append(x);return x;}
function renderPranchas(host,r,cat,criterios){const group=create('div');const a=dadosPrancha(r.resultado_altura_governante,r.entrada_hidraulica,cat,r.cenario_altura_governante+' — pressão governante',r.ramais_potenciais?.[r.cenario_altura_governante],criterios);const bs=[a];if(r.cenario_vazao_governante!==r.cenario_altura_governante)bs.push(dadosPrancha(r.resultado_vazao_governante,r.entrada_hidraulica,cat,r.cenario_vazao_governante+' — vazão governante na altura comum',r.ramais_potenciais?.[r.cenario_vazao_governante],criterios));const guide=box('Planilhas finais para projeto');guide.append(create('p',bs.length===1?'Um único cenário governa pressão e vazão. Utilize a planilha 01.':'A pressão e a vazão são governadas por cenários diferentes. Utilize as planilhas 01 e 02 em conjunto.','sm-note'),(k24Exports?k24Exports.menu(()=>exportContext(),{error:msg=>alert(msg)}):button('Exportar planilhas finais em DXF',()=>exportDXF(bs))));group.append(guide);bs.forEach((d,i)=>{d.titulo='Planilha '+String(i+1).padStart(2,'0')+' — '+d.titulo;quadroPrancha(group,d,k24Exports?null:()=>exportDXF([d]));});host.prepend(group);exportMode(Boolean(k24Exports));
 const env=new Map(r.envoltoria_nos.map(n=>[n.id,n]));const t=box('Todos os hidrantes — envoltória de pressão de alimentação');t.append(create('p','Inclui hidrantes não acionados nos cenários governantes. Mínima/máxima de pressão a montante da válvula entre todas as combinações, não pressão do esguicho quando fechado.','sm-note'),table(['Hidrante','Nó','P mínima (m.c.a.)','Cenário mín.','P máxima (m.c.a.)','Cenário máx.'],r.entrada_hidraulica.hidrantes.map(h=>{const n=env.get(h.no);return [h.id,h.no,n?fmt(n.pressao_min_mca):'—',n?.cenario_pressao_min,n?fmt(n.pressao_max_mca):'—',n?.cenario_pressao_max];})));group.append(t);
}
function exportDXF(tables){stale();if(!last){alert('Calcule novamente antes de exportar.');return;}const source=last.historico?'RESULTADO HISTORICO - RECALCULAR ANTES DO USO':'RESULTADO PRELIMINAR - CONFERIR';const pairs=[];const put=(...a)=>pairs.push(...a.map(String));const clean=v=>String(v??'').replace(/→/g,'>').replace(/Δ/g,'D').replace(/√/g,'sqrt').replace(/½/g,'1/2').replace(/³/g,'3').replace(/·/g,'-').replace(/—/g,'-').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7E]/g,' ');put(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',0,'ENDSEC',0,'SECTION',2,'TABLES',0,'TABLE',2,'LAYER',70,2,0,'LAYER',2,'SAR_HID_TABELA',70,0,62,7,6,'CONTINUOUS',0,'LAYER',2,'SAR_HID_TEXTOS',70,0,62,7,6,'CONTINUOUS',0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');const line=(x,y,X,Y)=>put(0,'LINE',8,'SAR_HID_TABELA',10,x,20,y,30,0,11,X,21,Y,31,0);const text=(x,y,t,sz=2)=>put(0,'TEXT',8,'SAR_HID_TEXTOS',10,x,20,y,30,0,40,sz,1,clean(t));let y=0;function draw(headers,rows){const widths=headers.map((h,i)=>Math.max(12,Math.max(...[h,...rows.map(r=>r[i]??'')].map(v=>clean(v).length))*1.4+5));const xs=[0];for(const w of widths)xs.push(xs.at(-1)+w);const top=y;for(const r of [headers,...rows]){line(0,y,xs.at(-1),y);r.forEach((v,i)=>text(xs[i]+2,y-3.9,v));y-=6;}line(0,y,xs.at(-1),y);for(const x of xs)line(x,top,x,y);y-=12;}for(const d of tables){text(0,y,'SAR - PLANILHA DE CALCULO DE HIDRANTES | '+d.titulo,3);y-=6;text(0,y,source);y-=6;text(0,y,'Escala grafica da tabela: unidades em mm; inserir/ajustar na prancha.');y-=8;text(0,y,d.semCredito?'Pressao acumulada ate a RTI; ultima linha: Q total e H de projeto sem credito da coluna de agua.':'Pressao requerida acumulada ate a RTI; ultima linha: Q total e H necessaria referida ao nivel da agua.');y-=6;draw(headersPrancha,d.rows);text(0,y,'DESEMPENHO DOS HIDRANTES - Q POTENCIAL NAO SOMAR AO CENARIO');y-=6;draw(headersDesempenho,d.desempenho);draw(['No','P calculada (mca)','P recomposta (mca)','Residuo max (mca)','DP caminhos (mca)'],d.checks);y-=10;}put(0,'ENDSEC',0,'EOF');const url=URL.createObjectURL(new Blob([pairs.join('\r\n')+'\r\n'],{type:'application/dxf'}));const a=create('a');a.href=url;a.download='SAR_Hidrantes_Planilha_Governante.dxf';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);}

function renderAutoAudit(host,r){
 const x=box('Conexões consideradas automaticamente — conferir');const by=new Map(r.resultado_altura_governante.trechos.map(t=>[t.id,t]));
 x.append(table(['Trecho','Conexão','Origem','Leq unitário (m)'],r.conexoes_automaticas.map(t=>[t.trecho,t.conexao+(t.conexao_original?' (corrigida)':''),t.origem,by.get(t.trecho)?.conexoes?.find(c=>c.conexao===t.conexao)?.leq_unitario_m==null?'—':fmt(by.get(t.trecho).conexoes.find(c=>c.conexao===t.conexao).leq_unitario_m)])));
 const term=(r.entrada_hidraulica?.hidrantes||[]).flatMap(h=>(h.conexoes_terminais||[]).map(c=>[h.id,h.no,c.conexao,c.quantidade]));
 if(term.length)x.append(create('h3','Conexões terminais — além da válvula angular'),table(['Expedição','Nó','Conexão','Quantidade'],term));
 if(r.referencia_valvula_angular){const v=r.referencia_valvula_angular;x.append(create('p',`Válvula angular terminal — ${v.material} · ${v.norma} · ${v.modo_exibicao} · DN${v.dn_mm} · DI ${fmt(v.diametro_interno_mm)} mm · C ${v.fator_c}. A referência hidráulica não é uma especificação da válvula.`, 'sm-note'));}host.append(x);
}
function editarConexoes(g,cat,sig,cs,p,r){
 content.replaceChildren();const x=box('Conferir e corrigir conexões');x.append(create('p','As substituições ficam vinculadas ao trecho e à origem. A geometria e a biblioteca não são alteradas; o novo cálculo utiliza as conexões corrigidas. Para retirar/adicionar peças, altere o lançamento ou utilize o modo avançado.','sm-note'));
 const names=[...new Set(cat.perdas.filter(l=>l.ativo===true).map(l=>l.conexao))].filter(n=>!/(valvula angular|reservatorio|reducao|ampliacao)/.test(norm(n))).sort((a,b)=>a.localeCompare(b,'pt-BR'));const items=[];
 for(const a of r.conexoes_automaticas){const original=a.conexao_original||a.conexao;const s=select([[a.conexao,a.conexao],...names.filter(n=>n!==a.conexao).map(n=>[n,n])]);s.value=a.conexao;s.disabled=/saida rti|reducao|ampliacao/.test(norm(a.origem+' '+original));x.append(row(create('p',a.trecho+' · '+a.origem),field('Conexão',s)));items.push({a,original,s});}
 const status=create('p','','sm-status');x.append(button('Aplicar correções e recalcular',()=>{if(sig!==signature()){status.textContent='Rede alterada. Reabra o cálculo.';return;}const ajustes_conexoes=items.filter(i=>!i.s.disabled&&i.s.value!==i.original).map(i=>({trecho:i.a.trecho,origem:i.a.origem,conexao_original:i.original,conexao:i.s.value}));if(ajustes_conexoes.some(i=>!i.conexao)){status.textContent='Selecione a conexão corrigida.';return;}quickRun(g,cat,sig,cs,{...p,ajustes_conexoes});}),button('Voltar aos resultados',()=>{content.replaceChildren();showMulti(content,r,{criterios:p});renderAutoAudit(content,r);content.prepend(button('Corrigir conexões e recalcular',()=>editarConexoes(g,cat,sig,cs,p,r)),button('Alterar critérios gerais',()=>{quickSaved=null;quickForm(g,cat,sig);}));}),status);content.append(x);
}
const pump=document.querySelector('#aba6');let pumpHost=null;
if(pump){pumpHost=create('div');pump.append(pumpHost);}
function showPump(r,p,cat){if(!pumpHost)return;pumpHost.replaceChildren();const x=box('Dimensionamento hidráulico do conjunto motobomba');const q=r.cenarios.find(c=>c.id===r.cenario_vazao_governante);if(q){const k=grid();k.classList.add('sm-pump-kpis');const cv=potenciaProjeto(q);const comercial=[.5,.75,1,1.5,2,3,4,5,6,7.5,10,12.5,15,20,25,30,40,50,60,75,100,125,150,175,200,250,300,350,400,450,500].find(v=>Number.isFinite(cv)&&v>=cv);for(const [name,value] of [['Vazão total do sistema',[fmt(q.vazao_operacao_lpm)+' L/min',fmt(q.vazao_operacao_lpm*.06)+' m³/h',fmt(q.vazao_operacao_lpm/3.785411784)+' gpm']],['Altura manométrica',[fmt(alturaProjeto(r))+' m.c.a.',fmt(alturaProjeto(r)*.0980665)+' bar',fmt(alturaProjeto(r)*9806.65/6894.757293168)+' psi']],['Rendimento adotado',fmt(p.rendimento_bomba_pct)+' %'],[Number.isFinite(q.potencia_dimensionamento_cv)?'Potência de eixo de projeto':'Potência de eixo teórica',fmt(cv)+' cv'],['Potência comercial de partida',comercial==null?'A selecionar':fmt(comercial)+' cv']]){const card=create('div',null,'sm-kpi');card.append(create('span',name,'sm-kpi-title'));for(const v of Array.isArray(value)?value:[value]){const line=create('strong',v);if(v.endsWith(' gpm'))line.append(create('small',' (US)'));card.append(line);}if(name==='Potência comercial de partida'){const note=create('small','Referência inicial, não seleção do motor. Confirme rendimento e potência máxima absorvida em toda a faixa da curva.','sm-note');note.style.cssText='font-size:10px;line-height:1.3;margin-top:4px;text-align:center;font-weight:400';card.append(note);}k.append(card);}x.append(k,create('p','Cenário '+q.id+' · '+q.hidrantes.join(' + '),'sm-note'));}pumpHost.append(x);if(q){appendPumpChecks(pumpHost,r,p,q);}}

function suctionSuggestion(host,r){
 const title=create('h4','Dimensionamento da sucção');title.style.cssText='margin:0 0 8px;color:#175338';host.append(title);
 const s=r.dimensionamento_succao;
 if(!s?.aplicado){host.append(create('p','Sucção não dimensionada. Indique uma única bomba e RTI e recalcule no modo automático.','sm-warn'));return;}
 host.append(create('p','Recalque imediato: '+s.recalque+' · DN '+s.recalque_dn_mm+' ('+s.recalque_dn_pol+'"'+')','sm-note'),
  table(['Trecho de sucção','DN / bitola','Vazão máxima (L/min)','Velocidade máxima / limite (m/s)'],
   s.trechos_dimensionados.map(t=>[t.id,'DN '+t.dn_mm+' / '+t.dn_pol+'"',fmt(t.vazao_max_lpm),fmt(t.velocidade_max_ms)+' / '+fmt(t.velocidade_limite_ms)])));
 const v=r.resultado_vazao_governante?.succao;
 if(v){
  host.append(table(['Condição no cenário de vazão governante','Resultado'],[['Perda de carga na sucção',fmt(v.perda_total_mca)+' m.c.a.'],['Pressão estimada na entrada da bomba',fmt(v.pressao_entrada_bomba_mca)+' m.c.a.'],['Pressão estimada na saída da bomba',fmt(v.pressao_saida_bomba_mca)+' m.c.a.']]));
  host.append(create('p','Pressões estimadas sem separar a carga cinética.','sm-note'));
 }
}
function desenharEsquemaSuccao(canvas,nivel,eixo){
 const c=canvas.getContext('2d');if(!c)return;
 const valid=Number.isFinite(nivel)&&Number.isFinite(eixo),h=valid?nivel-eixo:0;
 const pos=valid&&h>1e-8,neg=valid&&h< -1e-8;
 const water=pos?105:neg?191:145,axis=pos?200:neg?118:145;
 const color='#164b38',muted='#52685d',blue='#1978ab',edge='#527267';
 const line=(points,stroke=color,width=2,dashed=false)=>{c.beginPath();c.setLineDash(dashed?[7,6]:[]);c.strokeStyle=stroke;c.lineWidth=width;for(let i=0;i<points.length;i++){const [x,y]=points[i];i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();c.setLineDash([]);};
 const label=(s,x,y,{size=19,bold=false,align='left',fill=color}={})=>{c.font=(bold?'600 ':'400 ')+size+'px "Segoe UI", Arial, sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=fill;c.fillText(s,x,y);};
 const arrow=(x,y,dx,dy,fill=color)=>{const l=Math.hypot(dx,dy);if(!l)return;dx/=l;dy/=l;c.beginPath();c.fillStyle=fill;c.moveTo(x,y);c.lineTo(x-10*dx+5*dy,y-10*dy-5*dx);c.lineTo(x-10*dx-5*dy,y-10*dy+5*dx);c.closePath();c.fill();};
 const val=v=>Number.isFinite(v)?fmt(v)+' m':'—';
 c.clearRect(0,0,800,340);c.fillStyle='#fff';c.fillRect(0,0,800,340);
 label('Reservatório (RTI)',46,31,{size:21,bold:true});
 label('Conjunto motobomba',388,31,{size:21,bold:true});
 label('Nível mínimo: '+val(nivel),46,56,{size:17,fill:muted});
 label('Cota do eixo: '+val(eixo),388,56,{size:17,fill:muted});
 // Caixa, superfície livre e cotas esquemáticas (não em escala).
 c.fillStyle='#d9edf8';c.fillRect(47,water,222,253-water);
 line([[46,78],[46,253],[270,253],[270,78]],edge,3);
 line([[47,water],[269,water]],blue,2.5);
 line([[270,water],[705,water]],blue,1.5,true);
 line([[425,axis],[705,axis]],edge,1.5,true);
 label('ÁGUA',158,(water+253)/2,{size:17,align:'center',fill:'#226789',bold:true});
 // Percurso simbólico de sucção, não representa a instalação real.
 line([[270,232],[345,232],[345,axis],[441,axis]],color,6);
 arrow(327,232,1,0,color);
 label('Sucção',290,268,{size:16,fill:muted});
 c.beginPath();c.arc(467,axis,27,0,Math.PI*2);c.fillStyle='#f1f7f0';c.fill();c.strokeStyle=color;c.lineWidth=3;c.stroke();
 c.beginPath();c.arc(467,axis,8,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=2;c.stroke();
 line([[467,axis-27],[467,axis-43],[520,axis-43]],color,6);
 arrow(520,axis-43,1,0,color);
 label('Bomba',467,axis+48,{size:17,bold:true,align:'center'});
 // Identifica cada cota sobre a sua própria linha de referência.
 if(Number.isFinite(nivel))label('Cota água: '+val(nivel),664,water-12,{size:15,bold:true,align:'right',fill:blue});
 if(Number.isFinite(eixo))label('Cota eixo: '+val(eixo),664,axis+(pos||neg?-12:14),{size:15,bold:true,align:'right',fill:color});
 if(pos||neg){
  line([[684,water],[684,axis]],color,2);
  arrow(684,water,0,water-axis,color);arrow(684,axis,0,axis-water,color);
  label('h estática',697,(water+axis)/2-11,{size:15,bold:true});
  label((h>0?'+':'')+fmt(h)+' m',697,(water+axis)/2+11,{size:15,bold:true});
 }else label(valid?'h = 0,00 m':'Cotas pendentes',731,axis+18,{size:13,align:'center',bold:true});
 const desc=valid?'Carga estática = '+fmt(nivel)+' − ('+fmt(eixo)+') = '+(h>0?'+':'')+fmt(h)+' m':'Carga estática = nível mínimo da água − cota do eixo';
 label(desc,400,304,{size:18,bold:true,align:'center'});
 label('Esquemático · mesma referência altimétrica · sem escala',400,326,{size:14,align:'center',fill:muted});
 canvas.setAttribute('aria-label','Esquema de sucção. '+desc+(valid?(pos?' (positiva)':neg?' (negativa)':' (cotas coincidentes)'):''));
}
function appendPumpChecks(host,r,p,q){
 const s=box('Seleção da bomba — premissas preliminares');const qn=input('','Q nominal da bomba (L/min)'),hn=input('','H nominal da bomba (m.c.a.)');const real150=input('','H catálogo a 150%'),shut=input('','H catálogo em Q=0');const out=create('div');for(const [e,k] of [[qn,'qn'],[hn,'hn'],[real150,'h150'],[shut,'shutoff']])e.dataset.pumpKey=k;
 s.append(create('p','Ponto de demanda do projeto não é necessariamente o nominal da bomba comercial. Informe valores de placa e curva. Critérios de referência NBR 16704:2019, sujeitos à conferência da edição aplicável. Faixa 70–120% é preferencial, não aprovação.','sm-note'),row(field('Vazão nominal Qn (L/min)',qn),field('Altura nominal Hn (m.c.a.)',hn),field('Altura da curva a 150% Qn (m.c.a.)',real150),field('Shutoff da curva (m.c.a.)',shut)),out);
 function update(){out.replaceChildren();try{if(!qn.value.trim()||!hn.value.trim()){out.append(create('p','Pendente: informe a vazão e altura nominais do fabricante.','sm-warn'));return;}const Q=numeric(qn.value,'Qn',.01,100000),H=numeric(hn.value,'Hn',.01,10000);out.append(table(['Condição','Referência'],[['Faixa preferencial',fmt(.7*Q)+' a '+fmt(1.2*Q)+' L/min'],['150% de Qn',fmt(1.5*Q)+' L/min'],['H mínima a 150%',fmt(.65*H)+' m.c.a.'],['Shutoff máximo (140% Hn)',fmt(1.4*H)+' m.c.a.']]));if(q.vazao_operacao_lpm>1.5*Q)out.append(create('p','Demanda acima de 150% da vazão nominal.','sm-err'));if(real150.value.trim()&&shut.value.trim()){const h150=numeric(real150.value,'H a 150%',0,10000),h0=numeric(shut.value,'Shutoff',0,10000);out.append(create('p',h150>=.65*H&&h0<=1.4*H?'Os dois pontos informados atendem aos limites de referência. Falta verificar toda a curva, pressão máxima do sistema e potência.':'Um ou mais pontos da curva não atendem aos limites de referência.',h150>=.65*H&&h0<=1.4*H?'sm-ok':'sm-err'));}else out.append(create('p','Pendente: pontos reais da curva a 150% e vazão zero.','sm-warn'));}catch(e){out.append(create('p',e.message,'sm-err'));}}
 appendJockey(host,r,p,shut);
 s.addEventListener('input',update);update();host.append(s);
 const n=box('NPSH disponível — reservatório aberto (verificação independente)');
 const g=readGraph();const pumps=[...new Set([...(g?.nodes||[]).filter(a=>a.type==='B').map(a=>a.id),...(g?.equipment||[]).filter(a=>a.tipo==='bomba'&&a.targetKind==='node').map(a=>a.targetId)])];const pumpNode=pumps.length===1?g.nodes.find(a=>a.id===pumps[0]):null;
 const v=r.dimensionamento_succao?.aplicado?r.resultado_vazao_governante?.succao:null;
 const perdaCalculada=Number.isFinite(v?.perda_total_mca)&&v.perda_total_mca>=0?v.perda_total_mca:null;
 const perdaInicial=perdaCalculada===null?'':fmt(perdaCalculada);
 let perdaAutomatica=perdaCalculada!==null;
 const alt=input('','Altitude real do local'),temp=input('20'),level=input(Number.isFinite(v?.nivel_agua_m)?fmt(v.nivel_agua_m):p.nivel_agua_m??''),
 axis=input(Number.isFinite(v?.cota_bomba_m)?fmt(v.cota_bomba_m):pumpNode?Number(pumpNode.z.toFixed(9)):''),
 loss=input(perdaInicial,'Perdas reais de sucção'),nr=input('','NPSHr catálogo'),margin=input('0,50');
 // As cotas são mostradas com precisão suficiente para não perder o valor original.
 for(const [e,val] of [[level,v?.nivel_agua_m],[axis,v?.cota_bomba_m]])if(Number.isFinite(val))e.value=val.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:9,useGrouping:false});
 const altNota=create('p','Informe a altitude real da obra.','sm-note');altNota.setAttribute('role','status');
 const perdaNota=create('p','','sm-note');
 const nout=create('div');
 for(const [e,k] of [[alt,'alt'],[temp,'temp'],[level,'level'],[axis,'axis'],[loss,'loss'],[nr,'npshr'],[margin,'margin']])e.dataset.pumpKey=k;
 const canvas=create('canvas');canvas.width=800;canvas.height=340;canvas.setAttribute('role','img');canvas.style.cssText='width:100%;height:auto;display:block;background:#fff;border:1px solid #d4e0d5;border-radius:7px';
 const esquema=create('div');esquema.style.cssText='min-width:0;';esquema.append(canvas);
 const dupla=create('div');dupla.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%, 420px),1fr));gap:12px;align-items:start';dupla.append(esquema,nout);
 const vazaoRef=Number.isFinite(q.vazao_operacao_lpm)?'Vazão do cenário: '+fmt(q.vazao_operacao_lpm)+' L/min. ':'';
 function notaPerda(){perdaNota.textContent=vazaoRef+(perdaAutomatica?'Perda de sucção importada do cenário; cálculo usa o valor sem arredondamento.':'Informe a perda real para a vazão de análise.')+' Confira perda e NPSHr na mesma vazão.';}
 notaPerda();
 loss.addEventListener('input',e=>{
  // JSONs anteriores com valor vazio recebem a sugestão. Valor manual
  // existente é preservado; digitação do usuário deixa de usar a perda automática.
  if(!e.isTrusted&&loss.value.trim()===''&&perdaCalculada!==null){loss.value=perdaInicial;perdaAutomatica=true;}
  else perdaAutomatica=perdaCalculada!==null&&!e.isTrusted&&loss.value===perdaInicial;
  notaPerda();
 });
 suctionSuggestion(n,r);
 n.append(perdaNota,row(field('Altitude (m s.n.m.)',alt),field('Temperatura água (°C)',temp),field('Nível mínimo da água (m)',level),field('Cota eixo da bomba (m)',axis),field('Perdas de sucção (m)',loss),field('NPSHr (m) Bomba',nr),field('Margem adotada (m)',margin)),altNota,dupla);
 function np(){
  nout.replaceChildren();
  let zn=null,zb=null;
  try{zn=numeric(level.value,'Nível',-10000,10000);}catch(_){}
  try{zb=numeric(axis.value,'Eixo',-10000,10000);}catch(_){}
  try{desenharEsquemaSuccao(canvas,zn,zb);}catch(_){canvas.setAttribute('aria-label','Esquema indisponível. Carga estática = nível mínimo da água − cota do eixo.');}
  try{
   const required=[alt,temp,level,axis,loss,margin];
   if(required.some(e=>!e.value.trim())){nout.append(create('p','Pendente: complete altitude, temperatura, cotas, perdas e margem.','sm-warn'));return;}
   const a=numeric(alt.value,'Altitude',-500,5000),T=numeric(temp.value,'Temperatura',0,60),staticHead=numeric(level.value,'Nível',-10000,10000)-numeric(axis.value,'Eixo',-10000,10000),hf=perdaAutomatica&&loss.value===perdaInicial?perdaCalculada:numeric(loss.value,'Perdas',0,10000),m=numeric(margin.value,'Margem',0,100);
   const ha=101325*Math.pow(1-2.25577e-5*a,5.25588)/9806.65;
   const hv=610.78*Math.exp(17.2694*T/(T+237.29))/9806.65;
   const d=ha+staticHead-hv-hf;
   nout.append(table(['Parâmetro','Resultado'],[['Carga atmosférica aproximada',fmt(ha)+' m'],['Carga de vapor aproximada',fmt(hv)+' m'],['Carga estática de sucção',fmt(staticHead)+' m · '+(staticHead<0?'negativa':staticHead>0?'positiva':'nível coincidente')],['NPSH disponível estimado',fmt(d)+' m']]));
   const limite=d-m;
   if(!nr.value.trim()){
    if(limite<=0){nout.append(create('p','Não há NPSHr positivo admissível com a margem adotada. Revise as condições de sucção.','sm-err'));return;}
    // Limite exibido com 2 casas, arredondado para baixo (seleção conservadora).
    const admissivel=Math.floor(limite*100)/100;
    const indicacao=create('div');
    indicacao.style.cssText='background:#e2f0e5;color:#175338;padding:16px 12px;border-radius:7px;text-align:center;display:flex;flex-direction:column;gap:10px;margin-top:8px;';
    const tituloLimite=create('div','NPSHr máximo admissível da bomba');
    tituloLimite.style.cssText='font-size:15px;font-weight:600;line-height:1.3';
    const valorLimite=create('strong',fmt(admissivel)+' m');
    valorLimite.style.cssText='font-size:24px;line-height:1.2;font-weight:700;color:#175338';
    const notaLimite=create('div','Na vazão analisada, considerando a margem adotada.');
    notaLimite.style.cssText='font-size:13px;line-height:1.4;font-weight:400';
    indicacao.append(tituloLimite,valorLimite,notaLimite);
    nout.append(indicacao,create('p','Limite estimado de NPSH; confira a curva do fabricante.','sm-note'));return;
   }
   const req=numeric(nr.value,'NPSHr',0,1000)+m;
   nout.append(create('p','NPSHr + margem: '+fmt(req)+' m. '+(d>=req?'Atende à comparação informada.':'Não atende à comparação informada.')+' Não constitui aprovação do sistema de sucção.',d>=req?'sm-ok':'sm-err'));
  }catch(e){nout.append(create('p',e.message,'sm-err'));}
 }
 n.addEventListener('input',np);np();host.append(n);
 window.SARHidrantesMunicipios?.vincularAltitude?.(alt,altNota,np);
 try{window.SARHidrantesBombasK24?.mount?.(host,{r,api,pumpValues,basis:studyBasis(),historico:!!last?.historico,current:()=>{stale();return last?.r===r;},sync:(m,c)=>{
  for(const [e,val] of [[qn,m.vazao_nominal_lpm],[hn,m.altura_nominal_mca],[real150,c.h150],[shut,c.h0]]){e.value=Number.isFinite(val)?String(val).replace('.',','):'';e.dispatchEvent(new Event('input',{bubbles:true}));}
 }});}catch(e){host.append(create('p','Curva comercial indisponível: '+e.message,'sm-note'));}

}
// IT 22/2026, C.1.15 e C.1.15.1: 20 L/min é limite, pressão máxima igual ao shutoff da principal.
function appendJockey(host,r,p,shut){
 const j=box('Bomba Jockey — acionamento e pressurização');
 const ac=window.SARHidrantesConfiguracoes?.coletar?.()?.acionamento||'';
 const count=Number(r.terminais_instalados);
 j.append(create('p',`Expedições no cálculo: ${r.terminais_instalados}. Acionamento: ${ac==='jockey'?'Automático com Jockey':ac==='manual'?'Manual por botoeiras':'A definir na Aba 03'}.`,'sm-note'));
 if(count>6||ac==='jockey'){
  j.append(create('p',count>6?'Mais de seis saídas: Jockey obrigatória, exceto reservatório elevado (IT 22/2026 C.1.15). Confirme o tipo de RTI.':'Jockey prevista conforme a opção de acionamento adotada na Aba 03.','sm-note'));
  const jq=input('20'),jh=input(''),je=input('50'),jo=create('div'),jon=input(''),joff=input(''),mainOn=input('');
  for(const [e,k] of [[jon,'jockey_liga'],[joff,'jockey_desliga'],[mainOn,'principal_liga']])e.dataset.pumpKey=k;
  const edited=new Set();for(const e of [jon,joff,mainOn])e.addEventListener('input',()=>edited.add(e));
  jq.dataset.pumpKey='jockey_q';je.dataset.pumpKey='jockey_eta';
  jh.readOnly=true;
  j.append(row(field('Vazão adotada (L/min) — máx. 20',jq),field('Pressão de referência da Jockey (m.c.a.)',jh),field('Rendimento (%)',je)),row(field('Partida Jockey (m.c.a.)',jon),field('Desligamento Jockey (m.c.a.)',joff),field('Partida principal (m.c.a.)',mainOn)),create('p','Sugestões editáveis: diferencial inicial liga/desliga Jockey 5 m.c.a. (adotado para referência, não requisito normativo); diferença entre partidas 10 m.c.a. Confirmar cotas/pressões locais dos pressostatos. Desligamento da principal somente manual.','sm-note'),button('Restaurar sugestões',()=>{edited.clear();upd();}),jo);
  const upd=()=>{jo.replaceChildren();jh.value='';try{
   const actual=shut.value.trim()!=='';
   const H=actual?numeric(shut.value,'Shutoff da bomba principal',.01,10000):numeric(alturaProjeto(r),'Altura manométrica principal',.01,10000);
   jh.value=fmt(H);
   for(const [e,v] of [[joff,H],[jon,H-5],[mainOn,H-15]])if(!edited.has(e))e.value=v>0?fmt(v):'';
   const Q=numeric(jq.value,'Vazão Jockey',.01,20),eta=numeric(je.value,'Rendimento Jockey',.01,100)/100;
   const kw=Q/60000*9.80665*H/eta;
   jo.append(create('p','Potência de eixo teórica: '+fmt(kw)+' kW · '+fmt(kw/.73549875)+' cv.','sm-note'));
   jo.append(create('p',actual?'Referência vinculada ao shut-off informado da bomba principal (C.1.15.1). Confira a curva da Jockey.':'Pressão de cálculo adotada apenas como referência. A pressão máxima da Jockey não deve exceder o shut-off real da bomba principal; confirme antes da seleção.','sm-note'));
   if([jon,joff,mainOn].every(e=>e.value.trim())){
    const on=numeric(jon.value,'Partida Jockey',.01,10000),off=numeric(joff.value,'Desligamento Jockey',.01,10000),mp=numeric(mainOn.value,'Partida principal',.01,10000);
    const ok=off>on&&on>mp&&(!actual||off<=H+1e-8);
    jo.append(create('p',ok?'Sequência sugerida/informada: diferença entre partidas '+fmt(on-mp)+' m.c.a. Confirme referência manométrica e ajustes.':'Revise a sequência de partidas/desligamento e o limite de shut-off informado.',ok?'sm-note':'sm-err'));
   }else jo.append(create('p','Defina pressões positivas e coerentes para concluir a sugestão.','sm-warn'));
  }catch(e){jo.append(create('p',e.message,'sm-err'));}};
  j.addEventListener('input',upd);shut.addEventListener('input',upd);upd();
 }else j.append(create('p','Jockey opcional conforme configuração e norma. Para prever uma, selecione o acionamento correspondente na Aba 03.','sm-note'));
 host.append(j);
}
function paintCalculated(rows,cat,audit=[]){try{const tubes=new Map((cat?.tubos||[]).map(t=>[String(t.id),t]));const display=(rows||[]).map(r=>({...r,material_exibicao:tubes.get(String(r.tubo_id))?.material||null}));document.getElementById('sar-aba04-frame')?.contentWindow?.SARHidrantesAba04?.mostrarCalculo?.(display,audit);}catch(_){}}
async function quickRun(g,cat,sig,cs,p){
 if(busy)return;const b=quickBase(g,cat);if(!Array.isArray(p.serie)||!b.groups.has(JSON.stringify(p.serie)))throw Error('A família padrão não resolve todos os trechos. Reabra os critérios.');if(b.redeDN&&Number(p.dn_min)!==b.redeDN)throw Error('DN selecionado na Aba 03 alterado. Reabra os critérios.');const qs=quickSignature();busy=true;open.disabled=true;clearResult();content.replaceChildren(create('p','Dimensionando a rede e analisando todos os cenários…','sm-note'));try{
  const rti=rtiCriteria(g);if(rti){p={...p,nivel_agua_m:rti.nivel_agua_m,saida_rti:rti.saida_rti};}
  const request={rede:{nodes:g.nodes,segments:g.segments,equipment:g.equipment||[]},configuracoes:cs,criterios:p};
  const r=await api('calcular_automatico',request);
  if(!dlg.open||sig!==signature()||qs!==quickSignature())throw Error('Rede alterada ou janela fechada. Resultado descartado.');
  if(!r?.analise_exaustiva_concluida||!Array.isArray(r.conexoes_automaticas)||!r.entrada_hidraulica||!r.limites_pressao)throw Error('Resposta REV03A inválida. Confirme deploy do backend.');
  if(r.dimensionamento_succao?.aplicado&&r.modo==='dimensionar'&&(!Number.isFinite(r.altura_dimensionamento_mca)||r.criterio_altura_dimensionamento!=='sem_credito_coluna_rti'))throw Error('Atualize o backend para REV03E5K6 e recalcule.');
  content.replaceChildren(create('p','Conferindo a capacidade potencial dos ramais fechados…','sm-note'));
  await calcularRamaisPotenciais(r,()=>dlg.open&&sig===signature()&&qs===quickSignature());
  if(!dlg.open||sig!==signature()||qs!==quickSignature())throw Error('Rede alterada ou janela fechada. Resultado descartado.');
  quickSaved={key:qs,p};criteriosImportados=structuredClone(p);last={sig,payload:request,r,cat:{tubos:cat.tubos,perdas:cat.perdas,esguichos:cat.esguichos},salvo_em:new Date().toISOString()};badge.textContent='REV03A · '+r.quantidade_cenarios+' cenários · '+fmt(alturaProjeto(r))+' m.c.a.';
  if(originalTable)originalTable.hidden=true;showMulti(resultHost,r,request);renderAutoAudit(resultHost,r);renderPranchas(resultHost,r,cat,request.criterios);showMulti(content,r,request);renderAutoAudit(content,r);showPump(r,p,cat);paintCalculated(r.rede_comum,cat,r.conexoes_automaticas);
  content.prepend(button('Alterar critérios gerais',()=>{quickSaved=null;quickForm(g,cat,sig);}),button('Corrigir conexões e recalcular',()=>editarConexoes(g,cat,sig,cs,p,r)),button('Configurações avançadas',()=>montar(g,cat,sig)));
 }catch(e){quickSaved=null;clearResult();content.replaceChildren(create('p',e.message,'sm-err'),button('Rever critérios gerais',()=>{try{quickForm(g,cat,sig);}catch(err){content.prepend(create('p',err.message,'sm-err'));}}),button('Configurações avançadas',()=>montar(g,cat,sig)));}finally{busy=false;open.disabled=false;}
}

})();

