/* Karaoke web (versión estática para móvil). Sin servidor propio: la lista y las fichas son archivos,
   las letras se piden a lrclib.net al momento y los ajustes se guardan en el propio dispositivo. */
(()=>{
const $=i=>document.getElementById(i);
const LS={get:(k,d)=>{try{const v=localStorage['kw.'+k];return v===undefined?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage['kw.'+k]=JSON.stringify(v)}catch(e){}}};
let base=[],songs=[],filt=LS.get('oc',''),txt='',player=null,apiOk=false,want=null,curV=null,pend=null,lines=[],cur=-1,off=0,lrcId=null,ficha=null,fs=LS.get('fs',0),wake=null,pide=0,startT=0;
const offs=LS.get('off2',{}),qs=LS.get('q',{});

// ---------- utilidades ----------
const say=t=>{$('msg').textContent=t;$('msg').style.opacity=1;clearTimeout(say.k);say.k=setTimeout(()=>$('msg').style.opacity=0,3000)};
const hit=b=>{if(!b)return;b.classList.add('hit');setTimeout(()=>b.classList.remove('hit'),600)};
const vid=u=>{const m=(u||'').match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/);return m?m[1]:null};
const norm=s=>(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const mmss=s=>(s=Math.max(0,s|0),Math.floor(s/60)+':'+String(s%60).padStart(2,'0'));
const ocs=so=>[].concat(so.ocasion||[]);
const name=so=>{if(so.artista&&so.titulo)return[so.titulo,so.artista];const p=(so.t||so.v).split(/\s[-–—]\s/);return p.length>1?[p.slice(1).join(' - '),p[0]]:[so.t||so.v,'']};
const clean=t=>(t||'').replace(/\s*[\(\[][^\)\]]*(official|video|audio|lyric|letra|visuali[sz]er|remaster|hd|4k|mv|live)[^\)\]]*[\)\]]/gi,'').replace(/\b(official (music )?video|official audio|lyrics?|video oficial)\b/gi,'').replace(/\s*\|.*$/,'').replace(/["“”]/g,'').replace(/\s+(ft\.?|feat\.?)\s.*$/i,'').replace(/\s+/g,' ').trim();
const find=v=>songs.find(x=>x.v===v)||LS.get('extra',[]).find(x=>x.v===v);
const ancho=()=>matchMedia('(min-width:900px) and (pointer:fine)').matches;
const vis=()=>songs.filter(so=>!filt||ocs(so).includes(filt));

// ---------- lista ----------
function merge(){const ex=LS.get('extra',[]),hid=new Set(LS.get('hid',[]));songs=[...base,...ex.filter(e=>!base.some(b=>b.v===e.v))].filter(s=>!hid.has(s.v));render()}
function render(){
 const o=[...new Set(songs.flatMap(ocs).filter(Boolean))];if(filt&&!o.includes(filt))filt='';
 $('chips').replaceChildren(...['',...o].map(v=>{const c=document.createElement('div');c.className='chip'+(v===filt?' on':'');c.textContent=v||'Todas';
  c.onclick=()=>{filt=v;LS.set('oc',v);render();say(v?'Mostrando: '+v:'Mostrando todas')};return c}));
 const n=norm(txt);
 const L=songs.filter(so=>(n||!filt||ocs(so).includes(filt))&&(!n||norm(so.t+' '+(so.artista||'')+' '+(so.titulo||'')).includes(n)));
 $('cnt').textContent=L.length+' canciones'+(filt&&!n?' · '+filt:'')+(n?' · «'+txt+'»':'');
 $('li').replaceChildren(...L.map(so=>{const r=document.createElement('div'),s=document.createElement('span'),ic=document.createElement('i'),[ti,ar]=name(so);
  const c=so.v===curV,p=so.v===pend;r.className='it'+(c?' cur':(p?' pend':''));ic.textContent=c?'🔊':(p?'⏳':'▶');s.textContent=ti;
  if(ar){const sm=document.createElement('small');sm.textContent=ar;s.append(sm)}
  r.onclick=()=>{play(so.v);say('Poniendo: '+ti)};r.append(ic,s);return r}));
 if(!L.length)$('li').innerHTML='<p class="help">No hay canciones que coincidan. Si tiene un enlace de YouTube, péguelo arriba.</p>';
 const c=$('li').querySelector('.cur');if(c&&!render.done){render.done=1;c.scrollIntoView({block:'center'})}}
// ---------- clave de acceso: la lista va cifrada; la clave se pide una vez por aparato ----------
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),a64=u=>btoa(String.fromCharCode(...u));
async function abre(enc,raw){const k=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
 return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(enc.iv)},k,b64(enc.data))))}
async function deriva(clave,enc){const m=await crypto.subtle.importKey('raw',new TextEncoder().encode(clave),'PBKDF2',false,['deriveBits']);
 return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:b64(enc.salt),iterations:enc.iter},m,256))}
const usa=l=>{base=Array.isArray(l)?l:[];merge()};
if(!(window.crypto&&crypto.subtle))$('li').innerHTML='<p class="help">Este navegador no permite abrir la lista. Actualice el sistema o use Safari o Chrome.</p>';
else fetch('canciones.enc.json',{cache:'no-cache'}).then(r=>r.json()).then(async enc=>{
 const g=LS.get('llave',null);if(g&&g.salt===enc.salt){try{return usa(await abre(enc,b64(g.k)))}catch(e){}}
 $('gate').style.display='flex';$('gk').focus();
 $('gf').onsubmit=async ev=>{ev.preventDefault();const c=$('gk').value;if(!c)return;$('gm').textContent='Comprobando…';
  try{const raw=await deriva(c,enc),l=await abre(enc,raw);LS.set('llave',{salt:enc.salt,k:a64(raw)});$('gate').style.display='none';$('gk').value='';usa(l)}
  catch(e){$('gm').textContent='Clave incorrecta';$('gk').select()}}
}).catch(()=>{$('li').innerHTML='<p class="help">No se pudo cargar la lista. Compruebe la conexión.</p>'});

// ---------- YouTube ----------
window.onYouTubeIframeAPIReady=()=>{apiOk=true;if(want){const v=want;want=null;play(v)}else crea()};
// El reproductor se crea al abrir la app (sin vídeo) para que al elegir canción solo haya que cargarla.
function crea(v){player=new YT.Player('player',{...(v?{videoId:v}:{}),playerVars:{autoplay:1,playsinline:1,rel:0,modestbranding:1,origin:location.origin},events:{
  onReady:e=>{window.ytListo=1;player.listo=1;if(pend&&pend!==v)e.target.loadVideoById(pend);else if(v)e.target.playVideo()},onStateChange:est,onError:e=>{window.ytErr=e.data;const so=find(pend||curV);pend=null;render();
   $('tapa').style.display='flex';$('tapat').innerHTML='';const a=document.createElement('a');a.href='https://www.youtube.com/watch?v='+(so?so.v:'');a.target='_blank';a.rel='noopener';a.style.color='#ffd84d';
   a.textContent='Abrir en YouTube';$('tapat').append([101,150].includes(e.data)?'Este vídeo no se puede ver fuera de YouTube. ':'No se pudo cargar el vídeo. ',a);}}})}
{const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.appendChild(s)}
function play(v){
 pend=v;render();if(!ancho())lista(false);
 $('tapat').textContent='Cargando…';$('tapa').style.display='flex';
 if(!apiOk){want=v;return}
 pideLrc(find(v));if(find(v))prepara(v);
 if(player&&player.listo){player.loadVideoById(v)}else{if(player){try{player.destroy()}catch(e){}player=null;$('pw').querySelector('#player')||$('pw').insertAdjacentHTML('afterbegin','<div id="player"></div>')}crea(v)}
 clearTimeout(play.k);play.k=setTimeout(()=>{if(pend===v&&!(player&&player.getPlayerState&&player.getPlayerState()===1)){$('tapa').style.display='none';say('Si no arranca, toque el vídeo')}},1800)}
function est(e){
 const s=e.data;$('pp').firstChild.textContent=s===1?'⏸':'▶';
 if(s===1||s===3)$('tapa').style.display='none';
 if(s===1){keepAwake();const id=player.getVideoData().video_id;if(id!==curV){curV=id;pend=null;nueva(id)}}
 if(s===0){const L=vis();if(L.some(x=>x.v===curV))step(1)}}
// La letra se prepara en cuanto se elige la canción (se puede leer mientras sale el anuncio); se ilumina al empezar el vídeo.
let letraDe=null;
function prepara(id){letraDe=id;const so=find(id)||{},yt=()=>player&&player.getVideoData?clean(player.getVideoData().title):'';off=id in offs?offs[id]:(+so.offset||0);showOff();
 const q=qs[id]||so.q||yt();$('lq').value=q;
 const[ti,ar]=so.t?name(so):[yt(),''];$('nt').textContent=ti+(ar?' · '+ar:'');
 buscar(q,qs[id]?null:so.lrclib_id||so.lrc,so)}
function nueva(id){
 if(typeof loop!=='undefined'){loop=null;$('ploop').classList.remove('on');if(rate!==1)setTimeout(()=>setRate(rate),600)}
 if(letraDe!==id)prepara(id);render();pintaMal();{const L=vis(),i=L.findIndex(x=>x.v===id);if(i>=0&&L[i+1])setTimeout(()=>pideLrc(L[i+1]),4000)}
 const c=$('li').querySelector('.cur');c&&c.scrollIntoView({block:'nearest'})}
function step(d){const L=vis(),i=L.findIndex(x=>x.v===curV);if(i<0&&d<0)return;const so=L[i<0?0:i+d];if(so)play(so.v);else say(d>0?'Es la última de la lista':'Es la primera de la lista')}
async function keepAwake(){try{if('wakeLock' in navigator&&!wake){wake=await navigator.wakeLock.request('screen');wake.onrelease=()=>wake=null}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&player&&player.getPlayerState&&player.getPlayerState()===1)keepAwake()});

// ---------- letras (lrclib.net) ----------
const parse=x=>{const o=[];x.split('\n').forEach(r=>{const tx=r.replace(/\[[^\]]*\]/g,'').trim();[...r.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)].forEach(m=>o.push({t:+m[1]*60+ +m[2],text:tx||'♪'}))});return o.sort((a,b)=>a.t-b.t)};
// Letras ya vistas: se guardan en el móvil; la de la canción elegida se pide a la vez que el vídeo.
const lrcMem={};function lrcGet(id){if(!id)return Promise.resolve(null);if(lrcMem[id])return lrcMem[id];
 try{const c=localStorage['lrc:'+id];if(c)return lrcMem[id]=Promise.resolve(JSON.parse(c))}catch(e){}
 return lrcMem[id]=fetch('https://lrclib.net/api/get/'+id).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.syncedLyrics){try{localStorage['lrc:'+id]=JSON.stringify({id:j.id,trackName:j.trackName,artistName:j.artistName,duration:j.duration,syncedLyrics:j.syncedLyrics,plainLyrics:j.plainLyrics})}catch(e){}}else delete lrcMem[id];return j}).catch(()=>{delete lrcMem[id];return null})}
const pideLrc=so=>{if(so&&!qs[so.v])lrcGet(so.lrclib_id||so.lrc)};
const aviso=t=>{lines=[];cur=-1;$('lyr').className='';$('lyr').innerHTML='';const p=document.createElement('p');p.className='vacio';p.textContent=t;$('lyr').append(p);$('nota').style.display='none'};
async function buscar(q,lrc,so){if(!q&&!lrc)return;const yo=++pide;aviso('Buscando la letra…');try{
 let r=[];if(lrc){const g=await lrcGet(lrc);if(g)r=[g]}
 if(!r.length)r=await (await fetch('https://lrclib.net/api/search?q='+encodeURIComponent(q))).json();
 if(yo!==pide)return;
 const d=player&&player.getDuration?player.getDuration():0;
 const b=r.filter(x=>x.syncedLyrics||x.plainLyrics).sort((a,c)=>((a.syncedLyrics?0:1e3)+(d?Math.abs(a.duration-d):0))-((c.syncedLyrics?0:1e3)+(d?Math.abs(c.duration-d):0)))[0];
 if(!b)return aviso('No se encontró la letra de «'+q+'». En ⚙ Ajustes puede escribir artista y canción.');
 lrcId=b.id;
 if(!b.syncedLyrics){aviso('');$('lyr').className='plain';$('lyr').textContent='(Letra sin sincronizar)\n\n'+b.plainLyrics;return}
 lines=parse(b.syncedLyrics);cur=-1;$('lyr').className='';
 $('lyr').replaceChildren(...lines.map(l=>{const e=document.createElement('div'),sp=document.createElement('span');e.className='ln';sp.textContent=l.text;e.append(sp);
  l.sp=sp;l.es=document.createElement('small');l.es.className='es';e.append(l.es);e.onclick=()=>{if(!player)return;const i=lines.indexOf(l);if(loop)loop={a:Math.max(0,l.t-off-.3),b:(lines[i+1]?lines[i+1].t:l.t+5)-off-LEAD};player.seekTo(Math.max(0,l.t-off-(loop?.3:0)),true)};return e}));
 const[ti,ar]=so&&so.t?name(so):[b.trackName,b.artistName];
 ficha=await buscaFicha(ar||b.artistName,ti||b.trackName)||(ar?await buscaFicha(b.artistName,b.trackName):null);if(yo!==pide)return;
 marcar();aplicaHuecos();traducir()}catch(e){if(yo===pide)aviso('No se pudo consultar la base de letras (lrclib.net). Compruebe la conexión.')}}
// El reproductor de YouTube informa del tiempo a saltos (en el móvil, más); entre aviso y aviso se interpola con el reloj del navegador.
const clk={raw:-1,at:0};function ahora(){const r=player.getCurrentTime(),p=performance.now();if(r!==clk.raw){clk.raw=r;clk.at=p;return r}
 if(!player.getPlayerState||player.getPlayerState()!==1)return r;return r+Math.min(1.5,(p-clk.at)/1000*(player.getPlaybackRate?player.getPlaybackRate()||1:1))}
const LEAD=.2;(function tick(){requestAnimationFrame(tick);if(!player||!player.getCurrentTime)return;
 const ct=ahora(),du=player.getDuration?player.getDuration():0;
 if(Date.now()-startT>500){startT=Date.now();$('pi').style.width=(du?ct/du*100:0)+'%';
  if(curV)$('ns').textContent=mmss(ct)+' / '+mmss(du)+(off?' · letra '+(off>0?'+':'')+String(off).replace('.',',')+' s':'')}
 if(!lines.length||pend)return;const t=ct+off+LEAD;let i=-1;for(let k=0;k<lines.length;k++){if(lines[k].t<=t)i=k;else break}
 const k=$('lyr').children;
 if(i!==cur){[...k].forEach((e,j)=>{e.classList.toggle('past',j<i);e.classList.remove('on')});cur=i;nota(i);
  if(k[i]){k[i].classList.add('on');$('lyr').scrollTop=k[i].offsetTop-$('lyr').clientHeight/3}}
 if(k[i]){const a=lines[i].t,b=lines[i+1]?lines[i+1].t:a+4,p=Math.min(100,Math.max(0,(t-a)/Math.max(.5,Math.min(b-a,8))*100));k[i].style.setProperty('--p',p.toFixed(1)+'%')}})();

// ---------- desfase y tamaño ----------
const showOff=()=>{$('offv').textContent='('+(off>0?'+':'')+off.toFixed(1).replace('.',',')+' s)';cur=-1};
const setOff=v=>{off=Math.round(v*10)/10;const k=pend||curV;if(k){offs[k]=off;LS.set('off2',offs)}showOff()};
document.querySelectorAll('[data-off]').forEach(b=>b.onclick=()=>{hit(b);if(!curV)return say('Primero elija una canción');setOff(off+ +b.dataset.off);say(+b.dataset.off<0?'Letra retrasada':'Letra adelantada')});
$('mk2').onclick=e=>{hit(e.currentTarget);$('mk').click()};
$('mk').onclick=e=>{hit(e.currentTarget);const f=lines.find(l=>l.text!=='♪');if(!f||!player)return say('No hay letra sincronizada');setOff(f.t-ahora());say('Marcada: se guarda el ajuste para esta canción')};
const setFs=d=>{fs=Math.max(-3,Math.min(6,fs+d));$('lyr').style.setProperty('--fsk',1+fs*.15);LS.set('fs',fs)};setFs(0);
document.querySelectorAll('[data-fs]').forEach(b=>b.onclick=()=>{hit(b);setFs(+b.dataset.fs);say('Tamaño de letra cambiado')});
document.querySelectorAll('[data-seek]').forEach(b=>b.onclick=()=>{hit(b);if(!player||!player.getCurrentTime)return;player.seekTo(Math.max(0,player.getCurrentTime()+ +b.dataset.seek),true)});
$('prog').onclick=e=>{if(!player||!player.getDuration||!curV)return;const r=e.currentTarget.getBoundingClientRect(),d=player.getDuration();if(d)player.seekTo(Math.max(0,(e.clientX-r.left)/r.width*d),true)};
showOff();

// ---------- inglés: fichas y traducción ----------
const slug=(a,t)=>(a+' '+t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const sbase=t=>slug('',String(t).replace(/\s*[\(\[].*?[\)\]]/g,'').replace(/\s+(ft\.?|feat\.?|with)\s.*$/i,''));
async function buscaFicha(a,t){if(!a||!t)return null;
 const get=async f=>{try{const r=await fetch('ingles/'+f);return r.ok?await r.json():null}catch(e){return null}};
 let f=await get(slug(a,t)+'.json');if(f)return f;
 const idx=await (buscaFicha.idx||(buscaFicha.idx=get('indice.json')));if(!idx)return null;
 const bt=sbase(t),ba=slug(a,''),c=idx.filter(x=>sbase(x.cancion)===bt);
 const m=c.find(x=>{const xa=slug(x.artista,'');return xa.includes(ba)||ba.includes(xa)||xa.split('-')[0]===ba.split('-')[0]})||(c.length===1?c[0]:null);
 return m?await get(m.archivo):null}
function marcar(){if(!ficha)return;const ex=ficha.expresiones||[];
 lines.forEach(l=>{l.exp=ex.filter(x=>l.text.toLowerCase().includes(x.frase.toLowerCase()));if(!l.exp.length)return;
  const h=l.sp.textContent,x=l.exp[0],i=h.toLowerCase().indexOf(x.frase.toLowerCase());const m=document.createElement('mark');m.textContent=h.slice(i,i+x.frase.length);
  l.sp.replaceChildren(h.slice(0,i),m,h.slice(i+x.frase.length))})}
function nota(i){const l=lines[i],bx=$('nota');if(l&&l.exp&&l.exp.length){bx.replaceChildren(...l.exp.map(x=>{const p=document.createElement('div'),b=document.createElement('b');b.textContent=x.frase;p.append('💡 ',b,' — '+x.significado);return p}));bx.style.display='block'}
 else if(l&&l.text!=='♪')bx.style.display='none'}
const trc=t=>{try{return localStorage['tr:'+t]}catch(e){}};
// Traducción: Google en lote (una petición por canción, sin clave); si falla, MyMemory línea a línea. Todo se guarda en el móvil.
let mmOff=false;
const ent=s=>s.replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,'&');
async function trLote(ts){const r=await fetch('https://translate.googleapis.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=es',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:ts.map(t=>'q='+encodeURIComponent(t)).join('&')});
 if(!r.ok)throw 0;let j=await r.json();if(!Array.isArray(j))j=[j];if(j.length!==ts.length)throw 0;return j.map(x=>ent(String(Array.isArray(x)?x[0]:x)))}
async function trMM(t){if(mmOff)throw 0;const r=await (await fetch('https://api.mymemory.translated.net/get?langpair=en|es&q='+encodeURIComponent(t))).json();const s=r&&r.responseData&&r.responseData.translatedText;
 if(!s||r.responseStatus!=200||/MYMEMORY WARNING/i.test(s)){mmOff=true;throw 0}return s}
const guarda=(t,s)=>{try{localStorage['tr:'+t]=s}catch(e){}};
async function traducir(){if(!document.body.classList.contains('es')||!lines.length)return;const yo=pide;
 const pinta=(t,s)=>lines.forEach(l=>{if(l.text===t&&l.es)l.es.textContent=s});
 const falta=[];[...new Set(lines.map(l=>l.text).filter(t=>t!=='♪'))].forEach(t=>{const man=ficha&&ficha.traducciones&&ficha.traducciones[t],c=trc(t);if(man||c)pinta(t,man||c);else falta.push(t)});
 for(let i=0;i<falta.length&&yo===pide;i+=40){const g=falta.slice(i,i+40);
  try{const s=await trLote(g);if(yo!==pide)return;g.forEach((t,k)=>{pinta(t,s[k]);guarda(t,s[k])})}
  catch(e){for(const t of g){if(yo!==pide)return;try{const s=await trMM(t);pinta(t,s);guarda(t,s)}catch(e2){pinta(t,'(traducción no disponible ahora)')}}}}}const setEs=on=>{document.body.classList.toggle('es',on);$('bes').classList.toggle('on',on);LS.set('es',on);if(on)traducir()};setEs(LS.get('es',false));
$('bes').onclick=e=>{hit(e.currentTarget);const on=!document.body.classList.contains('es');setEs(on);say(on?'Traducción activada':'Traducción quitada')};
$('bvoc').onclick=e=>{hit(e.currentTarget);const v=$('voc'),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 if(!ficha){$('vt').textContent='Vocabulario';v.innerHTML='<p class="help">Esta canción aún no tiene expresiones ni vocabulario preparados.</p>'}
 else{$('vt').textContent=ficha.artista+' — '+ficha.cancion;v.innerHTML=(ficha.nivel?'<p class="help">Nivel '+esc(ficha.nivel)+'</p>':'')+(ficha.verificado===false?'<p class="help">🔍 Ficha orientativa: frases sin cotejar con la letra.</p>':'')+
  '<h4>Expresiones</h4><dl>'+(ficha.expresiones||[]).map(x=>'<dt>'+esc(x.frase)+'</dt><dd>'+esc(x.significado)+(x.nota?'<br><i>'+esc(x.nota)+'</i>':'')+'</dd>').join('')+'</dl>'+
  '<h4>Vocabulario</h4><dl>'+(ficha.vocabulario||[]).map(x=>'<dt>'+esc(x.palabra)+' <small>('+esc(x.tipo)+')</small></dt><dd>'+esc(x.es)+(x.ejemplo?'<br><i>'+esc(x.ejemplo)+'</i>':'')+'</dd>').join('')+'</dl>'}
 $('ajustes').classList.remove('on');$('vocab').classList.add('on')};

// ---------- buscar letra a mano, mi lista ----------
$('lb').onclick=e=>{hit(e.currentTarget);const q=$('lq').value.trim();if(!q||!curV)return say('Primero elija una canción');qs[curV]=q;LS.set('q',qs);buscar(q,null,find(curV));$('ajustes').classList.remove('on')};
$('lq').onkeydown=e=>{if(e.key==='Enter')$('lb').click()};
$('sv').onclick=e=>{hit(e.currentTarget);if(!curV)return say('No suena nada');const hid=LS.get('hid',[]).filter(x=>x!==curV);LS.set('hid',hid);
 if(!base.some(b=>b.v===curV)){const ex=LS.get('extra',[]).filter(x=>x.v!==curV);ex.push({v:curV,t:clean(player.getVideoData().title)||curV,q:qs[curV]||$('lq').value,ocasion:['Añadidas']});LS.set('extra',ex)}
 merge();say('Guardada en su lista')};
$('rm').onclick=e=>{hit(e.currentTarget);if(!curV)return say('No suena nada');const so=find(curV);if(!so||!songs.some(x=>x.v===curV))return say('Esta canción no está en su lista');
 if(!confirm('¿Quitar «'+name(so)[0]+'» de la lista de este móvil?'))return;LS.set('hid',[...LS.get('hid',[]),curV]);LS.set('extra',LS.get('extra',[]).filter(x=>x.v!==curV));merge();say('Quitada')};
$('rest').onclick=e=>{hit(e.currentTarget);const n=LS.get('hid',[]).length;LS.set('hid',[]);merge();say(n?'Recuperadas '+n+' canciones':'No había canciones quitadas')};
// ---------- letras desfasadas: marcas y envío de la lista ----------
const mal=LS.get('mal',{});
const pintaMal=()=>{$('mal').classList.toggle('on',!!(curV&&mal[curV]));const n=Object.keys(mal).length;$('nmal').textContent=n?'('+n+' marcadas)':''};
$('mal').onclick=e=>{hit(e.currentTarget);if(!curV)return say('Primero elija una canción');
 if(mal[curV]){delete mal[curV];say('Marca quitada')}else{const so=find(curV)||{};mal[curV]={t:so.t||$('nt').textContent,s:Math.round(player&&player.getCurrentTime?player.getCurrentTime():0)};say('Marcada. Envíe la lista desde ⚙ Ajustes')}
 LS.set('mal',mal);pintaMal()};
function listaMal(){const L=[];new Set([...Object.keys(mal),...Object.keys(offs)]).forEach(v=>{const so=find(v)||{},m=mal[v],base=+so.offset||0,o=v in offs?offs[v]:null,aj=o!==null&&Math.abs(o-base)>=0.05;
  if(!m&&!aj)return;L.push('• '+(so.t||(m&&m.t)||v)+' [v='+v+']'+(m?' VA MAL (min '+mmss(m.s)+')':'')+(aj?' · ajuste en el móvil '+(o>0?'+':'')+o.toFixed(1).replace('.',',')+' s (lista '+base.toFixed(1).replace('.',',')+')':''))});return L}
$('envmal').onclick=async e=>{hit(e.currentTarget);const L=listaMal();if(!L.length)return say('No hay canciones marcadas ni ajustadas');
 const txt='Karaoke · letras desfasadas ('+L.length+')\n'+L.join('\n');
 try{if(navigator.share){await navigator.share({title:'Letras desfasadas',text:txt});return}}catch(err){if(err&&err.name==='AbortError')return}
 try{await navigator.clipboard.writeText(txt);say('Lista copiada: péguela en el chat')}catch(err){prompt('Copie esta lista:',txt)}};
$('borrmal').onclick=e=>{hit(e.currentTarget);const n=Object.keys(mal).length;if(!n)return say('No hay marcas');if(!confirm('¿Borrar las '+n+' marcas?'))return;Object.keys(mal).forEach(k=>delete mal[k]);LS.set('mal',mal);pintaMal();say('Marcas borradas')};
pintaMal();

// ---------- botones ----------
$('pp').onclick=e=>{hit(e.currentTarget);if(!player||!player.getPlayerState)return say('Primero elija una canción');player.getPlayerState()===1?player.pauseVideo():player.playVideo()};
$('next').onclick=e=>{hit(e.currentTarget);step(1)};$('prev').onclick=e=>{hit(e.currentTarget);step(-1)};
function lista(on){document.body.classList.toggle('verlista',on);$('bl').classList.toggle('on',on);if(on){const c=$('li').querySelector('.cur');c&&c.scrollIntoView({block:'center'})}}lista(!ancho());
$('bl').onclick=()=>lista(!document.body.classList.contains('verlista'));$('cerrar').onclick=()=>lista(false);
$('ba').onclick=()=>$('ajustes').classList.add('on');
document.querySelectorAll('.sheet').forEach(s=>s.onclick=e=>{if(e.target===s||e.target.hasAttribute('data-cierra'))s.classList.remove('on')});
$('q').oninput=()=>{const v=vid($('q').value.trim());$('yt').style.display=v?'block':'none';txt=v?'':$('q').value.trim();render()};
$('yt').onclick=()=>{const v=vid($('q').value.trim());if(!v)return;$('q').value='';$('yt').style.display='none';txt='';play(v);say('Poniendo el vídeo. Si le gusta, en ⚙ pulse «Guardar lo que suena».')};
document.addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(e.key===' '){e.preventDefault();$('pp').click()}else if(e.key==='ArrowDown'||e.key==='ArrowRight')step(1);else if(e.key==='ArrowUp'||e.key==='ArrowLeft')step(-1)});

// ---------- instalar como app ----------
let ip=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ip=e;$('inst').style.display='block'});
$('inst').style.display='none';$('inst').onclick=async()=>{if(!ip)return;ip.prompt();await ip.userChoice;ip=null;$('inst').style.display='none'};
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)$('ginst').style.display='none';
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
// ---------- práctica de inglés: repetir línea, velocidad y huecos ----------
let loop=null,hue=LS.get('hue',false);const RATES=[1,.75,.5];let rate=1;
const setPrac=on=>{document.body.classList.toggle('prac',on);$('bprac').classList.toggle('on',on);LS.set('prac',on);
 if(!on){loop=null;$('ploop').classList.remove('on');setRate(1);if(hue){hue=false;LS.set('hue',false);aplicaHuecos()}$('phue').classList.remove('on')}};
$('bprac').onclick=e=>{hit(e.currentTarget);const on=!document.body.classList.contains('prac');setPrac(on);$('ajustes').classList.remove('on');say(on?'Modo práctica: botones bajo la canción':'Modo práctica quitado')};
$('ploop').onclick=e=>{hit(e.currentTarget);if(loop){loop=null;e.currentTarget.classList.remove('on');return say('Repetición quitada')}
 if(!player||!lines.length||cur<0)return say('Espere a que empiece a cantar');let i=cur;while(i>0&&lines[i].text==='♪')i--;
 const a=lines[i].t-off-.3,b=(lines[i+1]?lines[i+1].t:lines[i].t+5)-off-LEAD;loop={a:Math.max(0,a),b};e.currentTarget.classList.add('on');say('Repitiendo esta línea')};
function setRate(r){if(r!==1&&player&&player.getAvailablePlaybackRates){const av=player.getAvailablePlaybackRates()||[];if(av.length&&!av.includes(r)){r=1;setRate.no=1}}rate=r;if(player&&player.setPlaybackRate)player.setPlaybackRate(r);$('prate').textContent=(r<1?'🐢':'🐢')+' Velocidad '+String(r).replace('.',',')+'×';$('prate').classList.toggle('on',r<1)}
$('prate').onclick=e=>{hit(e.currentTarget);if(!player)return say('Primero elija una canción');setRate.no=0;setRate(RATES[(RATES.indexOf(rate)+1)%RATES.length]);say(setRate.no?'Este vídeo no permite bajar la velocidad':rate<1?'Más despacio: '+String(rate).replace('.',',')+'×':'Velocidad normal')};
(function vigila(){requestAnimationFrame(vigila);if(loop&&player&&player.getCurrentTime){const t=player.getCurrentTime();if(t>=loop.b||t<loop.a-2)player.seekTo(loop.a,true)}})();
// Huecos: oculta 1 de cada 4 palabras (antes las del vocabulario y las expresiones de la ficha); al tocar el hueco se ve la palabra.
function aplicaHuecos(){const clave=new Set();if(ficha){(ficha.vocabulario||[]).forEach(x=>clave.add(norm(x.palabra)));(ficha.expresiones||[]).forEach(x=>x.frase.split(/\s+/).forEach(w=>w.length>3&&clave.add(norm(w))))}
 lines.forEach((l,i)=>{if(!l.sp)return;if(!hue||l.text==='♪'){l.sp.textContent=l.text;return}
  const ws=l.text.split(/(\s+)/);let k=0;const fr=document.createDocumentFragment();
  ws.forEach((w,j)=>{const n=norm(w).replace(/[^a-z']/g,'');const ocult=/\S/.test(w)&&n.length>2&&(clave.has(n)||(++k+i)%4===0);
   if(!ocult){fr.append(w);return}const s=document.createElement('span');s.className='h';s.textContent='\u2002'.repeat(Math.max(2,Math.ceil(w.length*.8)));s.onclick=ev=>{ev.stopPropagation();s.classList.add('v');s.textContent=w};fr.append(s)});
  l.sp.replaceChildren(fr)});if(!hue)marcar()}
$('phue').onclick=e=>{hit(e.currentTarget);hue=!hue;LS.set('hue',hue);e.currentTarget.classList.toggle('on',hue);aplicaHuecos();say(hue?'Huecos: toque la raya para ver la palabra':'Letra completa')};
$('phue').classList.toggle('on',hue);if(LS.get('prac',false))setPrac(true);
})();
