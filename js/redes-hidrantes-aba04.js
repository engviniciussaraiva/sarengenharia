/* SAR — Integração da Aba 04 (rede isométrica) ao estudo avulso existente.
 * Somente sincroniza dados e geometria; não executa cálculos hidráulicos.
 * A aplicação isométrica está isolada em um iframe da mesma origem para
 * preservar as Abas 01, 02 e 03 sem conflito de CSS ou atalhos (F5). */
(()=>{'use strict';
const frame=document.getElementById('sar-aba04-frame');
if(!frame)return;
let pendingRede=null,haPendente=false;
function app(){try{return frame.contentWindow?.SARHidrantesAba04||null;}catch(_){return null;}}
function dados(){
 return {
  edificacoes:window.SARHidrantesEdificacoes?.coletar?.()?.edificacoes||[],
  configuracoes:window.SARHidrantesConfiguracoes?.listarParaRede?.()||[]
 };
}
function sincronizar(){const a=app();if(!a)return false;a.contexto(dados());return true;}
function entregarRede(){const a=app();if(!a)return;
 if(haPendente){a.aplicar(pendingRede);haPendente=false;}
 sincronizar();
}
function coletar(){const a=app();return a?a.coletar():(haPendente?structuredClone(pendingRede):null);}
function aplicar(rede){
 // Somente redes de estudo validadas pela aplicação gráfica. Nenhuma operação
 // substitui o cadastro de edificações ou as configurações normativas.
 pendingRede=rede?structuredClone(rede):null;haPendente=true;
 entregarRede();
}
function novo(){aplicar(null);sincronizar();}
function quantidade(){return app()?.quantidade?.()??0;}
function notificarMudanca(){
 const campo=document.getElementById('h3-quantidade');
 if(campo)campo.value=quantidade()||'';
}
window.SARHidrantesRede=Object.freeze({coletar,aplicar,novo,quantidade,sincronizar,notificarMudanca});
frame.addEventListener('load',entregarRede);
const tab=document.querySelector('[data-tab="aba4"]');
if(tab)tab.addEventListener('click',()=>{
 // Primeiro renderiza os cards com os dados atuais da Aba 02. Quando a Aba 03
 // tiver dados atualizados, sincroniza novamente sem apagar o traçado.
 queueMicrotask(sincronizar);
 const promise=window.SARHidrantesConfiguracoes?.atualizar?.();
 if(promise&&typeof promise.then==='function')promise.then(sincronizar,()=>{});
});
if(frame.contentDocument?.readyState==='complete')entregarRede();
})();
