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
let vinculosSalvos=[],listaCatalogo=[];
const configPendente=c=>c?.kind==='auto'&&(!resposta||assinatura!==fingerprint());
const normaVisivel=d=>d?.normas_enquadramento||d?.norma||'';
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
 // Apenas entradas efetivamente lidas pela API: a divisão retornada pela
 // Aba 02 não altera a assinatura nem provoca consulta redundante.
 return {uf:referencia.estado||'',edificacoes:edificacoes.map(ed=>({
   id:ed.id,nome:ed.nome,area:ed.area,ocupacaoUnica:ed.ocupacaoUnica,
   ajuste:ed.ajuste,cargaManual:ed.cargaManual,justificativa:ed.justificativa,
   ocupacoes:(ed.ocupacoes||[]).map(o=>({id:o.id,grupo:o.grupo,atividade:o.atividade,altura:o.altura,pavimento:o.pavimento,area:o.area})),
   ...(ed.dados_complementares?{dados_complementares:{...ed.dados_complementares}}:{})
 }))};
}
function fingerprint(){return JSON.stringify(dadosAba02());}
const idAuto=o=>`auto:${o.edificacao_id}:${o.chave}:${o.ocupacao_id??''}`;
function novaAuto(o,ed){const id=idAuto({...o,edificacao_id:ed.edificacao_id});return {id,source_id:id,kind:'auto',edificacao_id:ed.edificacao_id,nomeEd:ed.nome,data:o,esguicho:'',validated:false};}
function fontes(result=resposta){return (result?.edificacoes||[]).flatMap(ed=>(ed.opcoes||[]).map(o=>novaAuto(o,ed)));}
function novoIdExtra(){let id;do{id='auto-extra:'+(++seq);}while(configuracoes.some(c=>c.id===id));return id;}
function reconstituir(result){
 const disponiveis=fontes(result);
 const anteriores=resposta&&configuracoes.some(c=>c.kind==='auto')?
   configuracoes.filter(c=>c.kind==='auto'):vinculosSalvos;
 const autom=[],ids=new Set();
 for(const ed of result.edificacoes||[]){
   const itens=disponiveis.filter(c=>c.edificacao_id===ed.edificacao_id);
   let presentes=0;
   for(const prev of anteriores){
     const fonte=itens.find(x=>x.id===(prev.source_id||prev.id));
     if(!fonte||ids.has(prev.id))continue;
     autom.push({...fonte,id:prev.id,source_id:fonte.id,esguicho:prev.esguicho||'',...(tipo2(fonte)&&[50,65].includes(prev.dn_rede_adotado)?{dn_rede_adotado:prev.dn_rede_adotado}:{})});ids.add(prev.id);presentes++;
   }
   if(!presentes&&itens.length&&!ids.has(itens[0].id)){autom.push(itens[0]);ids.add(itens[0].id);}
 }
 const custom=configuracoes.filter(c=>c.kind==='custom');
 const salvos=manualSalvo.filter(x=>!custom.some(y=>y.id===x.id));
 configuracoes=[...autom,...custom,...salvos];manualSalvo=[];vinculosSalvos=[];
 if(!configuracoes.some(c=>c.id===atual))atual=configuracoes[0]?.id||null;
 $('h3-adicionar-auto').disabled=!disponiveis.length;
}
const tipo2=c=>c?.kind==='auto'&&Number(c.data?.dn_min_rede_mm)===50&&/^Tipo 2(?:$|\s|-)/i.test(String(c.data?.tipo||''));
function variantes(c){
 if(c?.kind!=='auto'||configPendente(c)||c.data?.permite_selecionar_variante!==true)return [];
 return fontes().filter(f=>f.edificacao_id===c.edificacao_id&&f.data.permite_selecionar_variante===true&&
   f.data.enquadramento_id===c.data.enquadramento_id&&f.data.ocupacao_id===c.data.ocupacao_id);
}
function trocarVariante(){
 const c=sel();
 if(tipo2(c)){
  const v=Number($('h3-tipo').value);
  if([50,65].includes(v)){c.dn_rede_adotado=v;mostrar();atualizarAcionamento();}return;
 }
 const f=variantes(c).find(x=>x.source_id===$('h3-tipo').value);
 if(!c||!f||f.source_id===c.source_id)return;
 // Preservar o identificador da configuração vinculada à rede.
 // Todas as propriedades vêm em conjunto da nova opção retornada pela API.
 c.source_id=f.source_id;c.data=f.data;c.esguicho='';c.validated=false;mostrar();atualizarAcionamento();
}
function dnEsguicho(valor){
 const raw=String(valor??'').trim().toLowerCase();
 const dn=/^(?:dn\s*)?(40|65)(?:[.,]0+)?(?:\s*mm)?$/.exec(raw)?.[1];
 if(dn)return Number(dn);
 if(/1\s*[. -]?\s*[½]|1\s*[. -]?\s*1\/2/.test(raw))return 40;
 if(/2\s*[. -]?\s*[½]|2\s*[. -]?\s*1\/2/.test(raw))return 65;
 return null;
}
// REV03E5K — seleção pela configuração fornecida pela API; nenhum K no frontend.
function esguichoCompactoFixo(e){
 return String(e?.tipo_jato||'').trim().toLowerCase()==='jato compacto' &&
  e?.forma_dimensionamento==='fator_k' && e?.disponivel_calculo!==false &&
  Number.isFinite(Number(e.k_lmin_mca)) && Number(e.k_lmin_mca)>0;
}
function montarEsquichos(c){
 const el=$('h3-esguicho'), anterior=String(c.esguicho||''), requerido=dnEsguicho(c.data?.diam_esguicho);
 const permitidos=requerido?listaCatalogo.filter(e=>dnEsguicho(e.diametro_nominal)===requerido && esguichoCompactoFixo(e)):[];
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
 $('h3-k').value=cadastrado?br(cadastrado.k_lmin_mca)+' (L/min/√mca) · Jato compacto':'';

}
function cards(){
 const holder=$('h3-cards');holder.replaceChildren();
 configuracoes.forEach((c,i)=>{
  const b=document.createElement('button');b.type='button';b.className='h3-card'+(c.kind==='custom'?' custom':'')+(c.id===atual?' selected':'');b.setAttribute('aria-pressed',String(c.id===atual));
  const forte=document.createElement('strong');forte.textContent=`Configuração ${String(i+1).padStart(2,'0')} — ${c.kind==='auto'?(configPendente(c)?'Atualização pendente':'Automática · '+(c.data.tipo||'Normativa')):'Personalizada'+(c.nome?' · '+c.nome:'')}`;
  const pequeno=document.createElement('small');pequeno.textContent=c.kind==='auto'?`${c.nomeEd} · ${c.data.divisao} · ${normaVisivel(c.data)}`:(c.ref||'Critério do projetista')+' · Parâmetros do usuário';
  b.append(forte,pequeno);b.addEventListener('click',()=>{atual=c.id;mostrar();});holder.append(b);
 });
 $('h3-excluir').hidden=!sel() || (configuracoes.length===1 && sel()?.kind==='auto');
 $('h3-status').textContent=`${configuracoes.length} configuração(ões). Cada hidrante poderá utilizar uma configuração na Aba 04.`;
}
function mostrar(){
 const selecionada=sel(), c=configPendente(selecionada)?null:selecionada, personalizado=c?.kind==='custom';
 $('h3-form').hidden=!c;
 $('h3-vazio').hidden=!!c;
 if(!c){
  $('h3-origem').textContent='';
  $('h3-modo').textContent='Configuração automática';$('h3-modo').classList.toggle('custom',false);
  $('h3-ajuda').textContent='Aguardando conclusão do enquadramento.';
  $('h3-vazio').textContent=configPendente(selecionada)?
   'Dados da Aba 02 alterados. Atualize o enquadramento.':
   'Confira os dados da edificação na Aba 02 ou crie uma configuração personalizada.';
  cards();return;
 }
 $('h3-modo').textContent=personalizado?'Configuração personalizada':'Configuração automática';
 $('h3-modo').classList.toggle('custom',personalizado);
 $('h3-ajuda').textContent=personalizado?'Vazão, pressão, diâmetros e expedição editáveis. As regras normativas não são presumidas.':'Os parâmetros foram determinados pelo motor SAR a partir das Abas 01/02 e das tabelas normativas.';
 $('h3-origem').textContent=personalizado?'Configuração informada pelo projetista; sem enquadramento normativo automático.':
    `${c.nomeEd} · ${c.data.divisao} · carga ${br(c.data.carga_mj_m2)} MJ/m² · ${normaVisivel(c.data)} · ${c.data.grupo_enquadramento} · alternativa ${c.data.opcao_sistema}`;
 const d=personalizado?c.data:{...c.data,esguicho:c.esguicho};
 const alternativas=variantes(c),tipoEl=$('h3-tipo');
 if(tipo2(c)){
   tipoEl.replaceChildren(opt('Tipo 2 — rede e válvula DN 65','65'),opt('Tipo 2 — rede e válvula DN 50','50'));
   tipoEl.value=String(c.dn_rede_adotado||65);tipoEl.disabled=false;
 }else if(alternativas.length>1){
   tipoEl.replaceChildren(...alternativas.map(a=>opt(a.data.tipo,a.source_id)));
   tipoEl.value=c.source_id;tipoEl.disabled=false;
 }else{
   tipoEl.replaceChildren(opt(personalizado?'Personalizada':d.tipo||'A determinar',d.tipo||''));
   tipoEl.disabled=true;
 }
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
   (c.data.reserva_pendente?'RTI pendente: ocupação mista exige análise normativa.':c.data.volume==null?'RTI depende da vazão de cálculo ou regra especial.':c.data.referencia_rti?
   `RTI determinada por ${c.data.referencia_rti}, área de referência: ${br(c.data.area_rti_m2)} m².`:'Reserva determinada pela tabela normativa.');
 cards();
}
let atualizacaoPendente=null,assinaturaEmConsulta='';
function atualizar(forcar=false){
 const prevista=fingerprint();
 if(atualizacaoPendente)return assinaturaEmConsulta===prevista?atualizacaoPendente:atualizacaoPendente.then(()=>atualizar(forcar));
 assinaturaEmConsulta=prevista;
 const p=atualizarInterno(forcar);
 atualizacaoPendente=p.finally(()=>{atualizacaoPendente=null;assinaturaEmConsulta='';});
 return atualizacaoPendente;
}
async function atualizarInterno(forcar=false){
 if(calculando)return;
 const dados=dadosAba02(),assin=JSON.stringify(dados);
 if(!forcar&&resposta&&assin===assinatura){atualizarAcionamento();return;}
 if(!dados.edificacoes.length){resposta=null;assinatura='';configuracoes=configuracoes.filter(c=>c.kind==='custom');$('h3-pendencias').replaceChildren();mostrar();aviso('Cadastre a edificação e a ocupação na Aba 02 para obter os parâmetros automáticos.');return;}
 if(dados.uf!=='SP'){aviso('A configuração automática está disponível somente para SP — IT 22. Preencha a UF na Aba 01.',true);return;}
 calculando=true;$('h3-atualizar').disabled=true;mostrar();aviso('Consultando os bancos de enquadramento, sistemas e reserva no Railway...');
 try{
  const inicio=performance.now();const r=await enviar('obter_configuracoes',dados);const duracao=((performance.now()-inicio)/1000).toLocaleString('pt-BR',{maximumFractionDigits:2});
  // Evitar exibir resultados de uma edificação alterada enquanto a API respondia.
  if(fingerprint()!==assin){aviso('Os dados da Aba 02 foram modificados. Clique em Atualizar enquadramento.',true);return;}
  resposta=r;assinatura=assin;listaCatalogo=Array.isArray(r.catalogo_esguichos)?r.catalogo_esguichos.filter(esguichoCompactoFixo):[];
  reconstituir(r);

  const alertas=(r.edificacoes||[]).flatMap(e=>(e.alertas||[]).map(a=>`${e.nome}: ${a}`));
  if((r.edificacoes||[]).some(e=>e.status==='pendente'&&(e.campos_complementares||[]).length))
    alertas.push('Confira os campos complementares da edificação na Aba 02 e atualize o enquadramento.');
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
 if(assinatura!==fingerprint()){aviso('Atualize o enquadramento antes de adicionar configurações normativas.',true);return;}
 const disponiveis=fontes();
 let proxima=disponiveis.find(c=>!configuracoes.some(x=>x.kind==='auto'&&(x.source_id||x.id)===c.source_id));
 if(proxima&&configuracoes.some(x=>x.id===proxima.id))proxima={...proxima,id:novoIdExtra()};
 if(!proxima){
   const base=sel()?.kind==='auto'&&!configPendente(sel())?sel():configuracoes.find(c=>c.kind==='auto'&&!configPendente(c));
   if(!base){aviso('Não existem sistemas automáticos disponíveis para duplicar.',true);return;}
   proxima={...base,id:novoIdExtra(),source_id:base.source_id||base.id,esguicho:''};
 }
 configuracoes.push(proxima);atual=proxima.id;mostrar();
 $('h3-adicionar-auto').disabled=!disponiveis.length;
}
function atualizarAcionamento(){const e=$('h3-acionamento');const g=window.SARHidrantesRede?.coletar?.();const hs=g?.nodes?.filter(n=>n.type==='H')||[];let saidas=0,pendente=false;for(const h of hs){const c=configuracoes.find(x=>x.id===h.configId&&!configPendente(x));const exp=String(c?.data?.expedicao||'').trim().toLowerCase();if(exp==='simples')saidas++;else if(['dupla','duplo'].includes(exp))saidas+=2;else pendente=true;}const sp=window.SARHidrantesReferencia?.coletar?.()?.estado==='SP';const obrigatorio=sp&&!pendente&&saidas>6;const opt=e.querySelector('option[value="manual"]');opt.disabled=obrigatorio;if(obrigatorio)e.value='jockey';const n=$('h3-acionamento-info');if(n)n.textContent=pendente?'Quantidade de saídas a confirmar pelas configurações.':`${saidas} saída(s) identificada(s). ${obrigatorio?'Critério conservador SP: Jockey prevista; exceção de RTI elevada ainda não modelada.':'Jockey pode ser escolhida pelo projetista; conferir exigência aplicável.'}`;return e.value;}
function coletar(){
 return {versao:1,acionamento:atualizarAcionamento(),automaticas:resposta?
   configuracoes.filter(c=>c.kind==='auto').map(c=>({id:c.id,source_id:c.source_id||c.id,esguicho:c.esguicho||'',...(tipo2(c)&&c.dn_rede_adotado?{dn_rede_adotado:c.dn_rede_adotado}:{})})):
   vinculosSalvos.map(c=>({...c})),
   personalizadas:configuracoes.filter(c=>c.kind==='custom').map(c=>({id:c.id,nome:c.nome,ref:c.ref,esguicho:c.esguicho||'',data:{...c.data}}))};
}
function aplicar(dados){
 if(dados==null){novo();return;}
 if(typeof dados!=='object'||dados.versao!==1||!Array.isArray(dados.personalizadas)||!Array.isArray(dados.automaticas)||dados.personalizadas.length>100)throw new Error('JSON: configurações da Aba 03 inválidas.');
 // Migração de estudos REV03E5K7: os valores passam a pertencer à Aba 02.
 if(dados.dados_complementares!==undefined)window.SARHidrantesEdificacoes?.importarComplementares?.(dados.dados_complementares);
 $('h3-acionamento').value=['manual','jockey'].includes(dados.acionamento)?dados.acionamento:'';
 manualSalvo=dados.personalizadas.map((d,i)=>{
   if(!d||typeof d!=='object'||typeof d.data!=='object')throw new Error('JSON: configuração personalizada inválida.');
   const clean={};for(const f of ['expedicao','vazao','pressao','diam_esguicho','diam_mangueira'])clean[f]=String(d.data[f]??'').slice(0,70);
   return {id:'custom:'+String(d.id||i).slice(0,60),kind:'custom',ref:String(d.ref||'').slice(0,100),nome:String(d.nome||'').slice(0,120),esguicho:String(d.esguicho||'').slice(0,100),validated:false,data:{tipo:'Personalizada',volume:null,...clean}};
 });
 // Corrigir prefixo duplo sem carregar dados não verificados de classificação antiga.
 for(const c of manualSalvo){c.id='custom:'+c.id.replace(/^(custom:)+/,'');}
 configuracoes=[...manualSalvo];manualSalvo=[];
 const ids=new Set();
 vinculosSalvos=dados.automaticas.filter(o=>o&&typeof o.id==='string'&&
   /^(auto:|auto-extra:)/.test(o.id)&&o.id.length<=150&&!ids.has(o.id)&&ids.add(o.id))
   .map(o=>({id:o.id,source_id:typeof o.source_id==='string'&&o.source_id.startsWith('auto:')?o.source_id.slice(0,150):o.id,esguicho:String(o.esguicho||'').slice(0,100),...([50,65].includes(o.dn_rede_adotado)?{dn_rede_adotado:o.dn_rede_adotado}:{})}));
 seq=Math.max(seq,configuracoes.length,...vinculosSalvos.map(o=>Number(/^auto-extra:(\d+)$/.exec(o.id)?.[1])||0));
 resposta=null;assinatura='';atual=configuracoes[0]?.id||null;mostrar();
}
function novo(){$('h3-acionamento').value='';resposta=null;assinatura='';configuracoes=[];manualSalvo=[];vinculosSalvos=[];listaCatalogo=[];atual=null;seq=0;$('h3-pendencias').replaceChildren();aviso('');mostrar();}
$('h3-tipo').addEventListener('change',trocarVariante);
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
 return configuracoes.filter(c=>!configPendente(c)).map(c=>({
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
  data:{...c.data,...(tipo2(c)&&c.dn_rede_adotado?{dn_rede_adotado:c.dn_rede_adotado}:{})}
 }));
}
window.SARHidrantesConfiguracoes=Object.freeze({coletar,aplicar,novo,atualizar,listarParaRede,clienteCadastro:cliente,
 solicitarMotor:(operacao,dados)=>{
  if(!['listar_bibliotecas','calcular_rede','calcular_cenarios','calcular_automatico'].includes(operacao))throw new Error('Operação hidráulica inválida.');
  return enviar(operacao,dados,'/api/incendio/hidrantes/rede');
 }
});
mostrar();
})();

