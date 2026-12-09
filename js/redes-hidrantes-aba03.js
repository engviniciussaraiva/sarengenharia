/* SAR — Aba 03 de Hidrantes. Interface apenas: classificação, RTI e validações
 * são executadas na API privada. Não contém tabelas nem fórmulas normativas.
 */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const ENDPOINT='/api/incendio/hidrantes/configuracoes';
const URL_BASE=window.SAR_API_CONFIG?.API_BASE_URL;
const SUPABASE_URL='https://bjtxbpmrmhfvpmdsthxr.supabase.co';
const SUPABASE_PUBLISHABLE_KEY='sb_publishable_E1Oxs2VdHcNrVbb7yIGnsg_zd6EYMvM';
const campos=['tipo','esguicho','k','volume','expedicao','vazao','pressao','diam_esguicho','diam_mangueira','quantidade'];
const personalizadosEditaveis=['expedicao','vazao','pressao','diam_esguicho','diam_mangueira'];
let clientPromise=null, resposta=null, configuracoes=[], atual=null, seq=0, calculando=false, assinatura='', manualSalvo=[];
let selecoesSalvas=[], extrasSalvos=[], listaCatalogo=[], esguichosSalvos=new Map();
const br=n=>n===null||n===undefined||n===''?'':Number(n).toLocaleString('pt-BR',{maximumFractionDigits:2});
const toNumber=v=>{const s=String(v??'').trim();if(!s)return null;const n=Number(s.includes(',')?s.replace(/\./g,'').replace(',','.'):s);return Number.isFinite(n)?n:null;};
const sel=()=>configuracoes.find(c=>c.id===atual);
const opt=(nome,valor)=>new Option(nome,String(valor));
function aviso(texto,erro=false){const el=$('h3-aviso');el.textContent=texto||'';el.classList.toggle('erro',!!erro);el.hidden=!texto;}
async function cliente(){if(!clientPromise)clientPromise=import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm').then(m=>m.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}));return clientPromise;}
async function enviar(operacao,dados,endpoint=ENDPOINT){
 if(!URL_BASE?.startsWith('https://'))throw new Error('API oficial SAR não configurada.');
 const sb=await cliente(),{data:{session},error}=await sb.auth.getSession();
 if(error||!session?.access_token)throw new Error('Sessão expirada. Entre novamente no SAR.');
 const ctrl=new AbortController(), timer=setTimeout(()=>ctrl.abort(),25000);
 try{
  const r=await fetch(URL_BASE+endpoint,{method:'POST',headers:{'Authorization':'Bearer '+session.access_token,'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({operacao,dados}),signal:ctrl.signal,cache:'no-store',credentials:'omit'});
  const body=await r.json().catch(()=>null);
  if(!r.ok||body?.sucesso!==true)throw new Error(body?.mensagem||body?.detail||'API indisponível ('+r.status+').');
  return body.resultado;
 }catch(e){if(e.name==='AbortError')throw new Error('A API não respondeu a tempo. Verifique o Railway.');throw e;}finally{clearTimeout(timer);}
}
function dadosAba02(){
 const referencia=window.SARHidrantesReferencia?.coletar?.()||{};
 const edificacoes=window.SARHidrantesEdificacoes?.coletar?.()?.edificacoes||[];
 return {uf:referencia.estado||'',edificacoes};
}
function fingerprint(){return JSON.stringify(dadosAba02());}
const idAuto=o=>`auto:${o.edificacao_id}:${o.chave}:${o.ocupacao_id??''}`;
function novaAuto(o,ed){const id=idAuto({...o,edificacao_id:ed.edificacao_id});return {id,source_id:id,kind:'auto',edificacao_id:ed.edificacao_id,nomeEd:ed.nome,data:o,esguicho:'',validated:false};}
function reconstituir(result){
 const antigos=new Map(configuracoes.map(c=>[c.id,c]));
 const disponiveis=[];
 for(const ed of result.edificacoes||[]){for(const o of ed.opcoes||[])disponiveis.push(novaAuto(o,ed));}
 const selecionadas=new Set(selecoesSalvas.length?selecoesSalvas:configuracoes.filter(c=>c.kind==='auto').map(c=>c.id));
 let autom=[];
 for(const ed of result.edificacoes||[]){
  const itens=disponiveis.filter(c=>c.edificacao_id===ed.edificacao_id);
  const presentes=itens.filter(c=>selecionadas.has(c.id));
  if(presentes.length)autom.push(...presentes);
  else if(itens.length)autom.push(itens[0]);
 }
 for(const c of autom){const old=antigos.get(c.id);if(old)c.esguicho=old.esguicho||'';else if(esguichosSalvos.has(c.id))c.esguicho=esguichosSalvos.get(c.id);}
 // Reconstituir cópias de configurações automáticas para esguichos distintos,
 // atualizando SEMPRE os parâmetros normativos a partir da resposta do motor.
 const outros=[...configuracoes.filter(c=>c.kind==='auto' && c.source_id && c.id!==c.source_id),...extrasSalvos];
 const ids=new Set(autom.map(c=>c.id));
 for(const c of outros){
   const fonte=disponiveis.find(x=>x.id===c.source_id);
   if(fonte&&!ids.has(c.id)){autom.push({...fonte,id:c.id,source_id:fonte.id,esguicho:c.esguicho||''});ids.add(c.id);}
 }
 const custom=configuracoes.filter(c=>c.kind==='custom');
 const salvos=manualSalvo.filter(x=>!custom.some(y=>y.id===x.id));
 configuracoes=[...autom,...custom,...salvos];manualSalvo=[];extrasSalvos=[];
 if(!configuracoes.some(c=>c.id===atual))atual=configuracoes[0]?.id||null;
 selecoesSalvas=[];esguichosSalvos.clear();
 $('h3-adicionar-auto').disabled=!disponiveis.length;
}
function dnEsguicho(valor){
 const raw=String(valor??'').trim().toLowerCase();
 const dn=/^(?:dn\s*)?(40|65)(?:[.,]0+)?(?:\s*mm)?$/.exec(raw)?.[1];
 if(dn)return Number(dn);
 if(/1\s*[. -]?\s*[½]|1\s*[. -]?\s*1\/2/.test(raw))return 40;
 if(/2\s*[. -]?\s*[½]|2\s*[. -]?\s*1\/2/.test(raw))return 65;
 return null;
}
function montarEsquichos(c){
 const el=$('h3-esguicho'), anterior=String(c.esguicho||''), requerido=dnEsguicho(c.data?.diam_esguicho);
 const permitidos=requerido?listaCatalogo.filter(e=>dnEsguicho(e.diametro_nominal)===requerido):[];
 el.replaceChildren(opt(!requerido?'-- Defina o DN do esguicho --':permitidos.length?'-- Selecione o esguicho cadastrado --':`-- Nenhum esguicho DN${requerido} cadastrado --`,''));
 for(const e of permitidos){
  const name=e.nome||'Esguicho '+e.equipamento_id;
  const fabricante=e.fabricante||name.split(' · ')[0];
  const label=`Esguicho regulável DN${requerido} (${requerido===40?'1½':requerido===65?'2½':requerido===25?'1':requerido}\") ${fabricante}`;
  const o=opt(label+(e.descricao_configuracao?' · '+(e.modelo||'')+' · '+e.descricao_configuracao:'')+(e.disponivel_calculo===false?' — pendente de validação':''),e.id);
  o.disabled=e.disponivel_calculo===false; if(o.disabled)o.title=e.pendencia_desempenho||'Dados pendentes';el.append(o);
 }
 if(permitidos.some(e=>String(e.id)===anterior))el.value=anterior;
 else if(listaCatalogo.length&&requerido)c.esguicho='';
 el.disabled=permitidos.length===0;
 const cadastrado=permitidos.find(e=>String(e.id)===el.value);
 $('h3-k').value=cadastrado?.forma_dimensionamento==='curva_hidraulica'?'Variável conforme curva':cadastrado?.k_lmin_mca!=null?br(cadastrado.k_lmin_mca)+' (L/min/√mca)':cadastrado?.k_lmin_bar!=null?br(cadastrado.k_lmin_bar)+' (L/min/√bar)':'';
 let host=$('sar-comparador-esguichos');
 if(!host){host=document.createElement('div');host.id='sar-comparador-esguichos';host.style.cssText='grid-column:1/-1;padding:8px 0;';const field=el.closest('.h3-field')||el.parentElement;field.append(host);}
 host.replaceChildren();
 const btn=document.createElement('button');btn.type='button';btn.textContent='Comparar desempenho dos esguichos';btn.style.cssText='padding:6px 10px;background:#14553b;color:white;border:0;border-radius:4px;cursor:pointer;';
 const len=document.createElement('select');len.setAttribute('aria-label','Comprimento de mangueira para comparação');len.append(new Option('30 m','30'),new Option('60 m (condição específica)','60'));len.style.margin='0 8px';
 const out=document.createElement('div');out.style.cssText='margin-top:6px;overflow:auto;font-size:12px;';host.append(btn,len,out);
 if(cadastrado?.disponivel_calculo===false){out.textContent=cadastrado.pendencia_desempenho||'Esguicho pendente de validação; escolha outro modelo.';}
 btn.disabled=!requerido||![40,65].includes(Number(c.data?.diam_mangueira));
 btn.addEventListener('click',async()=>{btn.disabled=true;out.textContent='Consultando motor hidráulico…';try{
  const r=await enviar('prever_esguichos',{dn:requerido,mangueira_comprimento_m:Number(len.value),mangueira_di_mm:Number(c.data.diam_mangueira)===40?38.1:63.5,vazao_min_lpm:toNumber(c.data.vazao),pressao_min_saida_valvula_mca:toNumber(c.data.pressao)},'/api/incendio/hidrantes/rede');
  if(!out.isConnected)return;out.replaceChildren();const note=document.createElement('p');note.textContent=r.premissa;out.append(note);
  const table=document.createElement('table');table.style.cssText='border-collapse:collapse;width:100%;';const tr=document.createElement('tr');for(const h of ['Modelo / jato','Q L/min','P esguicho mca','hf mangueira mca','P válvula mca','K L/min/√mca','Situação']){const th=document.createElement('th');th.textContent=h;th.style.padding='4px';tr.append(th);}table.append(tr);
  for(const d of r.resultados||[]){const tr=document.createElement('tr');for(const v of [d.nome,br(d.vazao_lpm)||'—',br(d.pressao_esguicho_mca)||'—',br(d.perda_mangueira_mca)||'—',br(d.pressao_saida_valvula_mca)||'—',d.k_lmin_mca==null?'—':br(d.k_lmin_mca)+(d.k_tipo==='efetivo no ponto'?' *':''),d.status]){const td=document.createElement('td');td.textContent=v;td.style.cssText='padding:4px;border-bottom:1px solid #ddd';tr.append(td);}table.append(tr);}out.append(table);const n=document.createElement('p');n.textContent='* K efetivo no ponto de operação, não constante declarada.';out.append(n);
 }catch(e){out.textContent=e.message;}finally{btn.disabled=false;}});
}
function cards(){
 const holder=$('h3-cards');holder.replaceChildren();
 configuracoes.forEach((c,i)=>{
  const b=document.createElement('button');b.type='button';b.className='h3-card'+(c.kind==='custom'?' custom':'')+(c.id===atual?' selected':'');b.setAttribute('aria-pressed',String(c.id===atual));
  const forte=document.createElement('strong');forte.textContent=`Configuração ${String(i+1).padStart(2,'0')} — ${c.kind==='auto'?'Automática · '+(c.data.tipo||'Normativa'):'Personalizada'+(c.nome?' · '+c.nome:'')}`;
  const pequeno=document.createElement('small');pequeno.textContent=c.kind==='auto'?`${c.nomeEd} · ${c.data.divisao} · ${c.data.norma}`:(c.ref||'Critério do projetista')+' · Parâmetros do usuário';
  b.append(forte,pequeno);b.addEventListener('click',()=>{atual=c.id;mostrar();});holder.append(b);
 });
 $('h3-excluir').hidden=!sel() || (configuracoes.length===1 && sel()?.kind==='auto');
 $('h3-status').textContent=`${configuracoes.length} configuração(ões). Cada hidrante poderá utilizar uma configuração na Aba 04.`;
}
function mostrar(){
 const c=sel(), personalizado=c?.kind==='custom';
 $('h3-form').hidden=!c;
 $('h3-vazio').hidden=!!c;
 if(!c){$('h3-vazio').textContent='Cadastre uma edificação na Aba 02 ou crie uma configuração personalizada.';cards();return;}
 $('h3-modo').textContent=personalizado?'Configuração personalizada':'Configuração automática';
 $('h3-modo').classList.toggle('custom',personalizado);
 $('h3-ajuda').textContent=personalizado?'Vazão, pressão, diâmetros e expedição editáveis. As regras normativas não são presumidas.':'Os parâmetros foram determinados pelo motor SAR a partir das Abas 01/02 e das tabelas normativas.';
 $('h3-origem').textContent=personalizado?'Configuração informada pelo projetista; sem enquadramento normativo automático.':
    `${c.nomeEd} · ${c.data.divisao} · carga ${br(c.data.carga_mj_m2)} MJ/m² · ${c.data.norma} · ${c.data.grupo_enquadramento} · alternativa ${c.data.opcao_sistema}`;
 const d=personalizado?c.data:{...c.data,esguicho:c.esguicho};
 $('h3-tipo').replaceChildren(opt(personalizado?'Personalizada':d.tipo||'A determinar',d.tipo||''));
 $('h3-expedicao').value=d.expedicao||'';
 $('h3-volume').value=br(d.volume);
 for(const f of ['vazao','pressao','diam_esguicho','diam_mangueira'])$('h3-'+f).value=br(d[f]);
 $('h3-quantidade').value=window.SARHidrantesRede?.quantidade?.()||''; // contagem real da Aba 04
 for(const f of personalizadosEditaveis){const el=$('h3-'+f);el.readOnly=!personalizado;el.classList.toggle('editavel',personalizado);}
 montarEsquichos(c);
 $('h3-extra').hidden=!personalizado;
 $('h3-validar').hidden=!personalizado;
 $('h3-ref').value=c.ref||'';
 $('h3-nome').value=c.nome||'';
 $('h3-validacao').textContent=personalizado?(c.validated?'Dados numéricos verificados pelo Railway; conformidade normativa não avaliada.':'Preencha os parâmetros e clique em Verificar parâmetros.'):
   (c.data.reserva_pendente?'RTI pendente: ocupação mista exige análise normativa.':c.data.volume==null?'RTI depende da vazão de cálculo ou regra especial.':'Reserva determinada pela tabela normativa.');
 cards();
}
let atualizacaoPendente=null;
function atualizar(forcar=false){if(atualizacaoPendente)return atualizacaoPendente;const p=atualizarInterno(forcar);atualizacaoPendente=p.finally(()=>{atualizacaoPendente=null;});return atualizacaoPendente;}
async function atualizarInterno(forcar=false){
 if(calculando)return;
 const dados=dadosAba02(),assin=JSON.stringify(dados);
 if(!forcar&&resposta&&assin===assinatura){atualizarAcionamento();return;}
 if(!dados.edificacoes.length){resposta=null;assinatura='';configuracoes=configuracoes.filter(c=>c.kind==='custom');$('h3-pendencias').replaceChildren();mostrar();aviso('Cadastre a edificação e a ocupação na Aba 02 para obter os parâmetros automáticos.');return;}
 if(dados.uf!=='SP'){aviso('A configuração automática está disponível somente para SP — IT 22. Preencha a UF na Aba 01.',true);return;}
 calculando=true;$('h3-atualizar').disabled=true;aviso('Consultando os bancos de enquadramento, sistemas e reserva no Railway...');
 try{
  const inicio=performance.now();const r=await enviar('obter_configuracoes',dados);const duracao=((performance.now()-inicio)/1000).toLocaleString('pt-BR',{maximumFractionDigits:2});
  // Evitar exibir resultados de uma edificação alterada enquanto a API respondia.
  if(fingerprint()!==assin){aviso('Os dados da Aba 02 foram modificados. Clique em Atualizar enquadramento.',true);return;}
  resposta=r;assinatura=assin;listaCatalogo=Array.isArray(r.catalogo_esguichos)?r.catalogo_esguichos:[];
  reconstituir(r);
  const alertas=(r.edificacoes||[]).flatMap(e=>(e.alertas||[]).map(a=>`${e.nome}: ${a}`));
  const pend=$('h3-pendencias');pend.replaceChildren();
  for(const t of alertas){const p=document.createElement('p');p.textContent=t;pend.append(p);}
  if(!listaCatalogo.length){const p=document.createElement('p');p.textContent='Cadastro Central sem esguichos disponíveis. O fator K permanece vazio até o cadastramento dos modelos.';pend.append(p);}
  if(!configuracoes.length)aviso('Nenhum enquadramento automático concluído. Consulte os avisos da Aba 03.',true);
  else aviso(`Configurações carregadas pelo motor SAR: ${configuracoes.filter(c=>c.kind==='auto').length} automática(s) · consulta: ${duracao} s.`);
  mostrar();
 }catch(e){aviso(e.message||'Falha ao consultar motor SAR.',true);}
 finally{calculando=false;$('h3-atualizar').disabled=false;}
}
function criarPersonalizada(){
 const n={id:'custom:'+ (++seq),kind:'custom',ref:'',nome:'',validated:false,esguicho:'',data:{tipo:'Personalizada',volume:null,expedicao:'',vazao:'',pressao:'',diam_esguicho:'',diam_mangueira:''}};
 configuracoes.push(n);atual=n.id;mostrar();$('h3-vazao').focus();aviso('Configuração personalizada criada. Informe os parâmetros e valide no Railway.');
}
function adicionarAuto(){
 if(!resposta){aviso('Atualize o enquadramento antes de adicionar configurações normativas.',true);return;}
 const disponiveis=(resposta.edificacoes||[]).flatMap(ed=>(ed.opcoes||[]).map(o=>novaAuto(o,ed)));
 let proxima=disponiveis.find(c=>!configuracoes.some(x=>x.id===c.id));
 if(!proxima){
   const base=sel()?.kind==='auto'?sel():configuracoes.find(c=>c.kind==='auto');
   if(!base){aviso('Não existem sistemas automáticos disponíveis para duplicar.',true);return;}
   proxima={...base,id:'auto-extra:'+(++seq),source_id:base.source_id||base.id,esguicho:''};
 }
 configuracoes.push(proxima);atual=proxima.id;mostrar();
 $('h3-adicionar-auto').disabled=!disponiveis.length;
}
function atualizarAcionamento(){const e=$('h3-acionamento');const g=window.SARHidrantesRede?.coletar?.();const hs=g?.nodes?.filter(n=>n.type==='H')||[];let saidas=0,pendente=false;for(const h of hs){const c=configuracoes.find(x=>x.id===h.configId);const exp=String(c?.data?.expedicao||'').trim().toLowerCase();if(exp==='simples')saidas++;else if(exp==='dupla')saidas+=2;else pendente=true;}const sp=window.SARHidrantesReferencia?.coletar?.()?.estado==='SP';const obrigatorio=sp&&!pendente&&saidas>6;const opt=e.querySelector('option[value="manual"]');opt.disabled=obrigatorio;if(obrigatorio)e.value='jockey';const n=$('h3-acionamento-info');if(n)n.textContent=pendente?'Quantidade de saídas a confirmar pelas configurações.':`${saidas} saída(s) identificada(s). ${obrigatorio?'Critério conservador SP: Jockey prevista; exceção de RTI elevada ainda não modelada.':'Jockey pode ser escolhida pelo projetista; conferir exigência aplicável.'}`;return e.value;}
function coletar(){return {versao:1,acionamento:atualizarAcionamento(),automaticas:resposta?configuracoes.filter(c=>c.kind==='auto').map(c=>({id:c.id,source_id:c.source_id||c.id,esguicho:c.esguicho||''})):[...selecoesSalvas.map(id=>({id,source_id:id,esguicho:esguichosSalvos.get(id)||''})),...extrasSalvos],personalizadas:configuracoes.filter(c=>c.kind==='custom').map(c=>({id:c.id,nome:c.nome,ref:c.ref,esguicho:c.esguicho||'',data:{...c.data}}))};}
function aplicar(dados){
 if(dados==null){novo();return;}
 if(typeof dados!=='object'||dados.versao!==1||!Array.isArray(dados.personalizadas)||!Array.isArray(dados.automaticas)||dados.personalizadas.length>100)throw new Error('JSON: configurações da Aba 03 inválidas.');
 $('h3-acionamento').value=['manual','jockey'].includes(dados.acionamento)?dados.acionamento:'';
 manualSalvo=dados.personalizadas.map((d,i)=>{
   if(!d||typeof d!=='object'||typeof d.data!=='object')throw new Error('JSON: configuração personalizada inválida.');
   const clean={};for(const f of ['expedicao','vazao','pressao','diam_esguicho','diam_mangueira'])clean[f]=String(d.data[f]??'').slice(0,70);
   return {id:'custom:'+String(d.id||i).slice(0,60),kind:'custom',ref:String(d.ref||'').slice(0,100),nome:String(d.nome||'').slice(0,120),esguicho:String(d.esguicho||'').slice(0,100),validated:false,data:{tipo:'Personalizada',volume:null,...clean}};
 });
 // Corrigir prefixo duplo sem carregar dados não verificados de classificação antiga.
 for(const c of manualSalvo){c.id='custom:'+c.id.replace(/^(custom:)+/,'');}
 configuracoes=[...manualSalvo];manualSalvo=[];
 esguichosSalvos=new Map(dados.automaticas.filter(o=>o&&typeof o.id==='string').map(o=>[o.id,String(o.esguicho||'').slice(0,100)]));
 selecoesSalvas=dados.automaticas.filter(o=>o&&typeof o.id==='string'&&!o.id.startsWith('auto-extra:')).map(o=>o.id);
 extrasSalvos=dados.automaticas.filter(o=>o&&typeof o.id==='string'&&o.id.startsWith('auto-extra:')&&typeof o.source_id==='string')
    .slice(0,60).map(o=>({id:o.id.slice(0,100),source_id:o.source_id.slice(0,150),esguicho:String(o.esguicho||'').slice(0,100)}));
 seq=Math.max(seq,configuracoes.length);
 resposta=null;assinatura='';atual=configuracoes[0]?.id||null;mostrar();
}
function novo(){$('h3-acionamento').value='';resposta=null;assinatura='';configuracoes=[];manualSalvo=[];selecoesSalvas=[];extrasSalvos=[];listaCatalogo=[];esguichosSalvos.clear();atual=null;seq=0;$('h3-pendencias').replaceChildren();aviso('');mostrar();}
$('h3-atualizar').addEventListener('click',()=>atualizar(true));
$('h3-adicionar-auto').addEventListener('click',adicionarAuto);
$('h3-adicionar-personalizada').addEventListener('click',criarPersonalizada);
$('h3-excluir').addEventListener('click',()=>{
 const c=sel();if(!c)return;
 if(configuracoes.length===1&&c.kind==='auto')return;
 if(!confirm('Excluir esta configuração do estudo?'))return;
 configuracoes=configuracoes.filter(x=>x!==c);
 atual=configuracoes[0]?.id||null;mostrar();
});
$('h3-esguicho').addEventListener('change',()=>{const c=sel();if(!c)return;c.esguicho=$('h3-esguicho').value;if(c.kind==='custom')c.validated=false;montarEsquichos(c);});
for(const f of personalizadosEditaveis){$('h3-'+f).addEventListener('input',e=>{const c=sel();if(c?.kind!=='custom')return;c.data[f]=e.target.value;c.validated=false;if(f==='diam_esguicho')montarEsquichos(c);$('h3-validacao').textContent='Parâmetros alterados; verificação pendente.';});}
$('h3-nome').addEventListener('input',e=>{const c=sel();if(c?.kind!=='custom')return;c.nome=e.target.value.slice(0,120);cards();});
$('h3-ref').addEventListener('change',e=>{const c=sel();if(c?.kind!=='custom')return;c.ref=e.target.value;cards();});
$('h3-validar').addEventListener('click',async()=>{
 const c=sel();if(c?.kind!=='custom')return;
 $('h3-validar').disabled=true;
 try{const r=await enviar('validar_personalizada',c.data);c.validated=!!r.valida;$('h3-validacao').textContent=r.aviso;aviso('Parâmetros personalizados verificados pelo motor SAR.');}
 catch(e){c.validated=false;aviso(e.message,true);}
 finally{$('h3-validar').disabled=false;}
});
document.querySelector('[data-tab="aba3"]')?.addEventListener('click',()=>{setTimeout(()=>{atualizar();atualizarAcionamento();},0);});$('h3-acionamento').addEventListener('change',atualizarAcionamento);
// A Aba 04 recebe exclusivamente as configurações já definidas aqui.
// Não reclassifica ocupações e não replica regras normativas no navegador.
function listarParaRede(){
 return configuracoes.map(c=>({
  id:String(c.id),
  edificacao_id:c.edificacao_id==null?null:String(c.edificacao_id),
  nome:c.kind==='auto'?'Automática — '+(c.data?.tipo||'Sistema de hidrantes')+(c.nomeEd?' · '+c.nomeEd:''):(c.nome||'Configuração personalizada'),
  tipo:c.data?.tipo||'',
  mangueiraDN:c.data?.diam_mangueira??null,
  vazao:c.data?.vazao??null,
  pressao:c.data?.pressao??null,
  expedicao:c.data?.expedicao||'',
  kind:c.kind,
  esguichoCatalogo:listaCatalogo.find(e=>String(e.id)===String(c.esguicho))||null,
  data:{...c.data}
 }));
}
window.SARHidrantesConfiguracoes=Object.freeze({coletar,aplicar,novo,atualizar,listarParaRede,clienteCadastro:cliente,
 solicitarMotor:(operacao,dados)=>{
  if(!['listar_bibliotecas','calcular_rede','calcular_cenarios','calcular_automatico','prever_esguichos'].includes(operacao))throw new Error('Operação hidráulica inválida.');
  return enviar(operacao,dados,'/api/incendio/hidrantes/rede');
 }
});
mostrar();
})();
