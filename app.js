{
const $=i=>document.getElementById(i),KEY="meus-links-v1";
const COL=["#d6336c","#1f8a4c","#7a3fd1","#d9580d","#0b7fab","#4a5d78","#b8860b","#2f55d4","#a3262a","#0a857a","#6a6f2a","#e02f2f","#b0379f","#7b6a82"];
let S={links:[],learned:{},cats:[]},cat="Todos",cur=null,queue=[],undo=null,edit=null,ended=false;
const clean=o=>({links:(Array.isArray(o?.links)?o.links:[]).filter(l=>l&&typeof l.u==="string"&&/^https?:\/\//i.test(l.u)).map(l=>({u:l.u,t:String(l.t||l.u),c:String(l.c||"Outros"),m:!!l.m,f:!!l.f,ok:!!l.ok&&!!(l.n||l.own),own:!!l.own,sk:!!l.sk,n:String(l.n||""),d:+l.d||0})),
  learned:Object.fromEntries(Object.entries(o?.learned||{}).map(([k,v])=>[k,String(v)])),cats:(Array.isArray(o?.cats)?o.cats:[]).map(String)});
try{S=clean(JSON.parse(localStorage.getItem(KEY)||"{}"))}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{toast("Não consegui salvar neste navegador. Baixe um backup.")}};
const cats=()=>[...new Set([...S.cats,...RULES.map(r=>r[0]).slice(0,-1),"Outros"])];
const color=c=>{const i=RULES.findIndex(r=>r[0]===c);return COL[i<0?[...c].reduce((a,x)=>a+x.charCodeAt(0),0)%COL.length:i]};
const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
let tm;function toast(m,back){const t=$("toast");t.firstElementChild.textContent=m;undo=back||null;t.lastElementChild.hidden=!back;t.hidden=false;clearTimeout(tm);tm=setTimeout(()=>t.hidden=true,back?7000:4500)}
$("toast").lastElementChild.onclick=()=>{undo?.();undo=null;$("toast").hidden=true};
const SH="M12 15V3M7.5 7.5L12 3l4.5 4.5M5 12v8h14v-8";
// Abre o menu de compartilhar do celular; onde não existe, copia o texto.
async function share(ls,name){
  if(!ls.length)return;const one=ls.length===1,l=ls[0],nt=x=>x.t&&x.t!==hostOf(x.u)&&x.t!==x.u;
  const text=one?(nt(l)?l.t+"\n":"")+l.u:name+"\n\n"+ls.map((x,i)=>`${i+1}. ${nt(x)?x.t+"\n":""}${x.u}`).join("\n\n");
  if(navigator.share)try{return await navigator.share({title:one?l.t:name,text})}catch(e){if(e.name==="AbortError")return}
  try{await navigator.clipboard.writeText(text);toast(one?"Link copiado":ls.length+" links copiados")}catch{toast("Não consegui compartilhar neste navegador.")}
}
const shBtn=(label,fn)=>{const b=el("button",{className:"ic sh",innerHTML:svg(SH),onclick:fn});b.setAttribute("aria-label",label);return b};
// Links que ficaram só com o nome do site
const bare=l=>!l.own&&!l.sk&&l.t===hostOf(l.u)&&!player(l.u)?.src.includes("youtube.com")&&(!canTitle(l.u)||l.ok);
// Filtros: cada grupo tem uma escolha só, e eles se somam à categoria e à busca.
const NOF={ver:"",quando:0,site:""};let F={...NOF,pal:[]},ord="novos";
try{ord=localStorage.getItem(KEY+"-ordem")||ord}catch{}
const siteOf=l=>{const h=hostOf(l.u);return{"youtu.be":"youtube.com","fb.watch":"facebook.com","vm.tiktok.com":"tiktok.com"}[h]||h};
const nf=()=>Object.keys(NOF).filter(k=>F[k]!==NOF[k]).length+F.pal.length;
const txt=l=>l.t+"\n"+l.n;
const midnight=n=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-n);return+d};
const pass=l=>(!F.ver||(F.ver==="fav"?l.f:F.ver==="toca"?!!player(l.u):!player(l.u)))&&(!F.quando||l.d>=midnight(F.quando-1))&&(!F.site||siteOf(l)===F.site)&&F.pal.every(k=>wordsOf(txt(l)).has(k));
const sorted=a=>ord==="novos"?a:ord==="antigos"?[...a].reverse():[...a].sort((x,y)=>x.t.localeCompare(y.t,"pt",{sensitivity:"base",numeric:true}));
function panel(){
  const pill=(t,on,fn)=>{const b=el("button",{type:"button",textContent:t,onclick:()=>{fn();draw()}});b.setAttribute("aria-pressed",on);return b};
  const grp=(name,k,o)=>[el("p",{textContent:name}),el("div",{},...o.map(([v,t])=>pill(t,F[k]===v,()=>F[k]=v)))];
  const h={};S.links.forEach(l=>{const x=siteOf(l);h[x]=(h[x]||0)+1});
  const top=Object.entries(h).sort((a,b)=>b[1]-a[1]).slice(0,8);if(F.site&&!top.some(x=>x[0]===F.site))top.push([F.site,h[F.site]||0]);
  // Conta só no que está na tela, então cada palavra escolhida leva às que combinam com ela
  const now=shown(),W=topWords(now.map(txt),14+F.pal.length),all=topWords(S.links.map(txt),1e4),name=k=>(all.find(x=>x[0]===k)||[k,k])[1];
  const pw=[...F.pal.map(k=>pill(name(k)+" ×",true,()=>F.pal=F.pal.filter(x=>x!==k))),...W.filter(x=>!F.pal.includes(x[0])).slice(0,14).map(([k,w,n])=>pill(w+" "+n,false,()=>F.pal=[...F.pal,k]))];
  $("fp").replaceChildren(
    el("p",{textContent:"Palavras que mais aparecem"}),el("div",{},...(pw.length?pw:["Aparecem aqui quando uma palavra se repetir em dois links ou mais."])),
    ...grp("Mostrar","ver",[["","Todos"],["fav","Favoritos"],["toca","Tocam aqui"],["abre","Abrem no site"]]),
    ...grp("Guardado","quando",[[0,"Qualquer dia"],[1,"Hoje"],[7,"Últimos 7 dias"],[30,"Últimos 30 dias"]]),
    ...grp("Site","site",[["","Todos"],...top.map(([x,n])=>[x,`${x} ${n}`])]),
    el("p",{textContent:"Ordem"}),el("div",{},...[["novos","Mais novos"],["antigos","Mais antigos"],["az","A a Z"]].map(([v,t])=>pill(t,ord===v,()=>{ord=v;try{localStorage.setItem(KEY+"-ordem",v)}catch{}}))),
    el("div",{className:"end"},el("button",{type:"button",textContent:"Limpar",disabled:!nf(),onclick:()=>{F={...NOF,pal:[]};draw()}}),el("button",{type:"button",className:"pri",textContent:"Ver "+(shown().length===1?"1 link":shown().length+" links"),onclick:()=>$("fb").click()})));
}
const shown=()=>{const q=norm($("q").value.trim());return sorted(S.links).filter(l=>pass(l)&&(cat==="Todos"||(cat==="Favoritos"?l.f:l.c===cat))&&(!q||norm(l.t+" "+l.u+" "+l.c+" "+l.n).includes(q)))};
function draw(){
  const n={};S.links.forEach(l=>n[l.c]=(n[l.c]||0)+1);const fav=S.links.filter(l=>l.f).length;
  if(cat!=="Todos"&&!(cat==="Favoritos"?fav:n[cat]))cat="Todos";
  const x=$("chips").scrollLeft;
  $("chips").replaceChildren(...[["Todos",S.links.length],...(fav?[["Favoritos",fav]]:[]),...cats().filter(c=>n[c]).map(c=>[c,n[c]])].map(([c,k])=>{const b=el("button",{textContent:`${c} ${k}`,onclick:()=>{cat=c;draw()}});b.setAttribute("aria-pressed",c===cat);return b}));
  const nb=S.links.filter(bare).length;if(nb)$("chips").firstElementChild.after(el("button",{textContent:"Sem descrição "+nb,onclick:()=>ask(S.links.filter(bare))}));
  $("chips").scrollLeft=x;$("chips").hidden=document.querySelector(".tools").hidden=!S.links.length;
  const L=shown(),by=Object.groupBy?Object.groupBy(L,l=>l.c):L.reduce((a,l)=>((a[l.c]??=[]).push(l),a),{});
  $("empty").hidden=!!L.length;$("shl").disabled=!L.length;
  $("fb").textContent="Filtrar"+(nf()?" "+nf():"");$("fb").classList.toggle("act",nf()>0);if(!$("fp").hidden)panel();if(!S.links.length)$("fp").hidden=true;
  $("et").textContent=S.links.length?"Nada encontrado":"Nenhum link guardado ainda";
  $("ep").textContent=S.links.length?nf()?"Tente mudar ou limpar os filtros.":"Tente outra palavra ou outra categoria.":"Cole um ou vários links ali em cima e toque em Guardar links. Cada um vai para a categoria dele, e vídeos e músicas tocam aqui mesmo.";
  $("list").replaceChildren(...cats().filter(c=>by[c]).map(c=>{
    const pl=by[c].filter(l=>player(l.u)),h=el("h2",{},el("span",{className:"tab"}),c);
    h.append(shBtn("Compartilhar "+c,()=>share(by[c],c)));
    if(pl.length>1)h.append(el("button",{textContent:"Tocar tudo",onclick:()=>play(pl[0],pl)}));
    const s=el("section",{},h,el("ul",{},...by[c].map(l=>item(l,pl))));s.style.setProperty("--c",color(c));return s}));
}
function item(l,pl){
  const can=player(l.u),y=ytId(l.u),h=hostOf(l.u),th=el("span",{className:"th"+(can?" play":""),textContent:can?"":h[0]?.toUpperCase()||"?"});
  if(y)th.style.backgroundImage=`url(https://i.ytimg.com/vi/${y}/mqdefault.jpg)`;
  const go=can?el("button",{className:"go",onclick:()=>play(l,pl)}):el("a",{className:"go",href:l.u,target:"_blank",rel:"noopener"});
  go.append(th,el("span",{},el("span",{className:"tt",textContent:l.t}),el("span",{className:"ho",textContent:h})));
  const f=el("button",{className:"ic"+(l.f?" fav":""),innerHTML:svg("M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.3L12 17.4 6.4 20.4l1.1-6.3L3 9.7l6.2-.9z"),onclick:()=>{l.f=!l.f;save();draw()}});
  f.setAttribute("aria-label",l.f?"Tirar dos favoritos":"Favoritar");
  const e=el("button",{className:"ic",innerHTML:svg("M4 20l1-5L16 4l4 4L9 19z"),onclick:()=>openEdit(l)});e.setAttribute("aria-label","Editar");
  return el("li",{className:l===cur?"on":""},go,shBtn("Compartilhar",()=>share([l],l.t)),f,e);
}
function play(l,q){
  const p=player(l.u,location.hostname);if(!p)return;cur=l;queue=q||[l];ended=false;
  const m=el(p.tag,{src:p.src});
  if(p.tag==="iframe"){m.allow="autoplay; encrypted-media; fullscreen; picture-in-picture";m.allowFullscreen=true;m.referrerPolicy="strict-origin-when-cross-origin";m.title=l.t;
    m.onload=()=>{if(p.src.startsWith("https://www.youtube.com/"))m.contentWindow.postMessage('{"event":"listening","id":1,"channel":"widget"}',"https://www.youtube.com")}}
  else{m.controls=m.autoplay=true;m.playsInline=true;m.onended=()=>step(1)}
  $("stage").className=p.kind;$("stage").replaceChildren(m);$("now").textContent=l.t;$("open").href=l.u;$("dock").hidden=false;
  const i=queue.indexOf(l);$("prev").disabled=i<1;$("next").disabled=i>=queue.length-1;draw();
}
const step=d=>{const n=queue[queue.indexOf(cur)+d];if(n)play(n,queue)};
const stop=()=>{$("stage").replaceChildren();$("dock").hidden=true;cur=null;draw()};
$("shn").innerHTML=svg(SH);$("shn").onclick=()=>cur&&share([cur],cur.t);
$("shl").innerHTML=svg(SH);$("fb").onclick=()=>{const o=$("fp").hidden;$("fp").hidden=!o;$("fb").setAttribute("aria-expanded",o);if(o)panel()};
$("shl").onclick=()=>share(shown(),cat==="Todos"?"Meus links":cat);
$("prev").onclick=()=>step(-1);$("next").onclick=()=>step(1);$("close").onclick=stop;
addEventListener("message",e=>{
  if(e.origin!=="https://www.youtube.com"||e.source!==$("stage").firstElementChild?.contentWindow)return;
  let d;try{d=JSON.parse(e.data)}catch{return}
  const st=d.event==="onStateChange"?d.info:d.info?.playerState;
  if(st===0&&!ended&&!/[?&]list=/.test($("stage").firstElementChild.src)){ended=true;step(1)}
});
function addText(txt){
  const us=extract(txt);if(!us.length){toast("Não achei nenhum link nesse texto.");return false}
  const extra=us.length===1?besides(txt):"";
  const have=new Set(S.links.map(l=>l.u)),nw=us.filter(u=>!have.has(u)).map((u,i)=>{const t=extra?headline(extra):guessTitle(u);return{u,t,c:classify(u,extra||t,S.learned),m:false,f:false,ok:false,own:false,sk:false,n:extra,d:Date.now()-i}});
  S.links.unshift(...nw);save();cat="Todos";F={...NOF,pal:[]};$("q").value="";draw();titles();
  const r=us.length-nw.length,pl=(n,a,b)=>n+" "+(n===1?a:b);
  toast((nw.length?pl(nw.length,"link guardado","links guardados"):"Nenhum link novo")+(r?`, ${pl(r,"já estava","já estavam")} na lista`:""),nw.length?()=>{S.links=S.links.filter(l=>!nw.includes(l));if(nw.includes(cur))stop();save();draw()}:null);
  const b=nw.filter(bare);if(b.length&&b.length<=3)ask(b);
  return true;
}
let askQ=[],askC="",askM=false;
const chips=()=>$("ac").replaceChildren(...cats().map(c=>{const b=el("button",{type:"button",textContent:c,onclick:()=>{askC=c;askM=true;chips()}});b.setAttribute("aria-pressed",c===askC);return b}));
function ask(q){
  askQ=q;const l=q[0];if(!l)return;askC=l.c;askM=false;
  $("ah").textContent="Abrir em "+hostOf(l.u);$("ah").href=l.u;$("an").textContent=q.length>1?`Faltam ${q.length}`:"";$("at").value="";chips();$("ask").returnValue="";$("ask").showModal();$("ask").scrollTop=0;
}
$("at").oninput=()=>{if(!askM&&askQ[0]){askC=classify(askQ[0].u,$("at").value,S.learned);chips()}};
$("ap").onclick=async()=>{try{$("at").value=await navigator.clipboard.readText();$("at").oninput()}catch{$("at").focus()}};
$("ask").onclose=()=>{
  const l=askQ[0];if($("ask").returnValue!=="ok"||!l){askQ=[];return}
  const s=besides($("at").value)||$("at").value.trim().slice(0,2000);if(s){l.t=headline(s);l.n=s;l.own=true}else l.sk=true;
  if(askM||s){l.c=askC;l.m=askM}
  save();draw();ask(askQ.slice(1));
};
let busy=false;async function titles(){
  if(busy)return;busy=true;
  for(const l of S.links.filter(l=>!l.ok&&!l.own&&canTitle(l.u))){
    try{const r=await fetch("https://noembed.com/embed?url="+encodeURIComponent(ytId(l.u)?"https://www.youtube.com/watch?v="+ytId(l.u):l.u),{signal:AbortSignal.timeout(8000)}),j=await r.json();
      l.ok=true;if(j.title&&!l.own){l.t=String(j.title);l.n=[l.t,j.author_name,l.n].filter(Boolean).join("\n");if(!l.m)l.c=classify(l.u,l.t+" "+(j.author_name||""),S.learned);if(l===cur)$("now").textContent=l.t}
      l.n=l.n||l.t;      save();draw()}catch{}
  }busy=false;if(S.links.some(l=>!l.ok&&!l.own&&canTitle(l.u))&&navigator.onLine)setTimeout(titles,60000);
}
$("add").onclick=()=>{if(addText($("box").value))$("box").value=""};
$("clip").onclick=async()=>{try{const t=await navigator.clipboard.readText();$("box").value+=($("box").value?"\n":"")+t}catch{$("box").focus();toast("O navegador não deixou. Segure o dedo na caixa e toque em Colar.")}};
$("q").oninput=draw;
function openEdit(l){edit=l;$("dt").value=l.t;$("dc").replaceChildren(...cats().map(c=>el("option",{value:c,textContent:c})),el("option",{value:"+",textContent:"Criar nova categoria"}));$("dc").value=l.c;$("nl").hidden=true;$("dn").value="";$("dlg").returnValue="";$("dlg").showModal()}
$("dc").onchange=()=>{$("nl").hidden=$("dc").value!=="+"};
$("dlg").onclose=()=>{
  const l=edit,v=$("dlg").returnValue;if(!l)return;
  if(v==="del"){const i=S.links.indexOf(l);S.links.splice(i,1);if(l===cur)stop();toast("Link apagado",()=>{S.links.splice(i,0,l);save();draw()})}
  if(v==="ok"){
    const t=$("dt").value.trim();if(t&&t!==l.t){l.t=t;l.own=true}
    let c=$("dc").value;if(c==="+"){c=$("dn").value.trim();if(!c)c=l.c;else if(!cats().includes(c))S.cats.push(c)}
    if(c!==l.c){l.c=c;l.m=true;const h=hostOf(l.u);
      // Aprende o site, menos os que misturam assuntos
      if(!SHARED.includes(classify("https://"+h,""))){S.learned[h]=c;S.links.forEach(x=>{if(!x.m&&hostOf(x.u)===h)x.c=c});toast(`Próximos links de ${h} vão para ${c}`)}}
  }
  edit=null;save();draw()};
$("exp").onclick=()=>{const a=el("a",{href:URL.createObjectURL(new Blob([JSON.stringify(S)],{type:"application/json"})),download:"meus-links-backup.json"});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)};
$("imp").onclick=()=>$("file").click();
$("file").onchange=async e=>{try{const o=clean(JSON.parse(await e.target.files[0].text())),h=new Set(S.links.map(l=>l.u)),n=o.links.filter(l=>!h.has(l.u));S.links.push(...n);S.learned={...o.learned,...S.learned};S.cats=[...new Set([...S.cats,...o.cats])];save();draw();toast(n.length+" links restaurados")}catch{toast("Esse arquivo não é um backup válido.")}e.target.value=""};
// Links recebidos pelo menu Compartilhar do Android
const q=new URLSearchParams(location.search),sh=["url","text","title"].map(k=>q.get(k)||"").join("\n").trim();
draw();if(sh){history.replaceState(null,"",location.pathname);addText(sh)}else titles();
navigator.storage?.persist?.();
navigator.serviceWorker?.register("sw.js").catch(()=>{});
}
