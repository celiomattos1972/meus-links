// Regras de categoria e de player. Para ensinar um site novo, acrescente em RULES.
// [categoria, sites, palavras no título ou no endereço]
const RULES=[
["Músicas","music.youtube.com open.spotify.com spotify.link soundcloud.com deezer.com music.apple.com tidal.com bandcamp.com letras.mus.br","musica music song clipe acustico samba pagode sertanejo forro album karaoke playlist remix lyrics"],
["Futebol","ge.globo.com espn.com espn.com.br fifa.com cbf.com.br onefootball.com sofascore.com flashscore.com transfermarkt.com mlssoccer.com","futebol gols golaco brasileirao libertadores palmeiras corinthians flamengo santos fc sao paulo fc champions league copa do mundo soccer"],
["Filmes e séries","netflix.com imdb.com primevideo.com disneyplus.com max.com hbomax.com globoplay.globo.com letterboxd.com rottentomatoes.com justwatch.com hulu.com adorocinema.com","trailer filme filmes serie series movie episodio temporada season"],
["Comida","tudogostoso.com.br allrecipes.com panelinha.com.br ifood.com.br doordash.com ubereats.com yelp.com seriouseats.com","receita receitas recipe churrasco bolo restaurante restaurant culinaria cozinha cooking"],
["Viagem","booking.com airbnb.com expedia.com hotels.com kayak.com marriott.com hilton.com ihg.com avis.com delta.com united.com aa.com southwest.com tripadvisor.com concursolutions.com maps.google.com maps.app.goo.gl","viagem hotel voo flight airport aeroporto travel"],
["Fibra e trabalho","commscope.com teams.microsoft.com thefoa.org corning.com flukenetworks.com exfo.com viavisolutions.com fs.com linkedin.com indeed.com","fibra fiber otdr mpo datacenter data center splice fusao cabeamento cabling"],
["Inglês e estudo","duolingo.com coursera.org udemy.com khanacademy.org wikipedia.org cambridge.org bbc.co.uk/learningenglish","ingles english vocabulary pronunciation curso aula tutorial lesson aprenda"],
["IA e tecnologia","claude.ai anthropic.com chatgpt.com openai.com gemini.google.com meta.ai perplexity.ai huggingface.co github.com github.io stackoverflow.com ollama.com termius.com","ia inteligencia artificial ai claude chatgpt gemini agente automacao macrodroid vps linux ubuntu android codigo code"],
["Notícias","g1.globo.com uol.com.br folha.uol.com.br estadao.com.br cnn.com cnnbrasil.com.br bbc.com nytimes.com reuters.com apnews.com terra.com.br metropoles.com","noticia noticias news"],
["Compras","amazon.com amazon.com.br a.co amzn.to ebay.com walmart.com bestbuy.com target.com homedepot.com aliexpress.com mercadolivre.com.br shopee.com.br temu.com costco.com","comprar oferta desconto cupom deal"],
["Documentos","docs.google.com drive.google.com dropbox.com onedrive.live.com 1drv.ms notion.so mega.nz sharepoint.com","pdf"],
["Vídeos","youtube.com youtu.be youtube-nocookie.com vimeo.com twitch.tv dailymotion.com kick.com",""],
["Redes sociais","instagram.com facebook.com fb.watch tiktok.com x.com twitter.com threads.net threads.com reddit.com pinterest.com pin.it t.me whatsapp.com wa.me bsky.app",""],
["Outros","",""]];
const norm=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const P=u=>{try{const x=new URL(u);return /^https?:$/.test(x.protocol)?x:null}catch{return null}};
const hostOf=u=>(P(u)?.hostname||"").replace(/^(www|m|mobile)\./,"");
const isAt=(h,d)=>h===d||h.endsWith("."+d);
function extract(text){
  const out=[],re=/(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;
  for(let s of String(text).replace(/(\S)(?=https?:\/\/(?:www\.)?[\w-]+\.)/g,(m,c)=>/[=\/?&%:]/.test(c)?m:c+" ").match(re)||[]){
    s=s.replace(/[.,;:!?\]}*]+$/,"");
    while(s.endsWith(")")&&s.split(")").length>s.split("(").length)s=s.slice(0,-1);
    if(!/^http/i.test(s))s="https://"+s;
    const u=P(s);if(!u)continue;
    for(const k of [...u.searchParams.keys()])if(/^(utm_|fbclid|gclid|igsh|igshid|mibextid)/.test(k)||(k==="si"&&/youtu|spotify/.test(u.hostname)))u.searchParams.delete(k);
    out.push(u.href);
  }
  return [...new Set(out)];
}
// Texto que veio junto com o link (legenda, título), sem frases prontas de compartilhar.
function besides(text){
  const seen=new Set();
  return String(text).replace(/(?:https?:\/\/|www\.)\S+/gi," ").split("\n").map(s=>s.replace(/\s+/g," ").trim()).filter(s=>{
    const k=norm(s).replace(/[^a-z0-9 ]/g,"").trim();
    if(k.length<4||seen.has(k)||/^(facebook|instagram|tiktok|threads|reddit|pinterest|x|link|video|reel|(veja|confira|olha|assista)( so)?( isso| isto| (est[ea]|ess[ea]|o|a) (video|reel|post|publicacao|foto|link))?( (no|do) (facebook|instagram|tiktok))?|(check out|watch|see) this( \w+)?( on \w+)?)$/.test(k))return false;
    seen.add(k);return true}).join("\n").slice(0,2000);
}
// Palavras que não dizem o assunto do link.
const STOP=new Set(("a o as os um uma uns umas de do da dos das em no na nos nas por pelo pela pelos pelas para pra pro com sem sob sobre entre ate apos e ou mas que quem qual quais quando onde como porque se ja nao sim so mais menos muito muita muitos muitas tudo todo toda todos todas cada outro outra outros outras mesmo mesma ser sou era foi vai vou vem ter tem tinha esta estao isso isto esse essa esses essas este estes aquele aquela ele ela eles elas eu voce voces meu minha meus minhas seu sua seus suas nosso nossa lhe me te nos aqui ali la hoje ontem amanha agora ainda depois antes sempre nunca fazer faz fez pode dia ano vez "+
"the an and or but of in on at to for from by with without is are was were be been it its this that these those you your we our they their he she his her my me not no yes how what why when where who which can will just all more most new one two out up down about into over than then so if as do does did get got has have had "+
"video videos oficial official full hd shorts short reel reels clipe post foto link links canal channel parte part ep feat http https www com br html youtube facebook instagram tiktok spotify twitter").split(" "));
const _wc=new Map();
// Map de raiz -> palavra como está escrita, sem repetir dentro do mesmo link.
function wordsOf(text){
  let m=_wc.get(text);if(m)return m;m=new Map();
  for(const w of String(text).replace(/https?:\S+/g," ").match(/[\p{L}\p{N}]+/gu)||[]){
    let k=norm(w);if(k.length<3||/^\d+$/.test(k)||STOP.has(k))continue;
    if(k.length>3&&k.endsWith("s")&&!k.endsWith("ss"))k=k.slice(0,-1);
    if(!STOP.has(k)&&!m.has(k))m.set(k,w);
  }
  _wc.set(text,m);return m;
}
// As palavras que aparecem em mais links: [raiz, palavra, quantos links]
function topWords(texts,max=14){
  const c=new Map();
  for(const t of texts)for(const [k,w] of wordsOf(t)){const o=c.get(k)||{n:0,f:{}};o.n++;o.f[w]=(o.f[w]||0)+1;c.set(k,o)}
  return [...c].filter(([,o])=>o.n>1).sort((a,b)=>b[1].n-a[1].n||a[0].localeCompare(b[0])).slice(0,max)
    .map(([k,o])=>{const w=Object.entries(o.f).sort((a,b)=>b[1]-a[1])[0][0];return[k,w===w.toUpperCase()&&w.length>4?w[0]+w.slice(1).toLowerCase():w,o.n]});
}
const headline=s=>{const l=s.split("\n")[0];return l.length>140?l.slice(0,138).replace(/\s+\S*$/,"")+"…":l};
const SHARED=["Vídeos","Redes sociais"];
function classify(url,title,learned={}){
  const h=hostOf(url);if(learned[h])return learned[h];
  let best="",len=0;
  for(const [c,sites] of RULES)for(const d of sites.split(" "))if(d&&!d.includes("/")&&isAt(h,d)&&d.length>len){best=c;len=d.length}
  if(best&&!SHARED.includes(best))return best;
  const u=P(url);let path=u?u.pathname:"";try{path=decodeURIComponent(path)}catch{}
  const t=" "+norm((title||"")+" "+(best?"":h+" "+path)).replace(/[^a-z0-9]+/g," ")+" ";
  let hit="",n=0;
  for(const [c,,words] of RULES){let k=0;for(const w of MULTI(words))if(t.includes(" "+w+" "))k++;if(k>n){n=k;hit=c}}
  return hit||best||"Outros";
}
const PHR=["santos fc","sao paulo fc","champions league","copa do mundo","data center","inteligencia artificial"];
function MULTI(w){const r=[];for(const p of PHR)if(w.includes(p)){r.push(p);w=w.replace(p,"")}return r.concat(w.split(" ").filter(Boolean))}
function guessTitle(url){
  const u=P(url);if(!u)return url;let s="";
  for(const p of u.pathname.split("/").reverse()){let x=p;try{x=decodeURIComponent(p)}catch{}x=x.replace(/\.(html?|php|aspx?)$/i,"");if(!/^intl-/.test(x)&&/[a-zà-ú]{3,}[-_ ][a-zà-ú0-9]{2,}/i.test(x)){s=x.replace(/[-_+]+/g," ").trim();break}}
  return s?s[0].toUpperCase()+s.slice(1):hostOf(url);
}
function ytId(url){const u=P(url),h=hostOf(url);if(!u)return"";
  const id=h==="youtu.be"?u.pathname.split("/")[1]:isAt(h,"youtube.com")||isAt(h,"youtube-nocookie.com")?u.searchParams.get("v")||(u.pathname.match(/^\/(?:shorts|live|embed|v)\/([^/]+)/)||[])[1]:"";
  return /^[\w-]{11}$/.test(id||"")?id:""}
// Sites cujo título dá para buscar no noembed.com
const canTitle=u=>!!ytId(u)||/(^|\.)(vimeo\.com|soundcloud\.com|open\.spotify\.com)$/.test(hostOf(u));
const secs=t=>{if(!t)return 0;if(/^\d+s?$/.test(t))return parseInt(t);const m=t.match(/(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/);return(+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0)};
// Devolve {src,kind,tag} ou null quando o site não tem player.
function player(url,here="localhost"){
  const u=P(url);if(!u)return null;const h=hostOf(url),p=u.pathname,e=encodeURIComponent;let m;
  if(/\.(mp4|webm|mov|m4v)$/i.test(p))return{tag:"video",src:url,kind:""};
  if(/\.(mp3|m4a|ogg|wav|aac)$/i.test(p))return{tag:"audio",src:url,kind:"file"};
  const f=(src,kind="")=>({tag:"iframe",src,kind});
  const y=ytId(url),li=u.searchParams.get("list");
  if(y||(li&&isAt(h,"youtube.com"))){const s=secs(u.searchParams.get("t")||u.searchParams.get("start"));
    return f("https://www.youtube.com/embed/"+(y||"videoseries")+"?autoplay=1&playsinline=1&enablejsapi=1&rel=0"+(li&&/^[\w-]+$/.test(li)&&!/^RD/.test(li)?"&list="+li:"")+(s?"&start="+s:""),p.startsWith("/shorts/")?"tall":"")}
  if(isAt(h,"vimeo.com")&&(m=p.match(/\/(\d{6,})(?:\/(\w+))?/)))return f(`https://player.vimeo.com/video/${m[1]}?autoplay=1`+(m[2]?"&h="+m[2]:""));
  if(h==="open.spotify.com"&&(m=p.match(/\/(track|album|playlist|episode|show|artist)\/(\w+)/)))return f(`https://open.spotify.com/embed/${m[1]}/${m[2]}`,"audio");
  if(h==="soundcloud.com"&&p.split("/").filter(Boolean).length>1)return f("https://w.soundcloud.com/player/?auto_play=true&url="+e(url),"audio");
  if(isAt(h,"tiktok.com")&&(m=p.match(/\/video\/(\d+)/)))return f(`https://www.tiktok.com/player/v1/${m[1]}?autoplay=1`,"tall");
  if(h==="instagram.com"&&(m=p.match(/\/(p|reel|reels|tv)\/([\w-]+)/)))return f(`https://www.instagram.com/${m[1]==="reels"?"reel":m[1]}/${m[2]}/embed/`,"tall");
  if(isAt(h,"facebook.com")&&/\/(videos|watch|reel)/.test(p)||h==="fb.watch")return f("https://www.facebook.com/plugins/video.php?autoplay=true&href="+e(url),/reel/.test(p)?"tall":"");
  if(h==="clips.twitch.tv"&&(m=p.match(/^\/([\w-]+)/)))return f(`https://clips.twitch.tv/embed?clip=${m[1]}&parent=${here}`);
  if(isAt(h,"twitch.tv")&&(m=p.match(/^\/videos\/(\d+)/)))return f(`https://player.twitch.tv/?video=${m[1]}&parent=${here}`);
  if(isAt(h,"twitch.tv")&&(m=p.match(/^\/(\w+)\/?$/)))return f(`https://player.twitch.tv/?channel=${m[1]}&parent=${here}`);
  if(isAt(h,"dailymotion.com")&&(m=p.match(/\/video\/(\w+)/)))return f("https://www.dailymotion.com/embed/video/"+m[1]);
  if(h==="deezer.com"&&(m=p.match(/\/(track|album|playlist)\/(\d+)/)))return f(`https://widget.deezer.com/widget/dark/${m[1]}/${m[2]}`,"audio");
  if(h==="music.apple.com")return f("https://embed.music.apple.com"+p+u.search,"audio");
  if(h==="drive.google.com"&&(m=p.match(/\/file\/d\/([\w-]+)/)))return f(`https://drive.google.com/file/d/${m[1]}/preview`);
  return null;
}
if(typeof module!=="undefined")module.exports={wordsOf,topWords,besides,headline,extract,classify,guessTitle,player,ytId};
