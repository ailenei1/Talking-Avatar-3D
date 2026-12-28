import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
const state = { history: [], busy: false, speaking: false, currentViseme: 'rest', targetViseme: 'rest', weights: {rest:1,open:0,wide:0,round:0,closed:0}, lastFrame: performance.now(), frames:0, fpsTime:performance.now() };
let scene, camera, renderer, avatar, mouth, jaw, mouthMaterial, morphNames = ['open','wide','round','closed'];
let voices = [];
let visemeTimers = [];
let speechGeneration = 0;

function initAvatar() {
  const host = $('avatar-canvas');
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(32, host.clientWidth / host.clientHeight, 0.1, 100);
  camera.position.set(0, 0.15, 5.7);
  renderer = new THREE.WebGLRenderer({ antialias:true, alpha:true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(host.clientWidth, host.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xc9e5ff, 0x392b4a, 2.0));
  const key = new THREE.DirectionalLight(0xffdfc5, 2.8); key.position.set(-3,4,5); scene.add(key);
  const rim = new THREE.PointLight(0x7d8cff, 18, 8); rim.position.set(2,1,-2); scene.add(rim);

  avatar = new THREE.Group(); scene.add(avatar);
  const skin = new THREE.MeshStandardMaterial({color:0xc98e72,roughness:.72});
  const skinLight = new THREE.MeshStandardMaterial({color:0xe0aa8c,roughness:.7});
  const dark = new THREE.MeshStandardMaterial({color:0x202235,roughness:.4});
  const white = new THREE.MeshStandardMaterial({color:0xf4eee8,roughness:.3});
  const iris = new THREE.MeshStandardMaterial({color:0x426b83,roughness:.3});
  const sphere = (sx,sy,sz,mat,x,y,z,parent=avatar) => {const m=new THREE.Mesh(new THREE.SphereGeometry(1,40,32),mat);m.scale.set(sx,sy,sz);m.position.set(x,y,z);parent.add(m);return m;};

  // Neck and shoulders
  sphere(.28,.55,.25,skin,0,-1.03,-.05);
  sphere(1.05,.42,.42,new THREE.MeshStandardMaterial({color:0x263957,roughness:.8}),0,-1.48,-.08);
  // Head, ears and hair
  sphere(.79,1.04,.66,skin,0,.05,0);
  sphere(.15,.24,.14,skinLight,-.78,.05,0); sphere(.15,.24,.14,skinLight,.78,.05,0);
  sphere(.82,.43,.68,dark,0,.68,-.02);
  sphere(.78,.28,.62,dark,0,.91,-.02);
  // Hair fringe
  for(let i=0;i<5;i++) sphere(.19,.28,.19,dark,-.55+i*.27,.65+Math.sin(i*.8)*.07,.42);
  // Brows and eyes
  for(const x of [-.31,.31]){
    const brow=sphere(.22,.055,.07,dark,x,.28,.565); brow.rotation.z=x<0?-.12:.12;
    sphere(.205,.125,.075,white,x,.12,.575);
    sphere(.078,.085,.045,iris,x,.12,.64);
    sphere(.033,.043,.025,dark,x,.12,.68);
    sphere(.025,.025,.018,white,x-.02,.16,.70);
  }
  // Nose
  sphere(.105,.22,.14,skinLight,0,-.02,.61);
  sphere(.14,.08,.11,skin,0,-.13,.64);
  // Mouth base: a custom plane-like mesh with morph targets.
  const positions = new Float32Array([-0.27,-.055,0, .27,-.055,0, .27,.055,0, -.27,.055,0]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  geometry.setIndex([0,1,2,0,2,3]);
  const target = (coords) => new THREE.Float32BufferAttribute(coords,3);
  geometry.morphAttributes.position = [
    target([-.27,-.12,0,.27,-.12,0,.27,.12,0,-.27,.12,0]), // open
    target([-.32,-.035,0,.32,-.035,0,.32,.035,0,-.32,.035,0]), // wide
    target([-.13,-.09,0,.13,-.09,0,.13,.09,0,-.13,.09,0]), // round
    target([-.25,-.012,0,.25,-.012,0,.25,.012,0,-.25,.012,0]) // closed
  ];
  mouthMaterial = new THREE.MeshBasicMaterial({color:0x391b25,side:THREE.DoubleSide});
  mouth = new THREE.Mesh(geometry,mouthMaterial); mouth.position.set(0,-.39,.637); mouth.morphTargetInfluences=[0,0,0,0]; avatar.add(mouth);
  jaw = sphere(.39,.17,.16,skin,0,-.49,.48);
  // Upper lip line
  const lip = new THREE.Mesh(new THREE.TorusGeometry(.24,.018,8,40,Math.PI),new THREE.MeshStandardMaterial({color:0x9c5b55}));
  lip.position.set(0,-.36,.65); lip.rotation.z=Math.PI; avatar.add(lip);
  // Soft studio background particles
  const particleGeo = new THREE.BufferGeometry(), pts=[];
  for(let i=0;i<90;i++) pts.push((Math.random()-.5)*5,(Math.random()-.5)*4,(Math.random()-.5)*1-1);
  particleGeo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  scene.add(new THREE.Points(particleGeo,new THREE.PointsMaterial({color:0x8e9bff,size:.012,transparent:true,opacity:.45})));
  $('canvas-loading').style.display='none';
  window.addEventListener('resize',resizeAvatar);
  animate();
}
function resizeAvatar(){if(!renderer)return;const h=$('avatar-canvas');camera.aspect=h.clientWidth/h.clientHeight;camera.updateProjectionMatrix();renderer.setSize(h.clientWidth,h.clientHeight);}
function setViseme(name){state.targetViseme=name;}
function animate(now=performance.now()){
  requestAnimationFrame(animate);
  const dt=Math.min((now-state.lastFrame)/1000,.05);state.lastFrame=now;
  const target={rest:0,open:0,wide:0,round:0,closed:0};target[state.targetViseme]=1;
  for(const k of Object.keys(state.weights)) state.weights[k]+=(target[k]-state.weights[k])*(1-Math.exp(-18*dt));
  if(mouth && $('animation-enabled').checked){
    mouth.morphTargetInfluences[0]=state.weights.open;
    mouth.morphTargetInfluences[1]=state.weights.wide;
    mouth.morphTargetInfluences[2]=state.weights.round;
    mouth.morphTargetInfluences[3]=state.weights.closed;
    jaw.position.y=-.49-.07*state.weights.open;
  }
  if(avatar){avatar.rotation.y=Math.sin(now*.00045)*.045;avatar.position.y=Math.sin(now*.0011)*.025;}
  renderer.render(scene,camera);
  state.frames++;
  if(now-state.fpsTime>1000){$('fps').textContent=Math.round(state.frames*1000/(now-state.fpsTime))+' FPS';state.frames=0;state.fpsTime=now;}
}
function clearVisemeTimers(){
  visemeTimers.forEach(id=>clearTimeout(id));
  visemeTimers=[];
}
function visemeForChar(char){
  const c=(char||'').toLocaleLowerCase('ro-RO');
  if(/[bmp]/.test(c))return 'closed';
  if(/[fv]/.test(c))return 'wide';
  if(/[ou]/.test(c))return 'round';
  if(/[aăâe]/.test(c))return 'open';
  if(/[iîșşțţj]/.test(c))return 'wide';
  return 'rest';
}
function estimateSyllables(word){
  const matches=(word.toLocaleLowerCase('ro-RO').match(/[aeiouăâî]/g)||[]);
  return Math.max(1,matches.length);
}
function animateWordVisemes(word, generation){
  clearVisemeTimers();
  const chars=Array.from(word||'');
  if(!chars.length){setViseme('rest');return;}
  // SpeechSynthesis boundary events are usually word-level. Approximate
  // intra-word timing so the mouth does not hold one shape for the whole word.
  const syllables=estimateSyllables(word);
  const totalMs=Math.max(150,Math.min(650,syllables*125));
  const step=Math.max(45,Math.min(105,totalMs/Math.max(chars.length,1)));
  chars.forEach((char,index)=>{
    const id=setTimeout(()=>{
      if(generation!==speechGeneration)return;
      setViseme(visemeForChar(char));
    },index*step);
    visemeTimers.push(id);
  });
  const reset=setTimeout(()=>{
    if(generation===speechGeneration)setViseme('rest');
  },chars.length*step+35);
  visemeTimers.push(reset);
}
function speakText(text){
  if(!$('speech-enabled').checked || !('speechSynthesis' in window)){setViseme('rest');return;}
  speechSynthesis.cancel();
  clearVisemeTimers();
  const generation=++speechGeneration;
  const utterance=new SpeechSynthesisUtterance(text);
  const lang=$('language').value;
  utterance.lang=lang==='ro'?'ro-RO':'en-US';
  const selected=voices.find(v=>v.name===$('voice-select').value);
  if(selected)utterance.voice=selected;
  utterance.rate=0.92;
  utterance.pitch=1;
  utterance.onstart=()=>{state.speaking=true;$('avatar-state').textContent='Vorbește';};
  utterance.onboundary=(event)=>{
    const start=event.charIndex||0;
    const tail=text.slice(start);
    const word=(tail.match(/^[\p{L}\p{N}]+/u)||[])[0]||tail.slice(0,3);
    animateWordVisemes(word,generation);
  };
  utterance.onend=()=>{clearVisemeTimers();state.speaking=false;setViseme('rest');$('avatar-state').textContent='În așteptare';};
  utterance.onerror=()=>{clearVisemeTimers();state.speaking=false;setViseme('rest');$('avatar-state').textContent='Voce indisponibilă';};
  speechSynthesis.speak(utterance);
}
function loadVoices(){
  if(!('speechSynthesis' in window))return;
  voices=speechSynthesis.getVoices();
  const select=$('voice-select'), old=select.value;
  select.innerHTML='<option value="">Voce implicită</option>';
  voices.forEach(v=>{const o=document.createElement('option');o.value=v.name;o.textContent=`${v.name} (${v.lang})`;select.appendChild(o);});
  if(old)select.value=old;
}
function addMessage(role,text){
  const wrap=document.createElement('div');wrap.className=`message ${role}`;
  const avatarEl=document.createElement('div');avatarEl.className='message-avatar';avatarEl.textContent=role==='assistant'?'A':'TU';
  const bubble=document.createElement('div');bubble.className='bubble';
  const label=document.createElement('b');label.textContent=role==='assistant'?'Avatar':'Tu';
  const p=document.createElement('p');p.textContent=text;
  bubble.append(label,p);wrap.append(avatarEl,bubble);$('messages').append(wrap);$('messages').scrollTop=$('messages').scrollHeight;
  return p;
}
async function checkHealth(){
  try{
    const r=await fetch('/api/health');const d=await r.json();
    $('model-name').textContent=d.model||'Ollama';
    const el=$('connection');
    if(d.ok){el.className='status-pill ok';el.innerHTML='<i></i> Ollama conectat';}
    else{el.className='status-pill bad';el.innerHTML='<i></i> Ollama deconectat';}
  }catch{$('connection').className='status-pill bad';$('connection').textContent='Backend indisponibil';}
}
async function sendMessage(message){
  if(state.busy||!message.trim())return;
  state.busy=true;$('send-button').disabled=true;$('avatar-state').textContent='Generează răspuns...';
  addMessage('user',message);const responseNode=addMessage('assistant','');
  const assistantEntry={role:'assistant',content:''};
  try{
    const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message,language:$('language').value,history:state.history})});
    if(!response.ok)throw new Error(`Backend HTTP ${response.status}`);
    const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',full='';
    while(true){
      const {value,done}=await reader.read();if(done)break;
      buffer+=decoder.decode(value,{stream:true});
      const lines=buffer.split('\n');buffer=lines.pop();
      for(const line of lines){if(!line.trim())continue;const data=JSON.parse(line);
        if(data.error)throw new Error(data.error);
        if(data.token){full+=data.token;responseNode.textContent=full;$('messages').scrollTop=$('messages').scrollHeight;}
      }
    }
    if(buffer.trim()){const data=JSON.parse(buffer);if(data.error)throw new Error(data.error);if(data.token)full+=data.token;responseNode.textContent=full;}
    if(!full.trim())full='Nu am primit un răspuns. Încearcă din nou.';
    assistantEntry.content=full;state.history.push({role:'user',content:message},{role:'assistant',content:full});
    if($('speech-enabled').checked)speakText(full);else $('avatar-state').textContent='Răspuns generat';
  }catch(err){
    responseNode.textContent='Eroare: '+err.message+'\n\nVerifică dacă Ollama rulează și dacă modelul este instalat.';
    $('avatar-state').textContent='Eroare';
  }finally{state.busy=false;$('send-button').disabled=false;$('user-input').focus();}
}
$('chat-form').addEventListener('submit',e=>{e.preventDefault();const input=$('user-input');const value=input.value.trim();if(value){input.value='';sendMessage(value);}});
$('user-input').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('chat-form').requestSubmit();}});
$('clear-chat').addEventListener('click',()=>{state.history=[];$('messages').innerHTML='';if('speechSynthesis' in window) speechSynthesis.cancel();clearVisemeTimers();speechGeneration++;setViseme('rest');$('avatar-state').textContent='În așteptare';});
$('stop-speech').addEventListener('click',()=>{if('speechSynthesis'in window)speechSynthesis.cancel();clearVisemeTimers();speechGeneration++;setViseme('rest');state.speaking=false;$('avatar-state').textContent='În așteptare';});
$('language').addEventListener('change',loadVoices);
if('speechSynthesis'in window){loadVoices();speechSynthesis.onvoiceschanged=loadVoices;}
initAvatar();checkHealth();setInterval(checkHealth,15000);
