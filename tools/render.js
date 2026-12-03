/* render.js — Render quadro a quadro + áudio (Plantão da Madrugada)
 * Contém as 2 partes de código novo. ATENÇÃO: sozinho não funciona; o motor também precisa de
 * pequenas mudanças (loop -> frame(), áudio com aT()/later(), RS.gain agendado, etc.).
 * Quem aplica tudo automaticamente é o instalar_render.py:
 *     python3 instalar_render.py episodio.html episodio_render.html
 * PARTE 1 substitui a criação do AudioContext (no lugar do 'const AC=...'); PARTE 2 vai antes de 'const fmt='.
 * Em XR.NAME / XR.TITLE ajuste o nome do arquivo e o título do episódio. */

/* ===== PARTE 1: áudio reconstruível offline ===== */
let AC,MS,CP,AD,NB,IR,RV,RVG,RS,RG=null,DR=null,RND=false,TXE=0,NC=false,OFF=false,TO=0;const BUF={};
// aT(): tempo de agendamento do áudio. Ao vivo = relógio do AudioContext; no render offline = tempo do vídeo (+TO p/ sons atrasados)
const aT=()=>OFF?now+TO:AC.currentTime,later=(f,ms)=>{if(OFF){TO+=ms/1000;f();TO-=ms/1000}else setTimeout(f,ms)};
function setupAudio(ctx,off){AC=ctx;OFF=off;TO=0;RG=null;DR=null;MS=AC.createGain();MS.gain.value=.4;CP=AC.createDynamicsCompressor();CP.threshold.value=-14;CP.ratio.value=4;MS.connect(CP);CP.connect(AC.destination);if(!off){AD=AC.createMediaStreamDestination();CP.connect(AD)}
  NB=(()=>{const b=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b})();
  IR=(()=>{const n=AC.sampleRate*2.2|0,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.5);return b})();
  RV=AC.createConvolver();RV.buffer=IR;RVG=AC.createGain();RVG.gain.value=.5;RV.connect(RVG);RVG.connect(MS);RS=AC.createGain();RS.gain.value=.15;RS.connect(RV)}
setupAudio(new (window.AudioContext||window.webkitAudioContext)(),false);

/* ===== PARTE 2: render quadro a quadro ===== */
// ---- RENDER QUADRO A QUADRO + ÁUDIO (determinístico: não depende do relógio nem da velocidade do aparelho) ----
// simula a 60 Hz (como na tela), grava 30 fps; áudio montado offline no mesmo tempo do vídeo; MP4 via WebCodecs
const XR={FPS:30,SUB:2,SR:48000,wav:null,NAME:'plantao-da-madrugada-ep1',TITLE:'O Plantão da Madrugada – Ep. 1'};
const yieldNow=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0)});
function loadMuxer(){if(window.Mp4Muxer)return Promise.resolve();
  const U=['https://cdn.jsdelivr.net/npm/mp4-muxer@5.2.2/build/mp4-muxer.js','https://unpkg.com/mp4-muxer@5.2.2/build/mp4-muxer.js'];
  return U.reduce((p,u)=>p.catch(()=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=()=>window.Mp4Muxer?ok():no();s.onerror=no;document.head.appendChild(s)})),Promise.reject())}
async function pickCodecs(W,H,FPS,SR){let v=null,a=null;
  for(const [c,m] of [['avc1.640028','avc'],['avc1.4d0028','avc'],['avc1.42e028','avc'],['vp09.00.40.08','vp9']]){try{const r=await VideoEncoder.isConfigSupported({codec:c,width:W,height:H,bitrate:8e6,framerate:FPS});if(r.supported){v={codec:c,mux:m};break}}catch(e){}}
  if(window.AudioEncoder)for(const [c,m] of [['mp4a.40.2','aac'],['opus','opus']]){try{const r=await AudioEncoder.isConfigSupported({codec:c,sampleRate:SR,numberOfChannels:2,bitrate:192000});if(r.supported){a={codec:c,mux:m};break}}catch(e){}}
  return {v,a}}
function wavBlob(ab){const n=ab.length,sr=ab.sampleRate,o=new DataView(new ArrayBuffer(44+n*4)),w=(p,s)=>{for(let i=0;i<s.length;i++)o.setUint8(p+i,s.charCodeAt(i))};
  w(0,'RIFF');o.setUint32(4,36+n*4,true);w(8,'WAVE');w(12,'fmt ');o.setUint32(16,16,true);o.setUint16(20,1,true);o.setUint16(22,2,true);o.setUint32(24,sr,true);o.setUint32(28,sr*4,true);o.setUint16(32,4,true);o.setUint16(34,16,true);w(36,'data');o.setUint32(40,n*4,true);
  const c0=ab.getChannelData(0),c1=ab.getChannelData(1);let p=44;for(let i=0;i<n;i++){for(const c of [c0,c1]){const s=Math.max(-1,Math.min(1,c[i]));o.setInt16(p,s<0?s*32768:s*32767,true);p+=2}}
  return new Blob([o.buffer],{type:'audio/wav'})}
async function dl(b,fn){try{const d=window.claude&&claude.use?await claude.use('downloads'):null;if(!d){const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=fn;document.body.appendChild(a);a.click();a.remove();return}await d.save({filename:fn,data:b})}catch(e){}}
async function saveBlob(b,fn){const st=$('xs'),er=[];
  if(!b||!b.size){st.textContent='Arquivo vazio — renderize de novo.';return}
  try{const d=window.claude&&claude.use?await claude.use('downloads'):null;if(d){await d.save({filename:fn,data:b});st.textContent='Salvo ✔ '+fn;return}}catch(e){if(e&&e.code==='declined'){st.textContent='Cancelado';return}er.push('downloads: '+((e&&(e.code||e.message))||e))}
  try{const f=new File([b],fn,{type:b.type});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:XR.TITLE});st.textContent='Compartilhado ✔';return}}catch(e){if(e&&e.name==='AbortError'){st.textContent='Cancelado';return}er.push('share: '+((e&&(e.name||e.message))||e))}
  try{const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=fn;document.body.appendChild(a);a.click();a.remove();st.textContent='Download iniciado. Se nada baixou, segure o dedo no vídeo abaixo e escolha salvar. '+(er.length?'('+er.join('; ')+')':'');return}catch(e){er.push('link: '+e)}
  st.textContent='Não consegui salvar ('+er.join('; ')+'). Segure o dedo no vídeo abaixo.'}
$('sv').onclick=()=>saveBlob(xblob,XR.NAME+'.'+xext);
function xdone(note){$('sv').style.display='';if(XR.wav){$('xw').style.display='';$('xw').onclick=()=>saveBlob(XR.wav,XR.NAME+'.wav')}
  $('xs').textContent='Pronto: '+(xblob.size/1e6).toFixed(1)+' MB ('+xext+'). '+(note||'')+'Se o botão não baixar, segure o dedo no vídeo abaixo.';
  const pv=$('pv');pv.src=URL.createObjectURL(xblob);pv.style.display='';const fl=new File([xblob],XR.NAME+'.'+xext,{type:xblob.type});
  if(navigator.canShare&&navigator.canShare({files:[fl]})){$('sh').style.display='';$('sh').onclick=()=>navigator.share({files:[fl],title:XR.TITLE}).catch(()=>{})}}
async function xrender(){
  const st=$('xs'),FPS=XR.FPS,SUB=XR.SUB,W=1080,H=1920,SR=XR.SR,N=Math.round(TOT*FPS);
  if(!window.VideoEncoder||!window.VideoFrame){st.textContent='Este navegador não tem WebCodecs. Use "Exportar (tempo real)".';return}
  st.textContent='Preparando…';
  try{await loadMuxer()}catch(e){st.textContent='Não consegui carregar o muxer MP4 (precisa de internet). Use "Exportar (tempo real)".';return}
  const {v,a}=await pickCodecs(W,H,FPS,SR);
  if(!v){st.textContent='Este navegador não codifica vídeo 1080×1920 (H.264/VP9). Use "Exportar (tempo real)".';return}
  const live={AC,MS,CP,AD,NB,IR,RV,RVG,RS,RG,DR};let wl=null,ok=false,note='';
  try{wl=await navigator.wakeLock.request('screen')}catch(e){}
  RND=true;run=false;PZ=false;XR.wav=null;
  $('go').style.display='none';$('pl').style.display='none';$('rc').style.display='block';$('sv').style.display='none';$('xw').style.display='none';$('sh').style.display='none';$('pv').style.display='none';
  if(VS){try{VS.stop()}catch(e){}VS=null}
  try{
    const oac=new OfflineAudioContext(2,Math.ceil(TOT*SR),SR);setupAudio(oac,true);
    build();SP.intensity=3;$('blk').style.opacity=0;$('sub').innerHTML='';$('txt').textContent='';
    now=0;pn0=0;ph=0;stp=false;PUN=0;CAP=null;TXE=0;ei=0;TW=[];lp.set(1e3,0,0);tr0=-9;
    const mux=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:v.mux,width:W,height:H,frameRate:FPS},audio:a?{codec:a.mux,numberOfChannels:2,sampleRate:SR}:undefined,fastStart:'in-memory',firstTimestampBehavior:'offset'});
    let err=null;const CH_=[];const ve=new VideoEncoder({output:(c,m)=>CH_.push({v:1,t:c.timestamp,c,m}),error:e=>{err=e}});
    ve.configure({codec:v.codec,width:W,height:H,bitrate:8e6,framerate:FPS,latencyMode:'quality'});
    const T=Math.round(1e6/FPS);
    for(let i=0;i<N;i++){
      for(let s=0;s<SUB;s++){now=i/FPS+s/(FPS*SUB);NC=s===0;frame()}
      NC=false;if(err)throw err;
      const fr=new VideoFrame(XC,{timestamp:i*T,duration:T});ve.encode(fr,{keyFrame:i%(FPS*2)===0});fr.close();
      $('rc').textContent='● Renderizando quadro '+(i+1)+' / '+N+' ('+Math.round((i+1)/N*100)+'%) — não saia desta aba';
      while(ve.encodeQueueSize>8)await new Promise(r=>setTimeout(r,4));
      if(i%3===0)await yieldNow();
    }
    await ve.flush();ve.close();if(err)throw err;
    $('rc').textContent='● Renderizando áudio…';await yieldNow();
    const ab=await oac.startRendering();XR.wav=wavBlob(ab);
    if(a){
      const ae=new AudioEncoder({output:(c,m)=>CH_.push({v:0,t:c.timestamp,c,m}),error:e=>{err=e}});
      ae.configure({codec:a.codec,sampleRate:SR,numberOfChannels:2,bitrate:192000});
      const L=ab.getChannelData(0),R2=ab.getChannelData(1),CH=4096;
      for(let o=0,k=0;o<ab.length;o+=CH,k++){const n=Math.min(CH,ab.length-o),d=new Float32Array(n*2);d.set(L.subarray(o,o+n),0);d.set(R2.subarray(o,o+n),n);
        const ad=new AudioData({format:'f32-planar',sampleRate:SR,numberOfFrames:n,numberOfChannels:2,timestamp:Math.round(o/SR*1e6),data:d});ae.encode(ad);ad.close();
        if(k%32===0){while(ae.encodeQueueSize>64)await new Promise(r=>setTimeout(r,4));await yieldNow()}}
      await ae.flush();ae.close();if(err)throw err;
    }else note='Este navegador não codifica áudio: baixe o WAV e junte no editor. ';
    CH_.sort((p,q)=>p.t-q.t);for(const x of CH_)x.v?mux.addVideoChunk(x.c,x.m):mux.addAudioChunk(x.c,x.m);  // intercalado por tempo
    mux.finalize();xblob=new Blob([mux.target.buffer],{type:'video/mp4'});xext='mp4';ok=true;
  }catch(e){st.textContent='Erro no render: '+((e&&e.message)||e)}
  finally{
    ({AC,MS,CP,AD,NB,IR,RV,RVG,RS,RG,DR}=live);OFF=false;TO=0;RND=false;NC=false;TXE=0;CAP=null;
    $('sub').innerHTML='';$('txt').textContent='';$('rc').style.display='none';$('blk').style.opacity=1;$('go').style.display='flex';$('pl').style.display='';$('gb').textContent='↻ Repetir';$('pp').textContent='▶';
    if(wl)try{wl.release()}catch(e){}
  }
  if(ok)xdone(note);else if(XR.wav){$('xw').style.display='';$('xw').onclick=()=>saveBlob(XR.wav,XR.NAME+'.wav')}
}
