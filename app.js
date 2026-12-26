// ホーム画面に置いてアプリのように使うための係。GitHub Pages に出す版だけに付く（www には入れない）。
const $=s=>document.querySelector(s),ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),
 android=/Android/.test(navigator.userAgent),alone=matchMedia('(display-mode: fullscreen)').matches||matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const line=document.createElement('p');line.style.cssText='margin:0;font-size:13px;font-weight:500;line-height:1.6;opacity:.95';
if(!alone&&(ios||android)){
 line.textContent=ios?'共有ボタンから「ホーム画面に追加」を選ぶと、アプリのように全画面で開けます':'ブラウザのメニューから「ホーム画面に追加」を選ぶと、アプリのように全画面で開けます';$('#load').append(line)}
addEventListener('beforeinstallprompt',e=>{if(alone||!$('#load'))return;e.preventDefault();const b=document.createElement('button');b.textContent='ホーム画面に入れる';
 b.style.cssText='justify-self:center;min-height:48px;padding:0 22px;border-radius:10px;background:#0f7a4d;border:2px solid #fff;font-weight:700';line.replaceChildren(b);if(!line.isConnected)$('#load').append(line);
 b.onclick=async()=>{b.disabled=true;await e.prompt();await e.userChoice.catch(()=>{});line.remove()}});
const note=document.createElement('p');$('#menu>div').append(note);const say=t=>{note.textContent=t};
const sw=navigator.serviceWorker;
// 前に開いた時に受け取っておいた新しい版があれば、街を読みこむ前に切り替えて開き直す
async function swap(){
 const old=await sw?.getRegistration();if(!old?.waiting||!old.active)return false;
 return new Promise(done=>{const t=setTimeout(()=>done(false),4000);sw.addEventListener('controllerchange',()=>{clearTimeout(t);done(true);location.reload()},{once:true});old.waiting.postMessage('switch')})}
async function store(){
 // 最初は街の読みこみを優先し、終わってから残りをスマホに保存する
 while(getComputedStyle($('#go')||document.body).display==='none'&&!$('#err')?.textContent)await new Promise(r=>setTimeout(r,500));
 const NEW='新しい版を受け取りました。次に開いた時に切り替わります',first=!sw.controller;
 sw.addEventListener('message',e=>{const n=e.data?.left;if(n!==undefined&&first)say(n?`街をスマホに保存しています（残り${n}個）`:'街の保存が終わりました。電波がなくても開けます')});
 const reg=await sw.register('sw.js',{updateViaCache:'none'}),look=w=>w?.addEventListener('statechange',()=>{if(w.state==='installed'&&!first)say(NEW)});
 if(!first)say(reg.waiting?NEW:'街は保存ずみです。電波がなくても開けます');look(reg.installing);reg.addEventListener('updatefound',()=>look(reg.installing));
 navigator.storage?.persist?.().catch(()=>{});
}
if(!await swap().catch(()=>false)){import('./game.js').catch(e=>{$('#err').textContent='うまく開けませんでした。ページを開きなおしてください。（'+e.message+'）'});if(sw)store().catch(e=>console.warn('保存',e))}
