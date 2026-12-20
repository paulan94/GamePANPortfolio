/* Homepage script for the stream look: cards, the game pages, the "You decide" questions,
   keyboard and gamepad navigation. The content of the game pages is defined here. */
(function(){
'use strict';
var root=document.documentElement, W=document.querySelector('.st-home'), dlg=document.getElementById('sheet');
if(!W||!root.classList.contains('stream'))return;      /* fight night and plain have their own script */
var A=W.getAttribute('data-assets'), LIVE=W.getAttribute('data-base').replace(/\/$/,''), RESUME=W.getAttribute('data-resume');
function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return [].slice.call((r||document).querySelectorAll(s))}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')}
function own(o,k){return Object.prototype.hasOwnProperty.call(o,k)}
var calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
function svg(d){return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg>'}
var I={
  play:svg('<path d="M8 5.1v13.8a.8.8 0 0 0 1.2.7l11.3-6.9a.8.8 0 0 0 0-1.4L9.2 4.4A.8.8 0 0 0 8 5.1z"/>'),
  pause:svg('<rect x="6" y="5" width="4.2" height="14" rx="1.3"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.3"/>'),
  left:svg('<path d="M14.6 5.3a1 1 0 0 1 0 1.4L9.4 12l5.2 5.3a1 1 0 1 1-1.4 1.4l-5.9-6a1 1 0 0 1 0-1.4l5.9-6a1 1 0 0 1 1.4 0z"/>'),
  close:svg('<path d="M6.3 6.3a1 1 0 0 1 1.4 0L12 10.6l4.3-4.3a1 1 0 1 1 1.4 1.4L13.4 12l4.3 4.3a1 1 0 0 1-1.4 1.4L12 13.4l-4.3 4.3a1 1 0 0 1-1.4-1.4l4.3-4.3-4.3-4.3a1 1 0 0 1 0-1.4z"/>'),
  pad:svg('<path d="M7.5 7h9a5.5 5.5 0 0 1 5.4 6.5l-.5 2.6A2.4 2.4 0 0 1 17.3 17l-1.4-1.6H8.1L6.7 17a2.4 2.4 0 0 1-4.1-.9l-.5-2.6A5.5 5.5 0 0 1 7.5 7zm0 2.6a.8.8 0 0 0-.8.8v.8h-.8a.8.8 0 0 0 0 1.6h.8v.8a.8.8 0 0 0 1.6 0v-.8h.8a.8.8 0 0 0 0-1.6h-.8v-.8a.8.8 0 0 0-.8-.8zm8.3.3a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zm-2 2.4a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2z"/>')
};

/* ---------- content ---------- */
var CLIPS=[
  {f:'tag-ins',t:'Tag-ins',d:'the bench joins the combo',g:0},
  {f:'assists',t:'Assists',d:'automatic support from the bench',g:0},
  {f:'specials',t:'Super Moves',d:'meter spent on one big hit',g:1},
  {f:'tag-team-supers',t:'Tag-team Supers',d:'both fighters at once',g:1},
  {f:'combos',t:'Combos',d:'light taps, heavier swipes',g:2},
  {f:'throws',t:'Throws and techs',d:'beat a block, or tech out',g:2}
];
var GROUPS=['Tag and assist rules','Meter economy','Frame data'];
var FD='<div class="fd" role="img" aria-label="Schematic timeline on block. The attacker\'s recovery outlasts the defender\'s blockstun. A light attack started after blockstun lands before recovery ends, so it punishes. A medium lands after recovery ends, so it does not.">'+
  '<span>Attacker</span><span class="tk"><i class="rec" style="width:70%">recovery</i></span>'+
  '<span>Light</span><span class="tk"><i class="stun" style="width:32%">blockstun</i><i class="hit" style="width:26%">startup</i><em>punishes</em></span>'+
  '<span>Medium</span><span class="tk"><i class="stun" style="width:32%">blockstun</i><i class="miss" style="width:46%">startup</i><em>too slow</em></span>'+
  '<span class="n">Schematic of the rule, not to scale.</span></div>';
var KITS=[['batman','Batman'],['green-lantern','Green Lantern'],['constantine','Constantine'],['catwoman','Catwoman'],['zatanna','Zatanna'],['blue-beetle','Blue Beetle']];
var MKO_CAST=[['cyrax','Cyrax'],['cyber-smoke','Cyber Smoke'],['cyber-sub-zero','Cyber Sub-Zero'],['klassic-kabal','Klassic Kabal'],['mk1-scorpion','MK1 Scorpion'],['mk1-kenshi','MK1 Kenshi'],['peacemaker','Peacemaker']];

/* Each game opens as one scrolling page. eps are its sections, in order; the first is the
   overview. t = name (tab and card), d = a few words for cards, h = heading, body, then material. */
var TITLES={
  dcko:{name:'DCKO',short:'DCKO',acc:'#F6D21F',art:A+'img/dcko-splash.webp',logo:1,artPos:'50% 50%',alt:'DCKO key art: Blue Beetle, Cyborg, Batman and Harley Quinn around the DCKO logo',
    role:'Senior Game Designer, Combat',studio:'Drop Fake',engine:'Unity',years:'2024–present',
    credit:'Official DCKO clips; the work of the whole team. I lead its combat design at Drop Fake.',
    status:'In soft launch. Worldwide launch on February 25, 2027.',
    syn:'A 2v2 tag-team PvP fighter on the DC Comics license. I lead combat design, from the first pitch through live tuning.',
    note:'Public footage only. Unreleased characters and mechanics are under NDA.',
    study:LIVE+'/blog/dropfake-portfolio',
    eps:[
      {t:'Overview',d:'Announcement trailer and my role',h:'DCKO',
        body:'A 2v2 tag-team PvP fighter on the DC Comics license. I lead combat design, from the first pitch through live tuning.',
        note:'Public footage only. Unreleased characters and mechanics are under NDA.',
        media:{k:'yt',id:'2YC7nGcrUKI',cap:'Official announcement trailer'},th:'https://i.ytimg.com/vi/2YC7nGcrUKI/hqdefault.jpg'},
      {t:'Combat rules',d:'Tag, assist, meter and frame-data rules, with six clips',h:'The rules every character plays by',
        body:'I own the combat model: tag and assist rules, the meter economy, and the frame-data standards each kit is built to.',
        rules:['Assists are automatic, so the trigger condition is the whole design.',
               'An energy-gain pass across every attack type overshot and hit attackers harder than defenders. I caught it auditing the totals and made the remaining decisions row by row.',
               'A blocked light ender is punishable by a light, but not a medium.'+FD],
        links:[['Watch a full PvP match on YouTube ↗','https://www.youtube.com/watch?v=ohvIXdu1tuA']],
        media:{k:'wall',cap:'Official clips; the work of the whole team. My part is the rules behind them, built and tuned in Unity.'},th:{v:'hd/combos',t:1.2}},
      {t:'Character kits',d:'Six of the 10+ character movesets I designed',h:'10+ kits and Super Moves',
        body:'Each kit is built around a defined role and a readable counter, and I carry it from a blank page to live. Kits I designed include Batman, Green Lantern, Constantine, Catwoman, Zatanna and Blue Beetle.',
        media:{k:'kits',cap:'Official character art. Six of the kits I designed.'},th:{strip:['dcko/kits/batman.webp','dcko/kits/zatanna.webp','dcko/kits/green-lantern.webp'],pos:'50% 20%'}},
      {t:'The Flash',d:'The kit I led, in his official trailer',h:'The Flash',
        body:'I led The Flash\'s design, with help from my peers. This is his official Legend Spotlight trailer.',
        media:{k:'yt',id:'kiZbekoQ3Pk',cap:'Legend Spotlight: The Flash'},th:'https://i.ytimg.com/vi/kiZbekoQ3Pk/maxresdefault.jpg'},
      {t:'A character a month',d:'From idea to playable, every month',h:'A new character every month',
        body:'I prototype and implement kits myself in Unity\'s visual scripting pipeline, using AI tools to cut idea-to-playable time by 75%.',
                media:{k:'clip',f:'tag-team-supers',label:'Tag-team Supers',cap:'Official clip: a Tag-team Super.'},th:{v:'hd/tag-team-supers',t:1.5}}
    ]},
  mko:{name:'Mortal Kombat: Onslaught',short:'MK: Onslaught',acc:'#F08A2B',art:A+'img/mko/keyart.jpg',logo:1,artPos:'50% 100%',alt:'Mortal Kombat: Onslaught key art with Sub-Zero, Scorpion, Kitana, Shao Kahn, Raiden and others',
    role:'Game Designer',studio:'NetherRealm Studios',engine:'Unreal Engine 5',years:'2023–2024',
    still:A+'img/mko/shots/arena.webp',stillAlt:'Mortal Kombat: Onslaught combat: four fighters squaring up on a stone arena floor, with the timer, wave counter and four ability portraits',credit:'In-game capture. I designed and built playable characters on the combat team.',
    status:'Debuted as the #1 free game on Google Play.',
    syn:'Mortal Kombat on mobile: collect a roster, build a team, and fight in real-time PvE and PvP. I worked on the combat team, building playable characters.',
    roster:'I designed and built 10+ playable characters in Unreal Engine 5 with the Gameplay Ability System. These are seven of my favorites.',
    study:LIVE+'/blog/mko-portfolio',
    eps:[
      {t:'Overview',d:'Launch trailer and my role',h:'Mortal Kombat: Onslaught',
        body:'Mortal Kombat on mobile: collect a roster, build a team, and fight in real-time PvE and PvP. I worked on the combat team, building playable characters.',
        media:{k:'yt',id:'iFtSZtcX7IU',zoom:1.2,cap:'Official launch trailer'},th:{img:'https://i.ytimg.com/vi/iFtSZtcX7IU/hqdefault.jpg',pos:'50% 50%',zoom:1.2,org:'50% 50%'}},
      {t:'Klassic Kabal',d:'Reworking a damage-over-time team',h:'A team that was too slow',
        body:'Four characters built around one mechanic, damage over time. For the rerelease I worked on all four kits and handled most of Kabal myself. The reworked team later made the list of top PvP teams I kept for the designers.',
        media:{k:'case',img:A+'img/mko/klassic-kabal.jpg',alt:'Klassic Kabal in Mortal Kombat: Onslaught',cap:'Summarised from my working notes for the rerelease.',steps:[
          ['The team',['Kabal applies damage over time and stacks it. Kitana spreads it and heals the team from it. Sub-Zero amplifies it. Sonya detonates it.','Kabal is the support: his debuffs and stacks grow with each living Klassic teammate.']],
          ['The problem',['In Arena the team could not apply damage over time fast enough to matter.','Three auto abilities did all the applying, and Kitana\'s spread shared their cooldown, so the order they fired in decided the team\'s damage.']],
          ['Options weighed',['Wider reach: make the poison half of Kabal\'s first auto ability hit an area.','Faster abilities: start the backline with Quicken, so its damage over time is out before Kitana spreads it.','More survivability: an opening defense boost, and more healing for each poisoned enemy.']]]},
        th:{img:A+'img/mko/klassic-kabal.jpg',pos:'50% 9%'}},
      {t:'MK1 Kenshi',d:'Building one character, pass by pass',h:'One kit, pass by pass',
        body:'I implemented MK1 Kenshi\'s kit in Unreal Engine 5: basic attacks, an auto special, two passives, an ultimate, and two kombos with a Kung Lao kameo. Every ability got a choreography pass and a functionality pass, then a second pass of fixes.',
        pts:['Damage from Sento, his spirit sword, counts as Kenshi\'s own, so the Kung Lao kameo cannot trigger it.',
             'If Kung Lao is already in the fight, the kameo part of the ability is skipped.',
             'The counterattack animation runs 30% faster, and it now extends Unhealable.',
             'When the ultimate targeted Kenshi himself, the kameo could hit him. It now finds the next closest enemy.'],
        media:{k:'img',src:A+'img/mko/shots/mk1-kenshi-crop.webp',ar:1.14,alt:'MK1 Kenshi drawing his sword, from the in-game event screen that announced him',cap:'From the in-game event screen announcing MK1 Kenshi.'},th:{img:A+'img/mko/shots/mk1-kenshi-crop.webp',pos:'30% 22%'}},
      {t:'Readability and balance',d:'Attacks players can see coming, on a small screen',h:'Counterplay you can read',
        body:'I set readability and counterplay targets per character, such as telegraphs and punish windows, for touch input and small screens. I also maintained internal design docs and contributed to the player-facing patch notes.',
        pts:['For the team, I kept a reference of the top PvP teams, with each character\'s relic and gear set, so designers could rebuild them in playtests when balancing characters or pitching new abilities.'],
        media:{k:'clip',src:A+'video/mko/targeting.webm',poster:A+'img/mko/shots/skarlet-fight.webp',ar:2.123,label:'Mortal Kombat: Onslaught boss fight',cap:'In-game capture. Aiming a special draws its area on the ground before it fires.'},th:A+'img/mko/shots/skarlet-fight.webp'}
    ]},
  windwalker:{name:'Windwalker',short:'Windwalker',acc:'#7FB7A3',art:A+'img/projects/windwalker-1.jpg',artPos:'50% 60%',alt:'Windwalker: two characters in a fenced village yard',
    still:A+'img/projects/windwalker-1.jpg',credit:'In-game screenshot. I founded the studio, and designed and programmed the game.',
    role:'Founder, Designer and Programmer',studio:'Rev Dev Studios',engine:'Unity / C#',years:'2021–2023',
    status:'Released on Steam.',
    syn:'A turn-based monster-collector RPG with 300k+ procedurally generated items and creatures. I designed combat, progression, economy and enemy AI, and built them in Unity/C#.',
    study:LIVE+'/blog/windwalker-portfolio',
    eps:[{t:'Overview',h:'Windwalker',
      body:'A turn-based monster-collector RPG with 300k+ procedurally generated items and creatures. I designed combat, progression, economy and enemy AI, and built them in Unity/C#.',
      media:{k:'img',src:A+'img/projects/windwalker-1.jpg',alt:'Windwalker: two characters in a fenced village yard',cap:'In-game screenshot.'}}],
    posts:[
      ['Automated Combat Testing','Mar 2023','automated-testing'],
      ['Combat Balancing Part 3','Jan 2023','combat-balancing-3'],
      ['Creating Compelling Game Loops in Windwalker','Sep 2022','compelling-gameloops'],
      ['Simulating Level Up and Economy','Sep 2022','machinations-economy-flow'],
      ['Windwalker Economy','Jun 2022','windwalker-economy-balancing']
    ]}
};
var BUILT=[
  ['Factory Reset','Game jam, 2021','factory-reset.jpg',LIVE+'/blog/factory-portfolio'],
  ['Potty Power','Google Play, 2022','potty-power.jpg',LIVE+'/blog/potty-portfolio'],
  ['dog (Bao Edition)','2021','dog.jpg',LIVE+'/blog/dog-portfolio'],
  ['Elwood','2020','elwood.jpg',LIVE+'/blog/elwood-portfolio'],
  ['Super Paulo Man','WebGL, 2020','super-paulo-man.jpg',LIVE+'/blog/superpaulo-portfolio']
];
/* "You decide". "line" is Paul's existing copy; the questions and the alternative options are drafted and need his check. */
var CALLS=[
  {q:'On a phone, who triggers an assist from the bench?',
   ctx:'DCKO is 2v2. Your partner can jump in to help mid-fight, but a touch screen has little room for more buttons.',
   opts:['The player, with a dedicated assist button','The game, automatically, when a condition is met','The player, with a gesture such as a two-finger tap'],ship:1,
   line:'Assists are automatic, so the trigger condition is the whole design.'},
  {q:'The defender blocks the last hit of a basic combo. What do they get back?',
   ctx:'The attacker ends a string of light attacks and the defender blocks it. The answer sets how risky simple offence is for every character.',
   opts:['Nothing. Blocking only keeps them safe.','A quick hit, but nothing slower','Anything, up to a full combo'],ship:1,
   line:'Blocking the last hit of a light combo lets the defender punish with a light attack, but a medium is too slow.',extra:FD},
  {q:'A tuning pass on energy gain overshoots. What now?',
   ctx:'The pass touched every attack type. Afterwards the totals show attackers were hit harder than defenders.',
   opts:['Revert the whole pass and start over','Audit the totals and fix it row by row','Ship it and watch the telemetry'],ship:1,
   line:'An energy-gain pass across every attack type overshot and hit attackers harder than defenders. I caught it auditing the totals and made the remaining decisions row by row.'}
];
/* timeline */
var G0=2019.5,G1=2027.5;
var GUIDE=[
  {ch:'Studios',items:[
    {a:[2023,6],b:[2024,7],t:'NetherRealm',full:'NetherRealm Studios',s:'MK: Onslaught',r:'Game Designer, Mortal Kombat: Onslaught',w:'Jun 2023 – Jul 2024',go:'mko'},
    {a:[2024,7],b:'now',t:'Drop Fake',s:'DCKO, Senior Game Designer',r:'Senior Game Designer, DCKO',w:'Jul 2024 – present',go:'dcko'}]},
  {ch:'Own studio',items:[
    {a:[2021,2],b:[2024,1],t:'Rev Dev Studios',s:'Windwalker, founder',r:'Founder, Designer and Programmer, Windwalker',w:'Feb 2021 – Dec 2023',go:'windwalker'}]},
  {ch:'Engineering',items:[
    {a:[2019,7],b:[2022,3],t:'Software engineer',s:'Boeing, TrueAccord, Turn Me Up Games and Meta',r:'Boeing, TrueAccord, Turn Me Up Games and Meta',w:'2017–2022',open:1}]}
];
function thumb(th){
  if(typeof th==='string')return '<img src="'+th+'" alt="" loading="lazy">';
  if(th.strip)return '<span class="th-strip">'+th.strip.map(function(x){return '<img src="'+A+'img/'+x+'" alt="" loading="lazy"'+(th.pos?' style="object-position:'+th.pos+'"':'')+'>'}).join('')+'</span>';
  if(th.img)return '<img src="'+th.img+'" alt="" loading="lazy" style="object-position:'+th.pos+(th.zoom?';transform:scale('+th.zoom+');transform-origin:'+th.org:'')+'">';
  return '<video src="'+A+'video/dcko-mechanics/'+th.v+'.webm#t='+th.t+'" preload="metadata" muted playsinline tabindex="-1" aria-hidden="true"></video>';
}

/* ---------- home ---------- */
$('#hint').innerHTML=I.pad+'Browse with arrow keys or a controller';
$('[data-row="titles"]').innerHTML=['dcko','mko','windwalker'].map(function(id){var t=TITLES[id];
  return '<a class="card" data-title="'+id+'" href="#/title/'+id+'"><span class="art"><img src="'+(id==='windwalker'?A+'img/projects/windwalker.jpg':t.art)+'" alt=""></span>'+
    '<span class="t">'+esc(t.name)+'</span><span class="m">'+esc(t.studio)+', '+t.years+'</span></a>'}).join('');
function epCard(id,i,cls,wrap){var e=TITLES[id].eps[i];
  return '<a class="card'+(cls?' '+cls:'')+'" href="#/watch/'+id+'/'+(i+1)+'"><span class="art">'+thumb(e.th)+'</span>'+(wrap?'<span class="txt">':'')+
    '<span class="t">'+esc(e.t)+'</span><span class="m">'+esc(e.d)+'</span>'+(wrap?'</span>':'')+'</a>'}
function groupHead(id){var t=TITLES[id];return '<div class="group-h"><h3>'+esc(t.name)+'</h3><p>'+esc(t.role)+' · '+esc(t.studio)+' · '+t.years+'</p><a href="#/title/'+id+'">See all of '+esc(t.short)+'</a></div>'}
$('#groups').innerHTML=
  groupHead('dcko')+'<div class="feature" data-row="eps-dcko">'+epCard('dcko',1,'big')+'<div class="list">'+[2,3,4].map(function(i){return epCard('dcko',i,'rowc',1)}).join('')+'</div></div>'+
  groupHead('mko')+'<div class="strip three" data-row="eps-mko">'+[1,2,3].map(function(i){return epCard('mko',i)}).join('')+'</div>';
$('[data-row="built"]').innerHTML=BUILT.map(function(b){
  return '<a class="card" href="'+b[3]+'"><span class="art"><img src="'+A+'img/projects/'+b[2]+'" alt="" loading="lazy"></span>'+
    '<span class="t">'+esc(b[0])+'</span><span class="m">'+esc(b[1])+'</span></a>'}).join('');
$('#yc-q').textContent=CALLS[0].q;$('#yc-ctx').textContent=CALLS[0].ctx;
$('#yc-opts').innerHTML=CALLS[0].opts.map(function(o,i){return '<button class="opt" type="button" data-home-pick="'+i+'"><span class="k">'+'ABC'[i]+'</span><span>'+esc(o)+'</span></button>'}).join('');

/* one tab stop per group of cards; arrows move inside it */
$$('[data-row]').forEach(function(row){
  var cards=$$('.card',row);
  cards.forEach(function(c,i){c.tabIndex=i?-1:0});
  row.addEventListener('focusin',function(e){var c=e.target.closest('.card');if(!c)return;cards.forEach(function(x){x.tabIndex=x===c?0:-1})});
});
var topBar=$('.top');
function onScroll(){topBar.classList.toggle('scrolled',scrollY>24)}
addEventListener('scroll',onScroll,{passive:true});onScroll();

/* ---------- clips: one persistent on/off for all moving clips ---------- */
var motionOn=!calm;try{var mv=localStorage.getItem('pan-motion');if(mv)motionOn=mv==='on'}catch(e){}
var att=$('#attract'),still=$('#still'),ci=0,mBtn=$('#motion'),showing='dcko';
function heroLive(){return motionOn&&showing==='dcko'&&!dlg.open}
function playHero(){if(!heroLive())return;var p=att.play();
  /* only a blocked autoplay turns clips off; an interrupted play() (the backdrop changed) does not */
  if(p&&p.catch)p.catch(function(err){if(err&&err.name==='NotAllowedError')setMotion(false,true)})}
function loadClip(){var c=CLIPS[ci];att.src=A+'video/dcko-mechanics/hd/'+c.f+'.webm';
  if(showing==='dcko')$('#s-tag').textContent='Now playing: '+c.t.toLowerCase()+'.';
  playHero()}
att.addEventListener('ended',function(){ci=(ci+1)%CLIPS.length;loadClip()});
function motionLabels(scope){
  $$('[data-motion]',scope).forEach(function(b){b.textContent=motionOn?'Pause clips':'Play clips';b.setAttribute('aria-pressed',String(!motionOn))});
  mBtn.innerHTML=motionOn?I.pause:I.play;mBtn.setAttribute('aria-label',motionOn?'Pause clips':'Play clips');mBtn.setAttribute('aria-pressed',String(!motionOn));
}
function setMotion(on,quiet){motionOn=on;if(!quiet)try{localStorage.setItem('pan-motion',on?'on':'off')}catch(e){}
  motionLabels(document);
  $$('video.live').forEach(function(v){if(v===att)return;if(on&&v._in!==false){var p=v.play();if(p&&p.catch)p.catch(function(){})}else v.pause()});
  if(heroLive())playHero();else att.pause();}
function preview(id){var t=TITLES[id];
  $$('[data-title]').forEach(function(x){x.classList.toggle('on',x.dataset.title===id)});
  $('#s-credit').textContent=t.credit;
  if(id===showing)return;showing=id;
  if(id==='dcko'){still.classList.remove('show');att.classList.add('show');mBtn.hidden=false;$('#s-tag').textContent='Now playing: '+CLIPS[ci].t.toLowerCase()+'.';playHero()}
  else{att.pause();att.classList.remove('show');mBtn.hidden=true;$('#s-tag').textContent='';still.src=t.still;still.alt=t.stillAlt||t.alt;still.style.objectPosition=id==='mko'?'88% 50%':'';still.style.transform=id==='mko'?'scale(1.15)':'';still.style.transformOrigin=id==='mko'?'100% 100%':'';still.classList.add('show')}
}
$$('[data-title]').forEach(function(x){x.addEventListener('mouseenter',function(){preview(x.dataset.title)});x.addEventListener('focus',function(){preview(x.dataset.title)})});
preview('dcko');
mBtn.onclick=function(){setMotion(!motionOn)};
document.addEventListener('click',function(e){if(e.target.closest('[data-motion]'))setMotion(!motionOn)});
loadClip();motionLabels(document);

/* ---------- timeline ---------- */
(function(){
  var now=new Date(),nowY=Math.min(G1-.15,now.getFullYear()+now.getMonth()/12+now.getDate()/365);
  function yr(v){return v==='now'?nowY:v[0]+(v[1]-1)/12}
  function x(v){return (Math.max(G0,Math.min(G1,yr(v)))-G0)/(G1-G0)*100}
  var yrs='';for(var y=2020;y<=2026;y++)yrs+='<span style="left:'+x([y,1])+'%">'+y+'</span>';
  var h='<div class="axis"><span></span><div class="yrs" aria-hidden="true">'+yrs+'</div></div>',all=[];
  GUIDE.forEach(function(c){
    h+='<div class="lane"><b>'+c.ch+'</b><div class="track">';
    c.items.forEach(function(it){all.push(it);
      var l=x(it.a),w=x(it.b)-l,tag=it.go?'a':'div',attr=it.go?' href="#/title/'+it.go+'" aria-label="'+esc((it.full||it.t)+'. '+it.r+', '+it.w+'. Opens the game page.')+'"':'';
      h+='<'+tag+attr+' class="bar'+(it.open?' open':'')+'" style="left:calc('+l+'% + 2px);width:calc('+w+'% - 4px)"><span>'+esc(it.t)+'</span><small>'+esc(it.s)+'</small></'+tag+'>';
    });
    h+='</div></div>';
  });
  h+='<div class="nowline" aria-hidden="true" style="left:calc(132px + (100% - 132px) * '+(x('now')/100)+')"><span>Now</span></div>';
  $('#tl').innerHTML=h;
  /* the phone list runs newest first */
  $('#tl-list').innerHTML=all.sort(function(p,q){return yr(q.a)-yr(p.a)}).map(function(it){return '<li><small>'+it.w+'</small><b>'+esc(it.full||it.t)+'</b><br>'+esc(it.r)+'</li>'}).join('');
})();

/* ---------- game pages ----------
   One full-screen page per game: the overview first, then each breakdown as a section. The bar
   at the bottom lists the sections, marks the one on screen and offers the next one. */
var ORDER=['dcko','mko','windwalker'];
function frame(m,inner){return '<div class="m-frame" style="--ar:'+(m.ar||1.7778)+'"'+(m.k==='yt'?' data-yt="'+m.id+'"':'')+'>'+inner+'</div>'}
function media(m){
  var cap='<p class="m-cap"><span>'+esc(m.cap||'')+'</span>';
  if(m.k==='yt')return '<div class="mw" style="--ar:'+(m.ar||1.7778)+'">'+frame(m,'<img src="https://i.ytimg.com/vi/'+m.id+'/maxresdefault.jpg" alt=""'+(m.zoom?' style="transform:scale('+m.zoom+')"':'')+'><button class="play" type="button" aria-label="Play: '+esc(m.cap)+' (loads YouTube)"><span class="glass">'+I.play+'</span></button>')+
    cap+'<a class="sp" href="https://www.youtube.com/watch?v='+m.id+'" target="_blank" rel="noopener">Watch on YouTube ↗</a></p></div>';
  if(m.k==='img')return '<div class="mw" style="--ar:'+(m.ar||1.7778)+'">'+frame(m,'<img src="'+m.src+'" alt="'+esc(m.alt)+'" style="object-position:'+(m.pos||'50% 50%')+(m.zoom?';transform:scale('+m.zoom+');transform-origin:'+m.org:'')+'">')+cap+'</p></div>';
  if(m.k==='kits')return '<div class="fit"><div class="m-kits">'+KITS.map(function(k){return '<figure><img src="'+A+'img/dcko/kits/'+k[0]+'.webp" alt="'+k[1]+' in DCKO"><figcaption>'+k[1]+'</figcaption></figure>'}).join('')+'</div>'+cap+'</p></div>';
  if(m.k==='clip')return '<div class="mw" style="--ar:'+(m.ar||1.7778)+'">'+frame(m,'<video class="live" muted loop playsinline preload="metadata"'+(m.poster?' poster="'+m.poster+'"':'')+' src="'+(m.src||A+'video/dcko-mechanics/hd/'+m.f+'.webm')+'" aria-label="'+esc(m.label)+' gameplay clip"></video>')+cap+'<button class="btn sm sp" type="button" data-motion></button></p></div>';
  if(m.k==='wall')return '<div class="wall"><div class="wall-grid">'+GROUPS.map(function(g,gi){return '<div class="col"><h3>'+g+'</h3>'+CLIPS.filter(function(k){return k.g===gi}).map(function(k){
      return '<figure><video class="live" muted loop playsinline preload="metadata" src="'+A+'video/dcko-mechanics/'+k.f+'.webm" aria-label="'+esc(k.t)+' gameplay clip"></video><figcaption><b>'+k.t+'</b>, '+k.d+'</figcaption></figure>'}).join('')+'</div>'}).join('')+'</div>'+
    '<p class="m-cap"><span>'+esc(m.cap)+'</span><button class="btn sm sp" type="button" data-motion></button></p></div>';
  if(m.k==='case')return '<img src="'+m.img+'" alt="'+esc(m.alt)+'">';
  return '';
}
function secNames(t){var a=t.eps.map(function(e){return e.t});if(t.roster)a.push('Characters');if(t.posts)a.push('Dev diaries');return a}
function section(id,n){var t=TITLES[id],e=t.eps[n-1],m=e.media,hid='sec-'+id+'-'+n;
  var head=(n===1?'<p class="kick">'+esc(t.status)+'</p>':'')+'<h2 id="'+hid+'">'+esc(e.h)+'</h2><p class="body">'+esc(e.body)+'</p>';
  var links=e.links?'<p class="links">'+e.links.map(function(l){return '<a href="'+l[1]+'" target="_blank" rel="noopener">'+l[0]+'</a>'}).join('')+'</p>':'';
  var pts=e.pts?'<ul class="pts">'+e.pts.map(function(c){return '<li>'+esc(c)+'</li>'}).join('')+'</ul>':'';
  var more;
  if(m.k==='wall')more='<div class="rules">'+e.rules.map(function(r,i){var cut=r.indexOf('<div class="fd"');
      return '<section class="rule"><h3>'+GROUPS[i]+'</h3><p>'+(cut<0?r:r.slice(0,cut))+'</p>'+(cut<0?'':r.slice(cut))+'</section>'}).join('')+'</div>'+links;
  else if(m.k==='case')more='<div class="case-steps">'+m.steps.map(function(st){return '<section class="step"><h3>'+esc(st[0])+'</h3>'+st[1].map(function(x){return '<p>'+esc(x)+'</p>'}).join('')+'</section>'}).join('')+'</div>'+
      '<p class="m-cap"><span>'+esc(m.cap)+'</span></p>';
  else more=(n===1?'<dl class="spec"><dt>Role</dt><dd>'+esc(t.role)+'</dd><dt>Studio</dt><dd>'+esc(t.studio)+'</dd><dt>Engine</dt><dd>'+t.engine+'</dd><dt>Years</dt><dd>'+t.years+'</dd></dl>':'')+
      (e.note?'<p class="note">'+esc(e.note)+'</p>':'')+pts+links+
      (n===1?'<p class="cta"><a class="btn" href="'+t.study+'" target="_blank" rel="noopener">Read the full case study ↗</a></p>':'');
  return '<section class="pl-sec" tabindex="-1" data-sec="'+n+'" aria-labelledby="'+hid+'"><div class="pl-main'+(m.k==='wall'?' wall':m.k==='case'?' case':'')+(more?'':' lone')+'">'+
    '<div class="pl-media">'+media(m)+'</div><div class="pl-head">'+head+'</div>'+(more?'<div class="pl-more">'+more+'</div>':'')+'</div></section>';
}
function viewGame(id){var t=TITLES[id],names=secNames(t),k=t.eps.length;
  dlg.className='full';dlg.style.setProperty('--acc',t.acc);dlg.setAttribute('aria-label',t.name);
  var h=t.eps.map(function(e,i){return section(id,i+1)}).join('');
  if(t.roster)h+='<section class="pl-sec" tabindex="-1" data-sec="'+(++k)+'" aria-labelledby="sec-'+id+'-'+k+'"><div class="pl-solo"><h2 id="sec-'+id+'-'+k+'">Characters</h2><p class="body">'+esc(t.roster)+'</p>'+
    '<div class="cast">'+MKO_CAST.map(function(p){return '<figure><img src="'+A+'img/mko/'+p[0]+'.jpg" alt="'+p[1]+' in Mortal Kombat: Onslaught" loading="lazy"><figcaption>'+p[1]+'</figcaption></figure>'}).join('')+'</div></div></section>';
  if(t.posts)h+='<section class="pl-sec" tabindex="-1" data-sec="'+(++k)+'" aria-labelledby="sec-'+id+'-'+k+'"><div class="pl-solo narrow"><h2 id="sec-'+id+'-'+k+'">Dev diaries</h2><p class="body">Posts I wrote while building the game.</p>'+
    '<ul class="postlist">'+t.posts.map(function(q){return '<li><a href="'+LIVE+'/blog/'+q[2]+'" target="_blank" rel="noopener"><b>'+esc(q[0])+'</b><span class="when">'+q[1]+' ↗</span></a></li>'}).join('')+'</ul></div></section>';
  return '<div class="pl" data-game="'+id+'"><header class="pl-top"><button class="btn sm" type="button" data-back>'+I.left+'Home</button>'+
    '<p><b>'+esc(t.name)+'</b><i>'+esc(t.short)+'</i><span>'+esc(t.role)+' · '+esc(t.studio)+'</span></p><a class="btn sm" href="'+RESUME+'" target="_blank" rel="noopener">Résumé</a></header>'+
    '<div class="pl-body" tabindex="-1">'+h+'</div>'+
    '<footer class="pl-bar"><nav class="pl-tabs" aria-label="Sections of this page" tabindex="-1">'+names.map(function(x,i){return '<a href="#/watch/'+id+'/'+(i+1)+'" data-replace>'+esc(x)+'</a>'}).join('')+'</nav>'+
    '<div class="pl-nav"><a class="icon" href="#/watch/'+id+'/1" data-replace data-prev hidden>'+I.left+'</a><a class="btn primary" href="#/watch/'+id+'/2" data-replace data-next></a>'+
    '<button class="btn primary" type="button" data-back data-end hidden>Back to home</button></div></footer></div>';
}
/* which section is on screen: marks its tab, sets the Previous and Next buttons, keeps the address in step */
var game=null,curSec=-1,aimSec=-1,aimAt=0;
function goSec(n,smooth){var b=$('.pl-body',dlg),sec=$('.pl-sec[data-sec="'+n+'"]',dlg);if(!b||!sec)return;
  b.scrollTo({top:sec.offsetTop,behavior:smooth&&!calm?'smooth':'auto'});
  /* the bar moves on at once, so a second press during the glide counts from the new section */
  if(smooth){aimSec=n-1;aimAt=performance.now();mark(n-1)}}
function spy(force){var b=$('.pl-body',dlg);if(!b||!game)return;
  var secs=$$('.pl-sec',b),y=b.scrollTop+b.clientHeight*.4,cur=0,last=secs.length-1;
  secs.forEach(function(x,i){if(x.offsetTop<=y)cur=i});
  if(b.scrollTop+b.clientHeight>=b.scrollHeight-4)cur=last;
  if(aimSec>=0){if(cur!==aimSec&&performance.now()-aimAt<1100)return;aimSec=-1}
  if(cur===curSec&&!force)return;
  mark(cur,force)}
function mark(cur,force){var b=$('.pl-body',dlg),secs=$$('.pl-sec',b),last=secs.length-1;
  curSec=cur;
  /* a trailer that was started stops when its section is left */
  $$('.m-frame[data-yt]',b).forEach(function(box){if(box._poster&&box.closest('.pl-sec')!==secs[cur]){box.innerHTML=box._poster;box._poster=null}});
  var t=TITLES[game],names=secNames(t),strip=$('.pl-tabs',dlg),next=$('[data-next]',dlg),prev=$('[data-prev]',dlg),end=$('[data-end]',dlg),after=ORDER[ORDER.indexOf(game)+1];
  $$('a',strip).forEach(function(a,i){if(i===cur){a.setAttribute('aria-current','true');
      strip.scrollTo({left:a.offsetLeft-(strip.clientWidth-a.offsetWidth)/2,behavior:calm||force?'auto':'smooth'})}else a.removeAttribute('aria-current')});
  prev.hidden=cur===0;
  if(cur>0){prev.setAttribute('href','#/watch/'+game+'/'+cur);prev.setAttribute('aria-label','Previous: '+names[cur-1])}
  var onEnd=cur===last&&!after,moved=document.activeElement===next||document.activeElement===end;
  next.hidden=onEnd;end.hidden=!onEnd;
  if(cur<last){next.setAttribute('href','#/watch/'+game+'/'+(cur+2));next.textContent='Next: '+names[cur+1]}
  else if(after){next.setAttribute('href','#/title/'+after);next.textContent='Next game: '+TITLES[after].short}
  if(moved)(onEnd?end:next).focus({preventScroll:true});
  history.replaceState({d:depth()},'','#/watch/'+game+'/'+(cur+1));lastHash=location.hash;
}
var spyTick=0;
dlg.addEventListener('scroll',function(){if(!game||spyTick)return;spyTick=requestAnimationFrame(function(){spyTick=0;spy()})},true);
/* clips play only while they are on screen */
var vio='IntersectionObserver' in window?new IntersectionObserver(function(list){list.forEach(function(en){var v=en.target;v._in=en.isIntersecting;
  if(v._in&&motionOn){var p=v.play();if(p&&p.catch)p.catch(function(){})}else v.pause()})},{threshold:.2}):null;
function watchClips(){var vs=$$('video.live',dlg);
  if(vio){vio.disconnect();vs.forEach(function(v){vio.observe(v)})}
  else if(motionOn)vs.forEach(function(v){var p=v.play();if(p&&p.catch)p.catch(function(){})})}

/* ---------- you decide ---------- */
var picks={};try{picks=JSON.parse(sessionStorage.getItem('pan-picks')||'{}')}catch(e){}
function savePicks(){try{sessionStorage.setItem('pan-picks',JSON.stringify(picks))}catch(x){}}
function optRow(c,o,done,pick){var L='ABC'[o];
  if(!done)return '<button class="opt" type="button" data-pick="'+o+'"'+(o===0?' data-autofocus':'')+'><span class="k">'+L+'</span><span>'+esc(c.opts[o])+'</span></button>';
  return '<div class="opt'+(o===c.ship?' shipped':' other')+'"><span class="k">'+L+'</span><span>'+esc(c.opts[o])+'</span><span class="marks">'+(o===pick?'<span class="is">Your pick</span>':'')+(o===c.ship?'<span class="is ship">Shipped</span>':'')+'</span></div>';
}
function viewCall(n){
  var x='<button class="icon close" type="button" data-back aria-label="Close">'+I.close+'</button>';
  if(n==='all'){dlg.className='';dlg.style.setProperty('--acc',TITLES.dcko.acc);dlg.setAttribute('aria-label','You decide: all three answers');
    return x+'<div class="yc"><p class="where">You decide</p><h2>Three DCKO decisions, and what shipped</h2><ol class="all">'+CALLS.map(function(c,i){
      return '<li><h3>'+esc(c.q)+'</h3>'+(picks[i]!=null?'<p class="you">You picked: '+esc(c.opts[picks[i]])+'</p>':'')+'<p><b>Shipped:</b> '+esc(c.opts[c.ship])+'.</p><p>'+esc(c.line)+'</p>'+(c.extra||'')+'</li>'}).join('')+
      '</ol><div class="row"><a class="btn primary" href="#/watch/dcko/2" data-replace data-autofocus>See these rules in motion</a><a class="btn" href="'+RESUME+'" target="_blank" rel="noopener">Résumé</a></div></div>';}
  if(!/^[1-9]\d*$/.test(n))return null;
  n=+n;var c=CALLS[n-1];if(!c)return null;var i=n-1,done=picks[i]!=null,pick=picks[i];
  dlg.className='';dlg.style.setProperty('--acc',TITLES.dcko.acc);dlg.setAttribute('aria-label','Decision '+n+' of '+CALLS.length);
  var h=x+'<div class="yc" data-call="'+i+'"><p class="where">Decision '+n+' of '+CALLS.length+'</p><h2>'+esc(c.q)+'</h2><p class="ctx">'+esc(c.ctx)+'</p>'+
    '<div class="opts">'+c.opts.map(function(_,o){return optRow(c,o,done,pick)}).join('')+'</div>';
  if(done)h+='<div class="reveal"><h3>'+(pick===c.ship?'The team chose this too':'The team went with '+'ABC'[c.ship])+'</h3><p>'+esc(c.line)+'</p>'+(c.extra||'')+'</div>';
  h+='<div class="row">'+(done?(n<CALLS.length?'<a class="btn primary" href="#/call/'+(n+1)+'" data-replace data-autofocus>Next decision</a>':'<a class="btn primary" href="#/call/all" data-replace data-autofocus>See all three together</a>'):'')+
    (n>1?'<a class="btn" href="#/call/'+(n-1)+'" data-replace>Previous</a>':'')+
    (done?'<button class="btn" type="button" data-redo>Choose again</button>':'<a href="#/call/all" data-replace>Skip: read all three answers</a>')+'</div></div>';
  return h;
}

/* ---------- routing: overlays live in the URL so Back always works ---------- */
var legend=$('.legend'),lastHash=null,backing=false,closedByCode=false;
function depth(){return (history.state&&history.state.d)||0}
function home(){history.replaceState({d:0},'',location.pathname+location.search)}
function render(force){
  var hash=location.hash;
  if(!force&&hash===lastHash)return;                 /* popstate and hashchange both fire for one move */
  lastHash=hash;
  var m=hash.match(/^#\/(title|watch|call)\/([\w-]+)(?:\/(\d+))?$/),html=null,id=null,sec=1;
  if(m&&m[1]==='call')html=viewCall(m[2]);
  else if(m&&own(TITLES,m[2])){
    sec=m[1]==='watch'&&m[3]?+m[3]:1;
    if(sec>=1&&sec<=secNames(TITLES[m[2]]).length){
      id=m[2];
      if(game===id&&dlg.open){goSec(sec,true);return}       /* already on this game's page: move within it */
      html=viewGame(id);
    }
  }
  if(html==null){game=null;
    if(hash.indexOf('#/')===0){home();lastHash=location.hash}   /* an address that leads nowhere is cleaned up */
    document.body.appendChild(legend);
    if(dlg.open){closedByCode=true;dlg.close()}
    document.body.classList.remove('sheet-open');dlg.innerHTML='';playHero();return;
  }
  dlg.innerHTML=html;dlg.appendChild(legend);
  if(!dlg.open)dlg.showModal();
  document.body.classList.add('sheet-open');dlg.scrollTop=0;att.pause();
  motionLabels(dlg);
  game=id;curSec=-1;
  if(id){aimSec=-1;goSec(sec,false);spy(true)}
  watchClips();hint();
  /* a game page puts focus on the section it opened at, so Tab carries on from there */
  var f=id?$('.pl-sec[data-sec="'+sec+'"]',dlg):$('[data-autofocus]',dlg);
  (f||$('[data-back]',dlg)).focus({preventScroll:true});
}
function open(hash,replace){
  if(replace)history.replaceState({d:depth()},'',hash);else history.pushState({d:depth()+1},'',hash);
  render();
}
function back(){
  if(location.hash.indexOf('#/')!==0)return false;
  if(backing)return true;                             /* a second press before the first lands does nothing */
  if(depth()>0){backing=true;setTimeout(function(){backing=false},500);history.back()}else{home();render()}
  return true;
}
dlg.addEventListener('cancel',function(e){if(e.cancelable){e.preventDefault();back()}});
dlg.addEventListener('close',function(){if(closedByCode){closedByCode=false;return}back()});
document.addEventListener('click',function(e){
  if(e.target.closest('[data-back]')){back();return}
  var yt=e.target.closest('.m-frame .play');
  if(yt){var box=yt.parentNode;box._poster=box.innerHTML;box.innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/'+box.dataset.yt+'?autoplay=1&rel=0" title="YouTube video player" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';return}
  var hp=e.target.closest('[data-home-pick]');
  if(hp){picks[0]=+hp.dataset.homePick;savePicks();open('#/call/1');return}
  var pk=e.target.closest('[data-pick]');
  if(pk){picks[+pk.closest('[data-call]').dataset.call]=+pk.dataset.pick;savePicks();render(true);return}
  if(e.target.closest('[data-redo]')){delete picks[+e.target.closest('[data-call]').dataset.call];savePicks();render(true);return}
  var a=e.target.closest('a[href^="#/"]');
  if(a&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();open(a.getAttribute('href'),a.hasAttribute('data-replace'))}
});
dlg.addEventListener('click',function(e){if(e.target!==dlg)return;     /* only the dimmed area around the sheet closes it */
  var r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)back()});
addEventListener('popstate',function(){backing=false;render()});
addEventListener('hashchange',function(){render()});

/* ---------- input mode ---------- */
var hintT=0;
function hint(){legend.classList.remove('gone');clearTimeout(hintT);hintT=setTimeout(function(){legend.classList.add('gone')},6000)}
function mode(m){if(root.dataset.input!==m){root.dataset.input=m;if(m==='keys'||m==='pad')hint()}}
addEventListener('pointerdown',function(e){mode(e.pointerType==='touch'?'touch':'mouse')},true);
addEventListener('pointermove',function(e){if(e.pointerType==='mouse'&&(Math.abs(e.movementX)+Math.abs(e.movementY)>2))mode('mouse')},true);

/* ---------- spatial navigation: arrows and D-pad move one shared focus ---------- */
function items(scope,cur){
  /* the fixed top bar is only a target from the top of the page or from inside itself */
  var topOk=scope===document&&(scrollY<120||(cur&&cur.closest&&cur.closest('.top')));
  return $$('a[href],button:not([disabled])',scope).filter(function(e){
    if(e.closest('[data-nonav]')||e.classList.contains('skip')||!e.getClientRects().length)return false;
    if(scope===document&&dlg.contains(e))return false;
    if(scope===document&&!topOk&&e.closest('.top'))return false;
    return true})}
var lastMove=0;
function focusTo(el,vertical){
  el.focus({preventScroll:true});
  /* a held key or stick repeats faster than a smooth scroll finishes, so repeats jump instead of gliding */
  var t=performance.now(),quick=t-lastMove<450;lastMove=t;
  var r=el.getBoundingClientRect(),vh=innerHeight,ok=r.top>=70&&r.bottom<=vh-70;
  el.scrollIntoView({block:ok||!vertical?'nearest':'center',inline:'nearest',behavior:calm||quick?'auto':'smooth'});
}
function move(dir,repeat){
  if(game){
    if(dir==='left'||dir==='right'){var go=$(dir==='left'?'[data-prev]':'[data-next]',dlg);
      if(!repeat&&go&&!go.hidden&&go.getAttribute('href').indexOf('#/watch/'+game+'/')===0)go.click();return true}
    var pb=$('.pl-body',dlg);pb.scrollBy({top:(dir==='down'?1:-1)*Math.round(pb.clientHeight*.22),behavior:calm||repeat?'auto':'smooth'});return true;
  }
  var scope=dlg.open?dlg:document,cur=document.activeElement,list=items(scope,cur);
  if(!list.length)return false;
  if(!cur||cur===document.body||cur===dlg||!list.includes(cur)){
    var first=list.filter(function(e){var r=e.getBoundingClientRect();return r.top>=60&&r.bottom<=innerHeight&&(dlg.open||e.closest('main'))})[0]||list[0];
    focusTo(first,true);return true;
  }
  var r=cur.getBoundingClientRect(),best=null,bs=Infinity,v=dir==='up'||dir==='down';
  list.forEach(function(el){if(el===cur)return;var q=el.getBoundingClientRect(),prim,orth,s;
    if(v){
      if(dir==='down'?q.top<r.bottom-3:q.bottom>r.top+3)return;
      prim=dir==='down'?q.top-r.bottom:r.top-q.bottom;
      orth=Math.max(0,q.left-r.right,r.left-q.right);
      s=prim+orth*2+Math.abs((q.left+q.right)-(r.left+r.right))*.02;
    }else{
      if(dir==='right'?q.left<r.right-3:q.right>r.left+3)return;
      if(Math.min(q.bottom,r.bottom)-Math.max(q.top,r.top)<Math.min(q.height,r.height)*.35)return;
      prim=dir==='right'?q.left-r.right:r.left-q.right;
      s=prim+Math.abs((q.top+q.bottom)-(r.top+r.bottom))*.02;
    }
    if(s<bs){bs=s;best=el}
  });
  if(!best)return false;
  focusTo(best,v);return true;
}
addEventListener('keydown',function(e){
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  if(e.key==='Tab'){mode('keys');return}
  var d={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[e.key];
  if(!d)return;
  var t=e.target;if(t.matches&&t.matches('input,textarea,select,[contenteditable],iframe,video[controls]'))return;
  var idle=!dlg.open&&(document.activeElement===document.body||document.activeElement===$('#main-content'));
  if(idle&&(d==='up'||d==='down'))return;           /* nothing focused: up and down still scroll the page */
  mode('keys');
  if(move(d,e.repeat))e.preventDefault();           /* no target that way: the page scrolls as usual */
});

/* ---------- gamepad ---------- */
var padLoop=false,held=null,nextAt=0,was={};
function poll(t){
  var pads=navigator.getGamepads?navigator.getGamepads():[],p=null;
  for(var i=0;i<pads.length;i++)if(pads[i]&&pads[i].connected){p=pads[i];break}
  if(!p){padLoop=false;return}
  function b(i){return !!(p.buttons[i]&&p.buttons[i].pressed)}
  var ax=p.axes||[],dir=b(12)||ax[1]<-.6?'up':b(13)||ax[1]>.6?'down':b(14)||ax[0]<-.6?'left':b(15)||ax[0]>.6?'right':null;
  if(dir){if(dir!==held){mode('pad');move(dir);nextAt=t+400}else if(t>nextAt){move(dir,true);nextAt=t+150}}
  held=dir;
  function edge(i,fn){var on=b(i);if(on&&!was[i]){mode('pad');fn()}was[i]=on}
  edge(0,function(){var a=document.activeElement,n=game&&$('[data-next]',dlg);
    if(a&&a.matches&&a.matches('a,button'))a.click();else if(n&&!n.hidden)n.click();else if(!game)move('down')});
  edge(1,function(){if(!back())scrollTo({top:0,behavior:calm?'auto':'smooth'})});
  edge(4,function(){var a=$('[data-prev]',dlg);if(a&&!a.hidden)a.click()});
  edge(5,function(){var a=$('[data-next]',dlg);if(a&&!a.hidden)a.click()});
  requestAnimationFrame(poll);
}
addEventListener('gamepadconnected',function(){if(!padLoop){padLoop=true;requestAnimationFrame(poll)}});

render();
})();
