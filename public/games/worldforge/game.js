const {CARD_DEFS,INTERACTIONS,createWorld,has,before,playBaseCard,resolveInteractions}=window.WorldforgeInteractions;

const CARD_MARKS={
  water:'<svg viewBox="0 0 24 24"><path d="M4 9c3.2-3 5.5-3 8.2 0s5 3 7.8 0"/><path d="M4 15c3.2-3 5.5-3 8.2 0s5 3 7.8 0"/></svg>',
  life:'<svg viewBox="0 0 24 24"><path d="M12 20V8"/><path d="M12 12C7 12 5 9 5 5c4.5 0 7 2.2 7 7Z"/><path d="M12 16c5 0 7-3 7-7-4.5 0-7 2.2-7 7Z"/></svg>',
  fire:'<svg viewBox="0 0 24 24"><path d="M13 3c1 5-4 5-3 10 1-2 3-3 5-4 3 4 2 11-3 12-5 0-8-6-4-10 0 3 2 4 2 4"/></svg>',
  machine:'<svg viewBox="0 0 24 24"><path d="M4 12 8 8l4 4-4 4-4-4Z"/><path d="m12 8 4-4 4 4-4 4-4-4Z"/><path d="m12 16 4-4 4 4-4 4-4-4Z"/></svg>',
  mind:'<svg viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="8" ry="5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 4V2M12 22v-2"/></svg>',
  magic:'<svg viewBox="0 0 24 24"><path d="M12 2c0 7-3 10-10 10 7 0 10 3 10 10 0-7 3-10 10-10-7 0-10-3-10-10Z"/></svg>',
  egg:'<svg viewBox="0 0 24 24"><path d="M12 3c-4 0-7 7-7 12a7 7 0 0 0 14 0c0-5-3-12-7-12Z"/><path d="M9 13c2-2 4-2 6 0"/></svg>',
  meteor:'<svg viewBox="0 0 24 24"><circle cx="15" cy="15" r="5"/><path d="m11 11-8-8m10 6L8 2m1 11-7-5"/></svg>'
};

const cardsEl=document.querySelector('#cards');
const worldEl=document.querySelector('#world');
const eventCard=document.querySelector('#event-card');
const eventLabel=document.querySelector('#event-label');
const eventCopy=document.querySelector('#event-copy');
const turnDots=document.querySelector('#turn-dots');
const turnCount=document.querySelector('#turn-count');
const toast=document.querySelector('#discovery-toast');
const toastName=document.querySelector('#toast-name');
let world=createWorld();
let busy=false;

function loadSavedDiscoveries(){
  try{
    const saved=JSON.parse(localStorage.getItem('worldforge-discoveries-v2')||'[]');
    return new Set(Array.isArray(saved)?saved:[]);
  }catch{return new Set();}
}

function saveDiscoveries(){
  try{localStorage.setItem('worldforge-discoveries-v2',JSON.stringify([...savedDiscoveries]));}catch{}
}

let savedDiscoveries=loadSavedDiscoveries();

function renderCards(){
  cardsEl.innerHTML=CARD_DEFS.map(card=>`<button class="card" type="button" data-card="${card.id}" style="--card:${card.color}" aria-label="Play ${card.name}"><span class="card-mark">${CARD_MARKS[card.id]}</span><b class="card-name">${card.name}</b><span class="card-rune">${card.rune}</span></button>`).join('');
  cardsEl.querySelectorAll('.card').forEach(card=>card.addEventListener('click',()=>playCard(card.dataset.card,card)));
  turnDots.innerHTML=CARD_DEFS.map(()=>'<i class="turn-dot"></i>').join('');
}

function baseStage(){
  const transformedMachines=['steam_engine','industrial_forge','arcane_engine','exotic_engine','star_metal_workshop'];
  if(world.terrain.scorched)return has(world,'water')?'water':'empty';
  if(transformedMachines.includes(world.systems.machine.type))return has(world,'water','life')?'life':has(world,'water')?'water':'empty';
  if(has(world,'water','life','machine')&&before(world,'water','life')&&before(world,'life','machine'))return 'machine';
  if(has(world,'water','life'))return 'life';
  if(has(world,'water'))return 'water';
  return 'empty';
}

function renderWorld(){
  const stage=baseStage();
  const changed=worldEl.dataset.stage!==stage;
  worldEl.dataset.stage=stage;
  window.WorldforgeScene.update(world);
  if(changed){worldEl.classList.remove('changing');void worldEl.offsetWidth;worldEl.classList.add('changing');setTimeout(()=>worldEl.classList.remove('changing'),1200);}
  worldEl.setAttribute('aria-label',`${stage} miniature island with ${[...world.features].join(', ')||'undeveloped terrain'}`);
}

function showEvent(title,description){
  eventLabel.textContent=title.toUpperCase();eventCopy.textContent=description;eventCard.classList.remove('flash');void eventCard.offsetWidth;eventCard.classList.add('flash');
}

function discover(items){
  for(const item of items){
    if(savedDiscoveries.has(item.id))continue;
    savedDiscoveries.add(item.id);toastName.textContent=item.title;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2100);
  }
  saveDiscoveries();renderDiscoveryArchive();
}

async function playCard(id,button){
  if(busy||world.order.includes(id))return;
  busy=true;button.classList.add('playing');cardsEl.querySelectorAll('.card').forEach(card=>card.disabled=true);
  const previousCount=world.order.length;
  const base=playBaseCard(world,id);showEvent(base.title,base.description);renderWorld();
  await wait(640);
  const reactions=resolveInteractions(world);
  if(previousCount>0&&!reactions.length){world.features.add(`contact-${world.order.length}`);reactions.push({id:`contact-${world.order.length}`,title:'Systems touch',description:'The new force settles beside what came before, leaving a visible path between them.'});}
  if(reactions.length){renderWorld();discover(reactions.filter(item=>INTERACTIONS.some(rule=>rule.id===item.id)));const primary=reactions[0];showEvent(primary.title,'');}
  [...turnDots.children].forEach((dot,index)=>dot.classList.toggle('filled',index<world.order.length));turnCount.textContent=`${world.order.length} / 8`;
  await wait(850);cardsEl.querySelectorAll('.card').forEach(card=>card.disabled=world.order.includes(card.dataset.card));busy=false;
  if(world.order.length===8)setTimeout(showEnding,1900);
}

function determineEnding(){
  const s=world.systems;
  if(s.creature.type==='dragon')return ['Dragon Empire','A fire-blooded creature becomes the living center of a crystal-powered realm.'];
  if(world.order[0]==='egg'&&(s.vegetation.type.includes('alien')||s.vegetation.type.includes('magical')))return ['Transformed Biosphere','A mysterious beginning grew into a world whose living systems follow unfamiliar rules.'];
  if(s.settlement.type==='arcane_city'||s.machine.type==='arcane_engine')return ['Arcane Technocracy','Crystal knowledge and engineered systems become impossible to separate.'];
  if(s.machine.type==='exotic_engine'||s.cosmic.type==='star_core')return ['Star Engine Civilization','Meteor material powers a society already looking beyond the horizon.'];
  if(world.terrain.scorched&&s.vegetation.level<2)return ['Ashen World','Impact and fire leave a harsh island where survival itself is an achievement.'];
  if(s.settlement.level>=3&&s.vegetation.level>=3)return ['Gaia Civilization','Settlement, cultivated life and technology find a durable balance.'];
  if(s.water.level>=3&&s.settlement.level>=2)return ['River Kingdom','Canals, mills and waterside homes bind the island into one living system.'];
  if(s.vegetation.type.includes('alien')||s.vegetation.type.includes('magical'))return ['Transformed Biosphere','Life no longer follows ordinary rules, and the island thrives because of it.'];
  return ['The Unfinished Wonder','Every force left a mark. The result is strange, viable, and unlike the world before it.'];
}

function showEnding(){
  const [name,description]=determineEnding();document.querySelector('#ending-name').textContent=name;document.querySelector('#ending-description').textContent=description;
  const found=[...world.triggered].slice(-6).map(id=>INTERACTIONS.find(item=>item.id===id)?.title).filter(Boolean);
  document.querySelector('#ending-discoveries').innerHTML=(found.length?found:['A singular world']).map(label=>`<span>${label}</span>`).join('');
  document.querySelector('#ending-order').innerHTML=world.order.map(id=>`<span>${CARD_DEFS.find(card=>card.id===id).name}</span>`).join('<b>›</b>');document.querySelector('#ending-dialog').show();
}

function renderDiscoveryArchive(){
  document.querySelector('#discovery-count').textContent=savedDiscoveries.size;
  document.querySelector('#discovery-grid').innerHTML=INTERACTIONS.map(item=>`<div class="discovery-item ${savedDiscoveries.has(item.id)?'':'locked'}"><i aria-hidden="true"></i><div><b>${savedDiscoveries.has(item.id)?item.title:'Undiscovered'}</b><small>${savedDiscoveries.has(item.id)?'Recorded in the archive':'Try another order'}</small></div></div>`).join('');
}

function reset(){world=createWorld();busy=false;document.querySelector('#ending-dialog').close();showEvent('The world is quiet','Choose a power. Every choice will change the island.');renderCards();renderWorld();turnCount.textContent='0 / 8';}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
document.querySelector('#discoveries-button').addEventListener('click',()=>document.querySelector('#discovery-dialog').showModal());
document.querySelector('#close-discoveries').addEventListener('click',()=>document.querySelector('#discovery-dialog').close());
document.querySelector('#play-again').addEventListener('click',reset);
document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('click',event=>{if(event.target===dialog&&dialog.id!=='ending-dialog')dialog.close()}));
const reportHeight=()=>window.parent.postMessage({type:'embed:height',height:document.documentElement.scrollHeight},'*');new ResizeObserver(reportHeight).observe(document.body);window.addEventListener('load',reportHeight);
renderCards();renderDiscoveryArchive();renderWorld();
