/* SAR K24 — entregáveis exclusivamente dos resultados existentes.
 * DXF 2D esquemático e 3D em mm (eixos, não sólidos); XLSX numérico;
 * memorial SAR imprimível. Nenhum cálculo hidráulico é substituído.
 */
(()=>{'use strict';
const nn=v=>v!==null&&v!==undefined&&String(v).trim()!==''&&Number.isFinite(Number(v))?Number(v):null;
const f=(v,d=2)=>nn(v)==null?'—':Number(v).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const safe=s=>String(s??'').replace(/[\u0000-\u001f]/g,' ').trim();
const xml=s=>String(s??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[x]));
const dxfText=s=>safe(s).replace(/½/g,' 1/2').replace(/¼/g,' 1/4').replace(/¾/g,' 3/4').replace(/Ø/g,'D').replace(/Δ/g,'D').replace(/→/g,'>').replace(/−/g,'-').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7e]/g,' ');
const tag=(t,s,cls)=>{const n=document.createElement(t);if(s!==undefined&&s!==null)n.textContent=s;if(cls)n.className=cls;return n;};
const save=(name,data,type)=>{const b=data instanceof Blob?data:new Blob([data],{type}),url=URL.createObjectURL(b),a=tag('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);};
const common=(r,cat)=>new Map((r.rede_comum||[]).map(t=>[String(t.id),{...t,cat:cat.tubos.find(c=>String(c.id)===String(t.tubo_id))}]));
const ctxRoot=(r)=>r.resultado_altura_governante?.fonte?.no||r.entrada_hidraulica?.fonte_no;
function geom(g,r,cat){
 if(!g||!Array.isArray(g.nodes)||!Array.isArray(g.segments)||!g.segments.length)throw Error('Rede não disponível.');
 const nodes=new Map(g.nodes.map(n=>[String(n.id),n])),cal=common(r,cat),adj=new Map(g.nodes.map(n=>[String(n.id),[]])),segments=[];
 if(cal.size!==g.segments.length)throw Error('Rede e resultado não correspondem. Recalcule.');
 for(const t of g.segments){const a=nodes.get(String(t.from)),b=nodes.get(String(t.to)),c=cal.get(String(t.id)),L=nn(t.comprimento);if(!a||!b||!c||L===null||L<=0)throw Error('Trecho inválido: '+t.id);
  const dx=nn(b.x)-nn(a.x),dy=nn(b.y)-nn(a.y),dz=nn(b.z)-nn(a.z);if([a,b].some(n=>['x','y','z'].some(k=>nn(n[k])===null)))throw Error('Cotas inválidas em '+t.id);
  const len=Math.hypot(dx,dy,dz),v=[dx,dy,dz],axes=v.map((x,i)=>Math.abs(x)>Math.max(1e-8,len*.001)?i:-1).filter(i=>i>=0);
  if(axes.length!==1)throw Error('Trecho sem eixo ortogonal definido: '+t.id+'. Use a exportação de planilhas ou revise o desenho.');
  const axis=axes[0];if(axis===2&&Math.abs(Math.abs(dz)-L)>1e-6||axis!==2&&Math.abs(dz)>1e-7)throw Error('Comprimento/desnível incompatível: '+t.id);
  const dv=[0,0,0];dv[axis]=Math.sign(v[axis])*L;
  adj.get(String(a.id)).push({to:String(b.id),id:String(t.id),dv});adj.get(String(b.id)).push({to:String(a.id),id:String(t.id),dv:dv.map(x=>-x)});
  segments.push({id:String(t.id),a:String(a.id),b:String(b.id),L,cat:c.cat,dn:c.dn_mm,pol:c.dn_pol,source:t});
 }
 const root=String(ctxRoot(r)),n=nodes.get(root);if(!n)throw Error('RTI não localizada.');
 const coords=new Map([[root,[0,0,nn(n.z)]]]),queue=[root];
 for(const id of queue){for(const e of adj.get(id)||[]){const a=coords.get(id),b=a.map((x,i)=>x+e.dv[i]);if(coords.has(e.to)){if(Math.hypot(...b.map((x,i)=>x-coords.get(e.to)[i]))>1e-6)throw Error('Geometria incoerente em '+e.id);continue;}if(Math.abs(b[2]-nn(nodes.get(e.to).z))>1e-6)throw Error('Cota divergente em '+e.to);coords.set(e.to,b);queue.push(e.to);}}
 for(const n of g.nodes){const id=String(n.id);if(n.attachedToNode){const p=coords.get(String(n.attachedToNode));if(!p)throw Error('Hidrante vinculado sem nó: '+id);coords.set(id,p.slice());}if(!coords.has(id))throw Error('Nó desconectado: '+id);}
 return {nodes,coords,segments,adj,cal};
}
function materials(g,r,cat,criteria={},pump={},comercial=null){
 const cm=common(r,cat),sg=new Map((g.segments||[]).map(t=>[String(t.id),t])),eq=new Map((g.equipment||[]).map(e=>[String(e.id),e])),nd=new Map((g.nodes||[]).map(n=>[String(n.id),n]));
 const grouped=new Map(),pieces=[],pending=[],seen=new Set();
 function group(category,desc,mat,dn,unit,qty,refs,note=''){
  if(!(Number.isFinite(qty)&&qty>0))return;const k=JSON.stringify([category,desc,mat,dn,unit,note]);
  let o=grouped.get(k);if(!o){o={category,desc,mat,dn,unit,qty:0,refs:[],note};grouped.set(k,o);}o.qty+=qty;o.refs.push(...refs);
 }
 function dns(id,kind){const ids=kind==='segment'?[id]:[...sg.values()].filter(t=>String(t.from)===id||String(t.to)===id).map(t=>String(t.id));const ds=ids.map(x=>cm.get(x)?.dn_mm).filter(v=>nn(v)!==null);return ds.length?[...new Set(ds.map(Number))].sort((a,b)=>a-b).map(v=>'DN '+v).join(' / '):'A conferir';}
 function spec(id,kind){const ids=kind==='segment'?[id]:[...sg.values()].filter(t=>String(t.from)===id||String(t.to)===id).map(t=>String(t.id));return [...new Set(ids.map(i=>cm.get(i)?.cat?.material).filter(Boolean))].join(' / ')||'A conferir';}
 function piece(key,desc,kind,id,refs,qty=1,note='',dnOverride=null){
  if(seen.has(key))return;seen.add(key);const dn=dnOverride||dns(id,kind),mat=spec(id,kind);
  const category=/valvula|registro|reten/.test(norm(desc))?'Válvulas':'Conexões';pieces.push({key,desc,kind,id,qty,dn,note,refs});
  group(category,desc,category==='Válvulas'?'A conferir':mat,dn,'un',qty,refs,note||(category==='Válvulas'?'Material da peça a conferir.':''));
 }
 for(const t of g.segments||[]){const a=cm.get(String(t.id)),L=nn(t.comprimento);if(!a||!a.cat||L===null||L<=0){pending.push('Tubulação '+t.id+': material/comprimento não confirmado.');continue;}const c=a.cat;group('Tubulações','Tubo — '+[c.norma,c.modo_exibicao].filter(Boolean).join(' · '),c.material,'DN '+a.dn_mm+(a.dn_pol?' / '+a.dn_pol+'"':''),'m',L,[t.id]);}
 const tee=s=>/^te\b|^tee\b/.test(norm(s)),terminal=r.entrada_hidraulica?.hidrantes||[];
 const hydCount=new Map();for(const h of terminal)hydCount.set(String(h.no),(hydCount.get(String(h.no))||0)+1);
 for(const a of r.conexoes_automaticas||[]){
  const name=String(a.conexao??''),origin=String(a.origem??''),base=origin.split(/\s*·\s*/)[0].trim(),e=eq.get(base),n=nd.get(base);
  if(/saida (de )?reservatorio|saida rti/.test(norm(name+' '+origin)))continue; // perda de entrada não é peça de aquisição.
  if(!e&&!n){pending.push(a.trecho+': localização física não identificada para '+name+'.');continue;}
  const kind=e?.targetKind||'node',id=String(e?.targetId||base);
  if(tee(name)&&kind==='node'){
   const double=hydCount.get(id)>1,degree=[...sg.values()].filter(t=>String(t.from)===id||String(t.to)===id).length;
   const note=double?'Arranjo duplo: quantidade física e DNs a conferir conforme montagem.':degree===3&&new Set(dns(id,kind).split(' / ')).size>1?'DNs incidentes; conferir tê redutor e sentido.':'Uma peça por nó; caminhos hidráulicos agrupados.';
   piece('tee:'+id,'Tê'+(double?' terminal / duplo (conferir)':''),kind,id,[id],1,note);
   if(double)pending.push(id+': confirme montagem física do hidrante duplo; não conte caminhos de perda como peças.');
  }else piece(e?'eq:'+e.id:'node:'+id+':'+norm(name),name,kind,id,[e?.id||id],1,a.conexao_original?'Conexão corrigida no cálculo; conferir peça.':'');
 }
 for(const h of terminal){
  const v=cat.tubos.find(x=>String(x.id)===String(h.valvula_tubo_id)),noz=cat.esguichos?.find(x=>String(x.id)===String(h.esguicho_id)),dn=v?.dn_mm!=null?'DN '+v.dn_mm:'DN a conferir',hd=nn(h.mangueira_dn_mm)??nn(criteria.mangueira_dn_mm);
  group('Válvulas','Válvula angular de hidrante','A conferir',dn,'un',1,[h.id],'Uma por expedição; material da peça a conferir.');
  group('Mangueiras','Linha de mangueira de '+f(h.mangueira_comprimento_m)+' m','',hd===null?'DN a conferir':'DN '+hd,'linha',1,[h.id],'Quantidade de lances individuais a conferir.');
  group('Esguichos',noz?.descricao_configuracao||noz?.nome||noz?.nome_equipamento||noz?.modelo||('Esguicho ID '+h.esguicho_id),'',noz?.dn_mm?'DN '+noz.dn_mm:'DN a conferir','un',1,[h.id]);
  for(const a of h.conexoes_terminais||[]){
   const id=String(h.no),name=String(a.conexao||'');
   if(tee(name)){piece('tee:'+id,'Tê terminal / duplo (conferir)','node',id,[id],1,'Quantidade e DNs físicos a conferir conforme a montagem.',dns(id,'node')+' / '+dn);pending.push(id+': conferir tê(s) da montagem terminal; saídas laterais de perda não são peças distintas automaticamente.');}
   else piece('term:'+h.id+':'+norm(name),name,'node',id,[h.id],nn(a.quantidade)||1,'Conexão da expedição.',dn);
  }
 }
 for(const e of g.equipment||[]){
  if(['bomba','rti'].includes(e.tipo))continue;
  const id=String(e.targetId),kind=e.targetKind;
  if(seen.has('eq:'+e.id)||kind==='node'&&tee(e.nome)&&seen.has('tee:'+id))continue;
  if(kind==='node'&&terminal.some(h=>String(h.no)===id&&(h.conexoes_terminais||[]).some(a=>norm(a.conexao)===norm(e.nome))))continue;
  if(kind==='node'&&seen.has('node:'+id+':'+norm(e.nome)))continue;
  if(!['node','segment'].includes(kind)){pending.push('Componente '+e.id+': posição não identificada.');continue;}
  piece(kind==='node'&&tee(e.nome)?'tee:'+id:'eq:'+e.id,e.nome||e.tipo,kind,id,[e.id],1,'Componente cadastrado; conferir especificação física.');
 }
 for(const n of g.nodes||[]){const id=String(n.id),inc=[...sg.values()].filter(t=>String(t.from)===id||String(t.to)===id);if(inc.length===2&&new Set(inc.map(t=>cm.get(String(t.id))?.dn_mm)).size>1&&!pieces.some(p=>p.kind==='node'&&p.id===id&&/redu|amplia/.test(norm(p.desc))))pending.push(id+': transição de DN entre trechos; conferir conexão de redução/ampliação física.');}
 for(const n of g.nodes||[])if(n.type==='H'){const physical=String(n.attachedToNode||n.id),double=(r.grupos_jatos||[]).some(ids=>ids.some(id=>String(id)===String(n.id)||String(id).startsWith(n.id+'-')))||hydCount.get(physical)>1;group('Hidrantes',double?'Ponto de hidrante duplo':'Ponto de hidrante simples','','','un',1,[n.id]);}
 const pumps=new Set((g.nodes||[]).filter(n=>n.type==='B').map(n=>String(n.id))),rtis=new Set((g.nodes||[]).filter(n=>n.type==='R').map(n=>String(n.id)));
 for(const e of g.equipment||[]){if(e.tipo==='bomba')pumps.add(String(e.targetId));if(e.tipo==='rti')rtis.add(String(e.targetId));}
 for(const id of pumps){const m=comercial?.curva;group('Bombas',m?m.fabricante+' '+m.modelo:'Bomba principal','','','un',1,[id],m?'Curva informada; conferir seleção.':'Modelo comercial a selecionar.');}
 if(pump.jockey_q)group('Bombas','Bomba Jockey','','','un',1,['Acionamento'], 'Vazão adotada '+pump.jockey_q+' L/min; modelo a selecionar.');
 for(const id of rtis){const e=(g.equipment||[]).find(e=>e.tipo==='rti'&&String(e.targetId)===id),v=nn(e?.rti_config?.volume_efetivo_l);group('Reservatório','RTI','','','un',1,[id],v!==null?'Volume efetivo declarado '+f(v/1000)+' m³.':'Volume efetivo a confirmar.');}
 return {items:[...grouped.values()].sort((a,b)=>a.category.localeCompare(b.category,'pt-BR')||a.desc.localeCompare(b.desc,'pt-BR')||a.dn.localeCompare(b.dn,'pt-BR')),pieces,pending:[...new Set(pending)]};
}
const matHeaders=['Grupo','Descrição','Material / família','DN / bitola','Unidade','Quantidade','Referência física','Observações'];
const matRows=b=>b.items.map(x=>[x.category,x.desc,x.mat,x.dn,x.unit,Number(x.qty.toFixed(6)),[...new Set(x.refs)].join(', '),x.note]);
/* Primitivas vetoriais comuns ao DXF 2D e à imagem; sem interferir na tela. */
const COLORS={TUBO:'#237d55',COTA:'#1e5140',NO:'#60736b',HIDRANTE:'#b72e38',BOMBA:'#a77624',RTI:'#3485a0',CONEXAO:'#263a31',AVISO:'#956515'};
function drawing(g,r,cat,bom){
 const m=geom(g,r,cat),p0=[...m.coords.values()].map(p=>[(p[0]-p[1])*Math.sqrt(3)/2,-(p[0]+p[1])*.5+p[2]]),extent=Math.max(1,Math.max(...p0.map(p=>p[0]))-Math.min(...p0.map(p=>p[0])),Math.max(...p0.map(p=>p[1]))-Math.min(...p0.map(p=>p[1])));
 const scale=1000/extent,P=p=>[(p[0]-p[1])*Math.sqrt(3)/2*scale,-(p[0]+p[1])*.5*scale+p[2]*scale],pp=new Map([...m.coords].map(([k,p])=>[k,P(p)])),out=[];
 const line=(a,b,l='TUBO')=>out.push({type:'line',a,b,l}),circle=(p,r,l)=>out.push({type:'circle',p,r,l}),text=(p,s,l='COTA',h=12,rot=0)=>out.push({type:'text',p,s:String(s),l,h,rot});
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],unit=a=>{const d=Math.hypot(...a);return d?a.map(x=>x/d):[1,0];};
 function sym(center,v,name){const n=[-v[1],v[0]],q=(x,y)=>add(center,add(mul(v,x),mul(n,y))),l='CONEXAO',s=norm(name);
  if(/registro|gaveta|borboleta|esfera/.test(s)){for(const [a,b] of [[[ -8,-5],[8,5]],[[-8,5],[8,-5]],[[-8,-5],[-8,5]],[[8,-5],[8,5]]])line(q(...a),q(...b),l);}
  else if(/retenc/.test(s)){line(q(-8,5),q(8,-5),l);line(q(8,-5),q(8,5),l);circle(q(-8,5),2,l);}
  else if(/redu|amplia/.test(s)){line(q(-9,-6),q(9,-3),l);line(q(-9,6),q(9,3),l);line(q(-9,-6),q(-9,6),l);line(q(9,-3),q(9,3),l);}
  else if(/tamp|cap/.test(s)){line(q(5,-7),q(5,7),l);line(q(2,-7),q(2,7),l);}
  else{line(q(-6,-5),q(-6,5),l);line(q(6,-5),q(6,5),l);}
 }
 const rect=(p,w,h,l)=>{const a=add(p,[-w/2,-h/2]),b=add(p,[w/2,-h/2]),c=add(p,[w/2,h/2]),d=add(p,[-w/2,h/2]);line(a,b,l);line(b,c,l);line(c,d,l);line(d,a,l);};
 for(const t of m.segments){const a=pp.get(t.a),b=pp.get(t.b),v=unit(sub(b,a)),mid=add(a,mul(sub(b,a),(g.equipment||[]).some(e=>e.targetKind==='segment'&&String(e.targetId)===t.id)?.28:.5)),n=[-v[1],v[0]],angle=Math.atan2(v[1],v[0])*180/Math.PI,rot=angle>90?angle-180:angle< -90?angle+180:angle;
  const len=Math.hypot(...sub(b,a)),sz=Math.max(7,Math.min(11,len/5));line(a,b,'TUBO');text(add(mid,mul(n,sz*.8+3)),t.id+' · DN '+t.dn,'COTA',sz,rot);text(add(mid,mul(n,-sz*.8-3)),f(t.L)+' m','COTA',Math.min(10,sz),rot);
 }
 const pumpIds=new Set(),rtiIds=new Set();for(const e of g.equipment||[]){if(e.tipo==='bomba')pumpIds.add(String(e.targetId));if(e.tipo==='rti')rtiIds.add(String(e.targetId));}
 for(const [id,n] of m.nodes){const p=pp.get(id);if(n.type==='B')pumpIds.add(id);if(n.type==='R')rtiIds.add(id);if(n.type==='H'){const adj=m.adj.get(id)||[],v=adj.length?unit(sub(p,pp.get(adj[0].to))):[0,1],a=n.attachedToNode?add(p,[30,18]):add(p,mul(v,Math.abs(v[0])*29+Math.abs(v[1])*12));rect(a,52,18,'HIDRANTE');text(a,id,'HIDRANTE',11);}else if(!pumpIds.has(id)&&!rtiIds.has(id)){circle(p,2,'NO');text(add(p,[0,10]),id,'NO',9);}}
 for(const id of pumpIds){const p=pp.get(id);if(!p)continue;circle(p,12,'BOMBA');circle(p,4,'BOMBA');text(add(p,[0,-20]),'Bomba · '+id,'BOMBA',11);}
 for(const id of rtiIds){const p=pp.get(id);if(!p)continue;rect(p,35,23,'RTI');line(add(p,[-16,3]),add(p,[16,3]),'RTI');text(add(p,[0,-22]),'RTI · '+id,'RTI',11);}
 for(const a of bom.pieces){if(a.kind==='node'){const p=pp.get(a.id);if(!p)continue;const rays=(m.adj.get(a.id)||[]).map(v=>unit(sub(pp.get(v.to),p)));if(!rays.length)continue;
   if(/joelho|curva|^te\b/.test(norm(a.desc))){for(const v of rays){const q=add(p,mul(v,9)),n=[-v[1],v[0]];line(add(q,mul(n,4)),add(q,mul(n,-4)),'CONEXAO');}}
   else sym(p,rays[0],a.desc);
  }else{const t=m.segments.find(x=>x.id===a.id);if(!t)continue;const es=(g.equipment||[]).filter(e=>e.targetKind==='segment'&&String(e.targetId)===a.id),e=es.find(x=>a.refs.includes(x.id)),fr=e?nn(g.meta?.apresentacao_cad?.componentes_trecho?.[e.id])??((es.indexOf(e)+1)/(es.length+1)):.5;const pa=pp.get(t.a),pb=pp.get(t.b);sym(add(pa,mul(sub(pb,pa),Math.min(.92,Math.max(.08,fr)))),unit(sub(pb,pa)),a.desc);}
 }
 const xs=[],ys=[];for(const e of out){for(const p of e.type==='line'?[e.a,e.b]:[e.p]){const w=e.type==='text'?Math.min(200,e.s.length*e.h*.42):e.r||0;xs.push(p[0]-w,p[0]+w);ys.push(p[1]-(e.h||e.r||0),p[1]+(e.h||e.r||0));}}
 const bounds=[Math.min(...xs)-25,Math.min(...ys)-25,Math.max(...xs)+25,Math.max(...ys)+25];return {out,bounds,model:m};
}
function svgString(d){
 const [x,y,X,Y]=d.bounds,w=X-x,h=Y-y,parts=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+[x,-Y,w,h].join(' ')+'" width="'+Math.ceil(w)+'" height="'+Math.ceil(h)+'"><rect x="'+x+'" y="'+(-Y)+'" width="'+w+'" height="'+h+'" fill="white"/>'];
 for(const e of d.out){const c=COLORS[e.l]||'#214332';if(e.type==='line')parts.push('<line x1="'+e.a[0]+'" y1="'+(-e.a[1])+'" x2="'+e.b[0]+'" y2="'+(-e.b[1])+'" stroke="'+c+'" stroke-width="'+(e.l==='TUBO'?1.8:1.2)+'" stroke-linecap="round"/>');else if(e.type==='circle')parts.push('<circle cx="'+e.p[0]+'" cy="'+(-e.p[1])+'" r="'+e.r+'" fill="none" stroke="'+c+'" stroke-width="1.5"/>');else{const [a,b]=e.p;parts.push('<text x="'+a+'" y="'+(-b)+'" font-family="Arial,sans-serif" font-size="'+e.h+'" text-anchor="middle" dominant-baseline="middle" fill="'+c+'" transform="rotate('+(-e.rot)+' '+a+' '+(-b)+')">'+xml(e.s)+'</text>');}}
 return parts.join('')+'</svg>';
}
function dxfBase(){
 const a=[],put=(...v)=>a.push(...v.map(String)),layers={SAR_TUBO:3,SAR_COTA:7,SAR_NO:8,SAR_HIDRANTE:1,SAR_BOMBA:2,SAR_RTI:4,SAR_CONEXAO:7,SAR_AVISO:6};
 put(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1015',9,'$INSUNITS',70,4,9,'$MEASUREMENT',70,1,0,'ENDSEC',0,'SECTION',2,'TABLES',0,'TABLE',2,'LAYER',5,'10',70,Object.keys(layers).length);for(const [l,c] of Object.entries(layers))put(0,'LAYER',2,l,70,0,62,c,6,'CONTINUOUS');put(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');
 const vec=(p,n)=>[n,p[0],n+10,p[1],n+20,p[2]||0],ln=(p,q,l)=>put(0,'LINE',8,'SAR_'+l,...vec(p,10),...vec(q,11)),circle=(p,r,l)=>put(0,'CIRCLE',8,'SAR_'+l,...vec(p,10),40,r);
 const point=(p,l)=>put(0,'POINT',8,'SAR_'+l,...vec(p,10));const text=(p,s,l,h,rot=0,center=false)=>{put(0,'TEXT',8,'SAR_'+l,...vec(p,10),40,h,1,dxfText(s),50,rot);if(center)put(72,1,...vec(p,11),73,2);};
 return {put,ln,circle,point,text,finish:()=>{put(0,'ENDSEC',0,'EOF');return a.join('\r\n')+'\r\n';}};
}
function dxf2(d){const b=dxfBase();for(const e of d.out){if(e.type==='line')b.ln(e.a,e.b,e.l);else if(e.type==='circle')b.circle(e.p,e.r,e.l);else b.text(e.p,e.s,e.l,e.h,e.rot,true);}b.text([d.bounds[0],d.bounds[1]-18,0],'SAR - Isometrico esquematico; cotas prevalecem, sem escala fisica','AVISO',12);return b.finish();}
function dxf3(g,r,cat,bom){const m=geom(g,r,cat),b=dxfBase(),mm=p=>p.map(x=>Number((x*1000).toFixed(6)));for(const t of m.segments){const a=mm(m.coords.get(t.a)),c=mm(m.coords.get(t.b));b.ln(a,c,'TUBO');const mid=a.map((v,i)=>(v+c[i])/2);b.text(mid.map((v,i)=>i===2?v+60:v),t.id+' DN '+t.dn+' L='+f(t.L)+'m','COTA',65);}
 for(const [id,n] of m.nodes){const p=mm(m.coords.get(id)),l=n.type==='H'?'HIDRANTE':n.type==='B'?'BOMBA':n.type==='R'?'RTI':'NO';b.point(p,l);b.text(p.map((v,i)=>i===2?v+80:v),id+' Z='+f(m.coords.get(id)[2])+'m',l,60);}
 for(const e of g.equipment||[]){if(!['bomba','rti'].includes(e.tipo))continue;const p=m.coords.get(String(e.targetId));if(p){const l=e.tipo==='bomba'?'BOMBA':'RTI';b.point(mm(p),l);b.text(mm(p).map((v,i)=>i===2?v+140:v),e.nome||e.id,l,70);}}
 for(const v of bom.pieces){let p;if(v.kind==='node')p=m.coords.get(v.id);else{const t=m.segments.find(t=>t.id===v.id);if(t){const a=m.coords.get(t.a),c=m.coords.get(t.b),e=(g.equipment||[]).find(e=>v.refs.includes(e.id)),siblings=(g.equipment||[]).filter(e=>e.targetKind==='segment'&&String(e.targetId)===v.id),fr=e?nn(g.meta?.apresentacao_cad?.componentes_trecho?.[e.id])??((siblings.indexOf(e)+1)/(siblings.length+1)):.5;p=a.map((x,i)=>x+(c[i]-x)*Math.max(.08,Math.min(.92,fr)));}}if(p){b.point(mm(p),'CONEXAO');b.text(mm(p).map((v,i)=>i===2?v+110:v),v.desc,'CONEXAO',55);}}
 return b.finish();}
async function png(d){const s=svgString(d),url=URL.createObjectURL(new Blob([s],{type:'image/svg+xml;charset=utf-8'}));try{const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=()=>no(Error('Falha ao renderizar isométrico.'));img.src=url;});const k=Math.min(3,3000/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*k));c.height=Math.max(1,Math.round(img.naturalHeight*k));const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('Falha ao gerar PNG.')),'image/png'));}finally{URL.revokeObjectURL(url);}}
/* XLSX OOXML autocontido, sem CDN. Dados numéricos são células numéricas,
 * textos são inlineStr (inclusive se começarem por caracteres de fórmula).
 */
const enc=new TextEncoder();
const crcTable=Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function zip(files){const chunks=[],dir=[],p16=(a,o,v)=>new DataView(a.buffer).setUint16(o,v,true),p32=(a,o,v)=>new DataView(a.buffer).setUint32(o,v>>>0,true);let offset=0,cdLen=0;
 for(const [name,body] of Object.entries(files)){const n=enc.encode(name),v=enc.encode(body),crc=(v.reduce((c,x)=>crcTable[(c^x)&255]^(c>>>8),0xffffffff)^0xffffffff)>>>0,h=new Uint8Array(30+n.length);p32(h,0,0x04034b50);p16(h,4,20);p16(h,6,0x800);p32(h,14,crc);p32(h,18,v.length);p32(h,22,v.length);p16(h,26,n.length);h.set(n,30);chunks.push(h,v);
  const d=new Uint8Array(46+n.length);p32(d,0,0x02014b50);p16(d,4,20);p16(d,6,20);p16(d,8,0x800);p32(d,16,crc);p32(d,20,v.length);p32(d,24,v.length);p16(d,28,n.length);p32(d,42,offset);d.set(n,46);dir.push(d);offset+=h.length+v.length;cdLen+=d.length;
 }
 const end=new Uint8Array(22);p32(end,0,0x06054b50);p16(end,8,dir.length);p16(end,10,dir.length);p32(end,12,cdLen);p32(end,16,offset);return new Blob([...chunks,...dir,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const XNS='http://schemas.openxmlformats.org/spreadsheetml/2006/main',RNS='http://schemas.openxmlformats.org/officeDocument/2006/relationships',PNS='http://schemas.openxmlformats.org/package/2006/relationships';
const letter=n=>{let s='';for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s;};
function workbook(sheets){
 const files={},head='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',names=sheets.map(s=>s.name.slice(0,31).replace(/[\[\]:*?\/\\]/g,' '));
 files['[Content_Types].xml']=head+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>';
 files['_rels/.rels']=head+'<Relationships xmlns="'+PNS+'"><Relationship Id="rId1" Type="'+RNS+'/officeDocument" Target="xl/workbook.xml"/></Relationships>';
 files['xl/workbook.xml']=head+'<workbook xmlns="'+XNS+'" xmlns:r="'+RNS+'"><sheets>'+names.map((name,i)=>'<sheet name="'+xml(name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>';
 files['xl/_rels/workbook.xml.rels']=head+'<Relationships xmlns="'+PNS+'">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+RNS+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId'+(sheets.length+1)+'" Type="'+RNS+'/styles" Target="styles.xml"/></Relationships>';
 files['xl/styles.xml']=head+'<styleSheet xmlns="'+XNS+'"><numFmts count="1"><numFmt numFmtId="164" formatCode="0.00##"/></numFmts><fonts count="2"><font><sz val="10"/><name val="Segoe UI"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="10"/><name val="Segoe UI"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF175338"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
 for(let i=0;i<sheets.length;i++){const s=sheets[i],rows=[s.headers,...s.rows],n=s.headers.length,end=letter(n-1)+(rows.length);
  const cols=s.headers.map((h,j)=>'<col min="'+(j+1)+'" max="'+(j+1)+'" width="'+Math.min(60,Math.max(12,String(h).length+2,...s.rows.slice(0,500).map(x=>String(x[j]??'').length+1)))+'" customWidth="1"/>').join('');
  const data=rows.map((r,k)=>'<row r="'+(k+1)+'">'+r.map((v,j)=>{const cell=letter(j)+(k+1);if(typeof v==='number'&&Number.isFinite(v))return '<c r="'+cell+'" s="2"><v>'+v+'</v></c>';return '<c r="'+cell+'"'+(k===0?' s="1"':'')+' t="inlineStr"><is><t xml:space="preserve">'+xml(v??'')+'</t></is></c>';}).join('')+'</row>').join('');
  files['xl/worksheets/sheet'+(i+1)+'.xml']=head+'<worksheet xmlns="'+XNS+'"><dimension ref="A1:'+end+'"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>'+cols+'</cols><sheetData>'+data+'</sheetData><autoFilter ref="A1:'+end+'"/></worksheet>';
 }return zip(files);
}
function dataSheets(ctx,bom){
 const {r,cat,ref,criteria,pump,commercial,plans}=ctx,q=r.cenarios.find(c=>c.id===r.cenario_vazao_governante),a=r.cenarios.find(c=>c.id===r.cenario_altura_governante),S=[];
 S.push({name:'Resumo',headers:['Parâmetro','Valor'],rows:[['Projeto',ref.obra],['Cliente',ref.cliente],['Referência',ref.referencia],['UF',ref.estado],['Município',ref.municipio],['Vazão de projeto (L/min)',q?.vazao_operacao_lpm],['Altura manométrica (m.c.a.)',r.altura_dimensionamento_mca??r.altura_comum_mca],['Cenário de altura',a?.id],['Cenário de vazão',q?.id],['Motor',r.revisao_motor],['Resultado',ctx.historico?'Histórico — recalcular antes do uso':'Cálculo — conferir critérios'] ]});
 S.push({name:'Cenários',headers:['ID','Hidrantes','Q operação (L/min)','H requerida (m.c.a.)','H operação (m.c.a.)','H projeto (m.c.a.)','Potência (cv)','Situação'],rows:r.cenarios.map(c=>[c.id,c.hidrantes.join(' + '),c.vazao_operacao_lpm,c.altura_requerida_mca,c.altura_operacao_mca,c.altura_dimensionamento_mca,c.potencia_dimensionamento_cv??c.potencia_eixo_teorica_cv,c.atende_criterios_informados?'Critérios calculados atendidos':'Conferir'])});
 for(let i=0;i<plans.length;i++){const d=plans[i];S.push({name:'Planilha '+(i+1),headers:ctx.planHeaders,rows:d.rows.map(row=>row.map((x,j)=>j!==1&&j!==6&&/^[-+]?\d{1,3}(?:\.\d{3})*,\d+$|^[-+]?\d+,\d+$/.test(String(x))?Number(String(x).replace(/\./g,'').replace(',','.')):x))});S.push({name:'Hidrantes '+(i+1),headers:ctx.performanceHeaders,rows:d.desempenho.map(row=>row.map((x,j)=>j>=3&&j<=8&&/^[-+]?\d+(?:\.\d{3})*,\d+$/.test(String(x))?Number(String(x).replace(/\./g,'').replace(',','.')):x))});S.push({name:'Equilíbrio nós '+(i+1),headers:['Nó','P calculada (m.c.a.)','P recomposta (m.c.a.)','Resíduo máximo (m.c.a.)','Diferença de caminhos (m.c.a.)'],rows:d.checks.map(row=>row.map((x,j)=>j>0&&/^[-+]?\d+(?:\.\d{3})*,\d+$/.test(String(x))?Number(String(x).replace(/\./g,'').replace(',','.')):x))});}
 S.push({name:'Conexões hidráulicas',headers:['Trecho','Conexão','Origem','Quantidade','Leq unitário (m)'],rows:r.resultado_altura_governante.trechos.flatMap(t=>(t.conexoes||[]).map(c=>[t.id,c.conexao,(r.conexoes_automaticas||[]).filter(a=>a.trecho===t.id&&a.conexao===c.conexao).map(a=>a.origem).join(' / '),c.quantidade,c.leq_unitario_m]))});
 S.push({name:'Materiais',headers:matHeaders,rows:matRows(bom)});if(bom.pending.length)S.push({name:'Conferências materiais',headers:['Pendência'],rows:bom.pending.map(x=>[x])});
 S.push({name:'Casa de bombas',headers:['Parâmetro','Valor'],rows:ctx.pumpRows});
 if(commercial?.curva)S.push({name:'Curva comercial',headers:['Q (L/min)','H (m.c.a.)','Rendimento (%)','NPSHr (m)','Potência absorvida (cv)'],rows:commercial.curva.pontos.map(p=>[p.q_lpm,p.h_mca,p.eta_pct,p.npshr_m,p.potencia_abs_cv])});
 if(commercial?.curva){const m=commercial.curva,o=commercial.operacao;S.push({name:'Bomba comercial',headers:['Parâmetro','Valor'],rows:[['Fabricante',m.fabricante],['Modelo',m.modelo],['Fonte',m.fonte],['Revisão do catálogo',m.revisao_catalogo],['Rotação (rpm)',m.rotacao_rpm],['Rotor (mm)',m.rotor_mm],['Q nominal (L/min)',m.vazao_nominal_lpm],['H nominal (m.c.a.)',m.altura_nominal_mca],['Potência nominal (cv)',m.potencia_motor_cv],['Cenário verificado',o?.cenario||'Não simulado'],['Q de operação (L/min)',o?.q],['H de operação (m.c.a.)',o?.h],['NPSHr (m)',o?.npshr],['NPSHd (m)',commercial.npsh?.d],['NPSH — comparação',commercial.npsh?.atende==null?'Não verificada':commercial.npsh.atende?'Atende à comparação':'Não atende'],['Situação',o?(o.atende?'Atende aos critérios hidráulicos verificados':o.alertas.join('; ')):'Ponto de operação não verificado']]});}

 return S;
}
function report(ctx,bom,d){
 const w=window.open('','_blank');if(!w)throw Error('Permita a abertura de janelas para imprimir o memorial.');w.opener=null;let doc=w.document;doc.title='SAR — Memorial de cálculo hidráulico';
 const style=doc.createElement('style');style.textContent=`@page{size:A4 portrait;margin:14mm 12mm; @bottom-right{content:'Página ' counter(page) ' / ' counter(pages);font:8pt Arial;color:#526659}} @page wide{size:A4 landscape;margin:12mm; @bottom-right{content:'Página ' counter(page) ' / ' counter(pages);font:8pt Arial;color:#526659}} body{font:10pt 'Segoe UI',Arial,sans-serif;color:#19352a;margin:0;background:white} h1{font-size:20pt;line-height:1.15;margin:4px 0;color:#103f2d}h2{font-size:13pt;color:#175338;border-bottom:1px solid #b7d0bc;padding-bottom:3px;margin:16px 0 8px}h3{font-size:11pt;margin:10px 0 5px}p{margin:5px 0;line-height:1.4} .head{border-bottom:3px solid #92bc46;padding:9px 0 12px;display:flex;align-items:end;justify-content:space-between;gap:15px}.head div:last-child{text-align:right;font-size:9pt}.brand{font-weight:700;font-size:15pt;color:#175338}.note{font-size:9pt;color:#466050}.wide{page:wide;break-before:page;break-after:page}.keep{break-inside:avoid}table{border-collapse:collapse;width:100%;margin:5px 0 9px;font-size:9pt;table-layout:auto}th,td{border:1px solid #b9cbbd;padding:4px 5px;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{background:#e4eee5;color:#153f2b;font-weight:600}thead{display:table-header-group}tr{break-inside:avoid}.wide table{font-size:8pt}.wide th,.wide td{padding:3px}.summary{background:#eef5ef;padding:8px;border:1px solid #cbded0}.sign{margin:28px auto 12px;text-align:center;width:60%;border-top:1px solid #779180;padding-top:6px}.foot{border-top:1px solid #a4baa8;padding:6px 0;color:#526659;font-size:8pt}.figure{max-width:100%;max-height:152mm;display:block;margin:8px auto;object-fit:contain} .warn{color:#96541e}.err{color:#9a252a}.sm-note{font-size:9pt}.sm-table{width:100%}.sm-field{display:inline-block;margin:3px 9px 3px 0}.sm-kpi{display:inline-block;margin:3px;padding:5px;background:#edf4ee}.sm-kpi strong{display:block}.sm-box{margin-bottom:6px}.sm-scroll{overflow:visible} @media screen{body{max-width:1080px;padding:20px;margin:auto}.wide{border:1px solid #d6e3d8;padding:10px;margin:15px 0}}`;
 doc.head.append(style);
 const e=(t,text,cls)=>{const x=doc.createElement(t);if(text!=null)x.textContent=text;if(cls)x.className=cls;return x;},body=doc.body,{ref,r,criteria,pumpRows,commercial,plans}=ctx,q=r.cenarios.find(c=>c.id===r.cenario_vazao_governante),a=r.cenarios.find(c=>c.id===r.cenario_altura_governante),H=r.altura_dimensionamento_mca??r.altura_comum_mca;
 const head=e('div',null,'head'),left=e('div'),right=e('div');left.append(e('div','SAR | Engenharia','brand'),e('h1','Memorial de cálculo hidráulico'),e('p','Sistema de proteção por hidrantes'));right.append(e('p',ref.referencia||'Referência não informada'),e('p',new Date().toLocaleDateString('pt-BR')));head.append(left,right);body.append(head);
 const sect=(title,cls='')=>{const s=e('section',null,cls);s.append(e('h2',title));body.append(s);return s;},tab=(p,headers,rows)=>{const t=e('table'),h=e('thead'),b=e('tbody'),hr=e('tr');headers.forEach(x=>hr.append(e('th',x)));h.append(hr);for(const row of rows){const tr=e('tr');row.forEach(x=>tr.append(e('td',x??'—')));b.append(tr);}t.append(h,b);p.append(t);};
 let s=sect('1. Identificação do projeto');tab(s,['Campo','Informação'],[['Projeto / obra',ref.obra],['Cliente',ref.cliente],['CPF / CNPJ',ref.cpfCnpj],['Endereço',[ref.endereco,ref.municipio,ref.estado].filter(Boolean).join(' · ')],['Área construída (m²)',ref.areaConstruidaTotal],['Referência / revisão',ref.referencia],['Projeto CB',ref.projetoCobom],['Responsável técnico',ref.rt],['CREA',ref.crea],['ART',ref.art]]);
 s=sect('2. Resumo dos resultados');tab(s,['Parâmetro','Resultado'],[['Vazão total de projeto',f(q?.vazao_operacao_lpm)+' L/min'],['Altura manométrica de projeto',f(H)+' m.c.a.'],['Cenário governante de altura',a?.id+' · '+a?.hidrantes.join(' + ')],['Cenário governante de vazão',q?.id+' · '+q?.hidrantes.join(' + ')],['Potência teórica de eixo de projeto',f(q?.potencia_dimensionamento_cv??q?.potencia_eixo_teorica_cv)+' cv'],['Expedições instaladas',r.terminais_instalados],['Cenários analisados',r.quantidade_cenarios],['Situação',ctx.historico?'Resultado histórico — recalcule para validar.':r.atende_criterios_informados?'Critérios hidráulicos informados atendidos nos cenários calculados.':'Há critérios hidráulicos a conferir.']]);
 s=sect('3. Enquadramento normativo e dados de entrada');tab(s,['Configuração','Tipo / norma','Vazão mínima (L/min)','Pressão mínima (m.c.a.)','RTI (L)'],ctx.configRows);tab(s,['Parâmetro','Valor'],[['Método',r.equacao_hazen_williams||'Hazen-Williams — resultado do motor'],['Jatos simultâneos',r.jatos_simultaneos],['Velocidade máxima (m/s)',criteria.velocidade_max_ms],['Pressão máxima esguicho (m.c.a.)',criteria.pressao_max_esguicho_mca],['Altura máxima bomba (m.c.a.)',criteria.altura_max_bomba_mca],['Rendimento adotado (%)',criteria.rendimento_bomba_pct]]);
 const eds=ctx.edificacoes||[];if(eds.length)tab(s,['Edificação','Identificação / ocupação'],eds.map((v,i)=>[v.nome||v.id||i+1,[v.ocupacao,v.divisao,v.area].filter(x=>typeof x==='string'||typeof x==='number').join(' · ')]));
 s=sect('4. Memória de cálculo');const T=r.resultado_altura_governante.trechos.find(x=>x.vazao_lpm>0&&x.comprimento_m>0);
 tab(s,['Grandeza','Equação e substituição / resultado'],[
 ['Perda distribuída',T?'Trecho '+T.id+': J = hf distribuída / L = '+f(T.perda_distribuida_mca,4)+' / '+f(T.comprimento_m)+' = '+f(T.perda_distribuida_mca/T.comprimento_m,4)+' m/m; Q='+f(T.vazao_lpm)+' L/min, C='+f(T.c)+', DI='+f(T.di_mm)+' mm.':'—'],
 ['Hazen-Williams',r.equacao_hazen_williams||'Equação constante na revisão do motor.'],
 ['Perda total do trecho',T?'hf = hf distribuída + hf localizada = '+f(T.perda_distribuida_mca,4)+' + '+f(T.perda_localizada_mca,4)+' = '+f(T.perda_total_mca??T.perda_distribuida_mca+T.perda_localizada_mca,4)+' m.c.a.':'—'],
 ['Vazão total','Σ Q das expedições em uso = '+(r.resultado_vazao_governante.hidrantes||[]).map(x=>f(x.vazao_lpm)).join(' + ')+' = '+f(q?.vazao_operacao_lpm)+' L/min'],
 ['Altura de projeto',f(H)+' m.c.a. · '+(r.criterio_altura_dimensionamento==='sem_credito_coluna_rti'?'sem crédito da coluna de água da RTI':'conforme resultado do motor')],
 ['Potência de eixo','P = ρgQH/η, resultado '+f(q?.potencia_dimensionamento_kw??q?.potencia_eixo_teorica_kw)+' kW; '+f(q?.potencia_dimensionamento_cv??q?.potencia_eixo_teorica_cv)+' cv.'],
 ['Equilíbrio','Resíduo máximo de energia (cenário de altura): '+f(r.resultado_altura_governante.residuo_energia_max_mca,6)+' m.c.a.']]);
 for(const h of r.resultado_altura_governante.hidrantes||[])s.append(e('p',h.id+': Q='+f(h.vazao_lpm)+' L/min; P esguicho='+f(h.pressao_esguicho_mca)+' m.c.a.; K '+(h.k_tipo==='efetivo no ponto'?'efetivo no ponto':'adotado')+'='+f(h.k_lmin_mca)+' L/min/√mca; perda mangueira='+f(h.perda_mangueira_mca)+' m.'));
 s=sect('5. Isométrico da rede dimensionada','wide');const img=e('img',null,'figure');img.alt='Isométrico da rede dimensionada';if(d){img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svgString(d));s.append(img,e('p','Representação esquemática; sem escala física. Cotas e identificações prevalecem.','note'));}else s.append(e('p','Isométrico não disponível: geometria deve ser conferida. Resultados hidráulicos a seguir.','warn'));
 for(let i=0;i<plans.length;i++){const p=plans[i];s=sect('6.'+(i+1)+' Planilha hidráulica — '+p.titulo,'wide');tab(s,ctx.planHeaders,p.rows);s.append(e('h3','Desempenho de todos os hidrantes'));tab(s,ctx.performanceHeaders,p.desempenho);s.append(e('h3','Equilíbrio nos nós'));tab(s,['Nó','Pressão calculada','Pressão recomposta','Resíduo máximo','Diferença de caminhos'],p.checks);}
 s=sect('7. Reserva técnica de incêndio');tab(s,['Campo','Valor'],[['RTI mínima',ctx.rtiMin??'Consulte as configurações.'],['RTI adotada',ctx.rtiAdotada??'Não informada'],['Verificação',ctx.rtiStatus??'Não verificado']]);
 s=sect('8. Conjunto motobomba, sucção, NPSH e Jockey');if(!ctx.pumpHost)tab(s,['Parâmetro','Valor'],pumpRows);
 if(ctx.pumpHost){for(const b of ctx.pumpHost.querySelectorAll('.sm-box')){if(b.id==='sar-k24-bomba-comercial')continue;const copy=doc.importNode(b,true);const srcCanvas=[...b.querySelectorAll('canvas')],can=[...copy.querySelectorAll('canvas')];can.forEach((c,i)=>{try{const im=e('img',null,'figure');im.src=srcCanvas[i].toDataURL();im.style.maxHeight='80mm';c.replaceWith(im);}catch(_){c.remove();}});copy.querySelectorAll('button,select,input').forEach(x=>{if(x.tagName==='INPUT'){const v=e('strong',x.value||'—');x.replaceWith(v);}else x.remove();});copy.querySelectorAll('.sm-grid').forEach(x=>x.style.display='block');s.append(copy);}}
 if(commercial?.curva){const m=commercial.curva;s.append(e('h3','Curva informada — '+m.fabricante+' · '+m.modelo),e('p','Fonte: '+m.fonte+' · '+(m.revisao_catalogo||'')+' · '+f(m.rotacao_rpm)+' rpm · rotor '+f(m.rotor_mm)+' mm'));tab(s,['Q (L/min)','H (m.c.a.)','η (%)','NPSHr (m)','P absorvida (cv)'],m.pontos.map(p=>[f(p.q_lpm),f(p.h_mca),f(p.eta_pct),f(p.npshr_m),f(p.potencia_abs_cv)]));const cb=ctx.pumpHost?.querySelector('#sar-k24-bomba-comercial svg');if(cb){const im=e('img',null,'figure');im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(cb));s.append(im);}const op=commercial.operacao;if(op)tab(s,['Verificação comercial','Resultado'],[['Cenário',op.cenario],['Ponto de operação',f(op.q)+' L/min · '+f(op.h)+' m.c.a.'],['Resíduo de vazão',f(op.residuo_q)+' L/min'],['NPSHr',f(op.npshr)+' m'],['NPSHd',f(commercial.npsh?.d)+' m'],['Comparação NPSH',commercial.npsh?.atende==null?'Não verificada':commercial.npsh.atende?'Atende à comparação':'Não atende'],['Critérios simulados',op.atende?'Atende aos critérios verificados':'Conferir: '+op.alertas.join('; ')]]);else s.append(e('p','Ponto comercial não verificado.','warn'));}
 else s.append(e('p','Curva comercial não informada/aplicada; seleção do fabricante pendente.','warn'));
 s=sect('9. Verificações e premissas');tab(s,['Verificação','Situação / evidência'],[['Critérios hidráulicos nos cenários',r.atende_criterios_informados?'Atendidos nos critérios calculados':'Conferir alertas'],['Cobertura e alcance',r.alcance_verificado_automaticamente?'Resultado informado pelo motor':'Não verificados automaticamente'],['Seleção de bomba','Verificação comercial separada; não constitui aprovação normativa'],['Método e norma',r.norma_referencia||criteria.norma||'Conforme configurações']]);for(const c of r.cenarios.filter(x=>x.alertas?.length))s.append(e('p',c.id+': '+c.alertas.join('; '),'warn'));for(const a of [...new Set(r.premissas||[])])s.append(e('p',a,'note'));
 s=sect('10. Relação de conexões por caminho hidráulico');tab(s,['Trecho','Conexão','Quantidade','Leq unitário (m)'],r.resultado_altura_governante.trechos.flatMap(t=>(t.conexoes||[]).map(c=>[t.id,c.conexao,c.quantidade,f(c.leq_unitario_m)])));s.append(e('p','A lista de caminhos hidráulicos não é quantitativo de peças.','note'));
 s=sect('11. Lista de materiais','wide');tab(s,matHeaders,matRows(bom).map(row=>row.map((v,i)=>i===5?f(v):v)));for(const x of bom.pending)s.append(e('p',x,'warn'));
 s=sect('12. Observações e responsabilidade técnica');s.append(e('p',ref.notas||'Sem observações adicionais.'),e('p','O memorial registra as entradas, resultados e verificações efetuadas; condições de instalação, documentação de fabricantes e requisitos não modelados devem ser conferidos pelo responsável técnico.','note'),e('div',[ref.rt,ref.crea].filter(Boolean).join(' · ')||'Responsável técnico','sign'),e('div','SAR · '+(ref.referencia||'Sem referência')+' · '+r.revisao_motor+' · Rev. interface K24','foot'));
 // Imprimir somente após as imagens; navegador permite salvar PDF e numeração
 // pelos cabeçalhos/rodapés da caixa de impressão.
 const imgs=[...doc.images];Promise.all(imgs.map(i=>i.complete?Promise.resolve():new Promise(ok=>{i.onload=ok;i.onerror=ok;}))).then(()=>{w.focus();w.print();});
 return w;
}
function menu(get,options={}){
 const d=tag('details',null,'sm-export-menu');d.style.cssText='position:relative;display:inline-block;';const summary=tag('summary','Exportar ▾');summary.style.cssText='cursor:pointer;list-style:none;background:#14553b;color:white;border:1px solid #73958d;border-radius:5px;padding:9px 14px;font-weight:700;white-space:nowrap';d.append(summary);
 const panel=tag('div');panel.style.cssText='position:absolute;right:0;top:100%;z-index:15;background:white;color:#173b2c;border:1px solid #bfd1c2;border-radius:6px;padding:6px;min-width:235px;box-shadow:0 8px 18px #163e361f;';
 const run=async(kind)=>{d.open=false;try{const ctx=get();if(!ctx)throw Error('Calcule a rede antes de exportar.');if(kind==='planDXF'||kind==='planDXF0'||kind==='planDXF1'){const i=kind==='planDXF'?null:Number(kind.at(-1));if(i!==null&&!ctx.plans[i])throw Error('Não há segunda planilha governante neste cálculo.');ctx.exportPlanDXF(i);return;}
 const bom=materials(ctx.g,ctx.r,ctx.cat,ctx.criteria,ctx.pump,ctx.commercial);
 if(kind==='mat'){save('SAR_Lista_Materiais.xlsx',workbook([{name:'Materiais',headers:matHeaders,rows:matRows(bom)},{name:'Conferências',headers:['Pendência'],rows:bom.pending.map(x=>[x])}]));return;}
 if(kind==='xlsx'){save('SAR_Planilhas_Hidraulicas.xlsx',workbook(dataSheets(ctx,bom)));return;}
 if(kind==='dxf3'){save('SAR_Isometrico_3D_XYZ.dxf',dxf3(ctx.g,ctx.r,ctx.cat,bom),'application/dxf');return;}
 if(kind==='pdf'){let dr=null;try{dr=drawing(ctx.g,ctx.r,ctx.cat,bom);}catch(_){}report(ctx,bom,dr);return;}const dr=drawing(ctx.g,ctx.r,ctx.cat,bom);
 if(kind==='dxf2'){save('SAR_Isometrico_2D.dxf',dxf2(dr),'application/dxf');return;}
 if(kind==='svg'){save('SAR_Isometrico.svg',svgString(dr),'image/svg+xml');return;}if(kind==='png'){save('SAR_Isometrico.png',await png(dr),'image/png');return;}
 }catch(e){(options.error||alert)(e.message||'Falha ao exportar.');}};
 for(const [k,l] of [['pdf','Memorial técnico · PDF'],['xlsx','Planilhas hidráulicas · XLSX'],['mat','Lista de materiais · XLSX'],['planDXF','Planilhas de cálculo (todas) · DXF'],['planDXF0','Planilha 01 · DXF'],['planDXF1','Planilha 02 (se houver) · DXF'],['dxf2','Isométrico 2D · DXF'],['dxf3','Geometria XYZ 3D · DXF'],['png','Imagem · PNG'],['svg','Vetor · SVG']]){const b=tag('button',l);b.type='button';b.style.cssText='display:block;width:100%;text-align:left;background:white;color:#174e37;border:0;border-radius:4px;padding:9px;font:13px Segoe UI,Arial,sans-serif;cursor:pointer;white-space:nowrap';b.addEventListener('click',()=>run(k));panel.append(b);}d.append(panel);return d;
}
window.SARHidrantesEntregaveisK24=Object.freeze({menu,materials,geom,drawing,svgString,dxf2,dxf3,workbook,dataSheets,report,png,matRows,matHeaders});
})();
