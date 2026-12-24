/* SAR — Referência IBGE para municípios e altitude.
 * Dados públicos, leitura autenticada da tabela própria; sem alterar
 * o motor hidráulico nem a fórmula de NPSH.
 */
(()=>{
'use strict';
const campo=document.getElementById('av-municipio');
const lista=document.getElementById('av-municipios-ibge');
const aviso=document.getElementById('av-municipios-status');
if(!campo||!lista||!aviso)return;
const FONTE='IBGE - Cadastro de Localidades Selecionadas 2010';
const UF_ATIVA='SP', TOTAL_SP=645;
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim().replace(/\s+/g,' ');
const fmtAlt=v=>Number(v).toLocaleString('pt-BR',{maximumFractionDigits:2,useGrouping:false});
const disp=s=>String(s).toLocaleLowerCase('pt-BR').split(/\s+/).map((v,i)=>i&&['da','das','de','do','dos','e'].includes(v)?v:v.replace(/(^|[-'’])\p{L}/gu,c=>c.toLocaleUpperCase('pt-BR'))).join(' ');
const autorizada=()=>document.documentElement.getAttribute('data-sar-autorizado')==='true';
function refAtual(){
 const r=window.SARHidrantesReferencia?.coletar?.()||{};
 const uf=String(r.estado||'').trim();
 const municipio=String(r.municipio||'').trim();
 return {uf,municipio,key:uf+'|'+norm(municipio)};
}
let catalogo=null,pendente=null,ultimaFalha=0,erroUltimo=null,ativo=null;
function validarCatalogo(data){
 if(!Array.isArray(data)||data.length!==TOTAL_SP)throw Error('Carga de municípios SP incompleta.');
 const codes=new Set(), rows=new Map();
 for(const row of data){
  const code=String(row?.codigo_ibge??''), key=norm(row?.municipio), alt=row?.altitude_m;
  if(!/^35\d{5}$/.test(code)||codes.has(code)||row.uf!==UF_ATIVA||!key||rows.has(key)||norm(row.municipio_chave)!==key||
     !['number','string'].includes(typeof alt)||String(alt).trim()===''||!Number.isFinite(Number(alt))||Number(alt)<-500||Number(alt)>5000||
     row.fonte!==FONTE||Number(row.ano_referencia)!==2010)throw Error('Registro IBGE inválido ou duplicado.');
  codes.add(code);rows.set(key,{codigo_ibge:code,municipio:disp(row.municipio),altitude_m:Number(alt),ano:2010});
 }
 return rows;
}
async function carregar(){
 if(catalogo)return catalogo;
 if(pendente)return pendente;
 if(erroUltimo&&Date.now()-ultimaFalha<5000)throw erroUltimo;
 pendente=(async()=>{
  if(!autorizada())throw Error('Aguarde a autorização SAR.');
  const getClient=window.SARHidrantesConfiguracoes?.clienteCadastro;
  if(typeof getClient!=='function')throw Error('Cliente SAR indisponível.');
  const sb=await getClient();
  const sessao=await sb.auth.getSession();
  if(sessao?.error||!sessao?.data?.session?.access_token)throw Error('Sessão indisponível.');
  const {data,error}=await sb.from('sareng_municipios_altitude')
     .select('codigo_ibge,uf,municipio,municipio_chave,altitude_m,fonte,ano_referencia')
     .eq('uf',UF_ATIVA).order('municipio').range(0,999);
  if(error)throw Error('Base de referência indisponível.');
  catalogo=validarCatalogo(data);
  erroUltimo=null;return catalogo;
 })();
 try{return await pendente;}
 catch(e){ultimaFalha=Date.now();erroUltimo=e;throw e;}
 finally{pendente=null;}
}
function mostrarAvisoLista(txt){aviso.textContent=txt;aviso.hidden=!txt;}
async function atualizarLista(){
 const r=refAtual();
 if(r.uf!==UF_ATIVA||!autorizada()){lista.replaceChildren();mostrarAvisoLista('');return;}
 try{
  const dados=await carregar();
  if(refAtual().uf!==UF_ATIVA)return;
  if(lista.children.length===TOTAL_SP){mostrarAvisoLista('');return;}
  const options=[...dados.values()].map(row=>{const o=document.createElement('option');o.value=row.municipio;return o;});
  lista.replaceChildren(...options);
  mostrarAvisoLista('');
 }catch(_){
  if(refAtual().uf===UF_ATIVA)mostrarAvisoLista('Sugestões IBGE indisponíveis. Informe o município normalmente.');
 }
}
function conectado(b){return ativo===b&&b.alt.isConnected;}
function atribuir(b,value){
 if(b.alt.value!==value){b.alt.value=value;b.atualizar();}
}
function mensagem(b){
 if(!conectado(b))return;
 const r=refAtual(),row=b.row;
 if(b.mode==='manual'||b.mode==='blank'){
  if(row){
   const alerta=b.manualKey!==r.key?' Município alterado: confirme a altitude informada para o novo local.':' Confirme a altitude real da obra.';
   b.nota.textContent='IBGE — sede municipal (2010): '+row.municipio+', '+fmtAlt(row.altitude_m)+' m. Valor editável mantido.'+alerta;
  }else b.nota.textContent=b.manualKey!==r.key?'Município alterado: confirme a altitude informada para o novo local.':'Altitude informada pelo projetista; confirme a altitude real da obra.';
  return;
 }
 if(row){
  b.nota.textContent='IBGE — sede municipal (2010): '+row.municipio+', '+fmtAlt(row.altitude_m)+' m. Confirme ou altere para a altitude real da obra.';
 }else if(b.pending)b.nota.textContent='Consultando altitude de referência do IBGE…';
 else if(b.failed)b.nota.textContent='Base IBGE indisponível. Informe a altitude real da obra.';
 else if(r.uf===UF_ATIVA&&r.municipio)b.nota.textContent='Município não localizado na base IBGE. Confira a Aba 01 ou informe a altitude.';
 else b.nota.textContent='Informe o município na Aba 01 ou a altitude real da obra.';
}
function usarReferencia(b,dados,r){
 if(!conectado(b)||refAtual().key!==r.key)return;
 b.pending=false;b.failed=false;b.row=dados.get(norm(r.municipio))||null;
 if(b.mode!=='manual'&&b.mode!=='blank'){
  if(b.row){b.mode='auto';atribuir(b,fmtAlt(b.row.altitude_m));}
  else{b.mode='empty';atribuir(b,'');}
 }
 mensagem(b);
}
function atualizarAltitude(){
 const b=ativo;if(!b||!conectado(b))return;
 const r=refAtual();
 if(r.key!==b.key){
  b.key=r.key;b.row=null;b.failed=false;
  if(b.mode==='auto'||b.mode==='blank'){b.mode='empty';atribuir(b,'');}
 }
 const seq=++b.seq;
 if(r.uf!==UF_ATIVA||!r.municipio||!autorizada()){
  b.pending=false;b.failed=false;b.row=null;mensagem(b);return;
 }
 if(catalogo){usarReferencia(b,catalogo,r);return;}
 b.pending=true;b.failed=false;mensagem(b);
 carregar().then(dados=>{
  if(b.seq===seq)usarReferencia(b,dados,r);
 }).catch(()=>{
  if(!conectado(b)||b.seq!==seq||refAtual().key!==r.key)return;
  b.pending=false;b.failed=true;b.row=null;mensagem(b);
 });
}
function vincularAltitude(alt,nota,atualizar){
 const b={alt,nota,atualizar,key:null,manualKey:null,mode:alt.value.trim()?'manual':'empty',row:null,seq:0,pending:false,failed:false};
 ativo=b;
 if(b.mode==='manual')b.manualKey=refAtual().key;
 alt.addEventListener('input',e=>{
  if(!conectado(b))return;
  if(alt.value.trim()){b.mode='manual';b.manualKey=refAtual().key;}
  else if(e.isTrusted){b.mode='blank';b.manualKey=refAtual().key;}
  else{
   // JSON anterior com altitude vazia pode receber sugestão.
   // Um valor restaurado não vazio nunca é substituído pela consulta.
   b.mode='empty';atualizarAltitude();return;
  }
  mensagem(b);
 });
 atualizarAltitude();
}
function referenciaMudou(){atualizarLista();atualizarAltitude();}
window.addEventListener('sar:uf-alterada',referenciaMudou);
campo.addEventListener('input',atualizarAltitude);
campo.addEventListener('change',()=>{atualizarLista();atualizarAltitude();});
window.addEventListener('sar:pagina-autorizada',referenciaMudou,{once:true});
window.SARHidrantesMunicipios=Object.freeze({vincularAltitude});
if(autorizada())referenciaMudou();
})();
