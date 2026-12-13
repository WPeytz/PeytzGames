(function(){
const CARD_DEFS = [
  { id:'water',name:'Water',rune:'Flow.',color:'#55c9ef' },
  { id:'life',name:'Life',rune:'Grow.',color:'#78d18b' },
  { id:'fire',name:'Fire',rune:'Burn.',color:'#ff8062' },
  { id:'machine',name:'Machine',rune:'Build.',color:'#d7a85c' },
  { id:'mind',name:'Mind',rune:'Think.',color:'#c294ef' },
  { id:'magic',name:'Magic',rune:'Change.',color:'#9e91ff' },
  { id:'egg',name:'Egg',rune:'Wait.',color:'#e8d4a4' },
  { id:'meteor',name:'Meteor',rune:'Fall.',color:'#e89459' },
];

function createWorld(){
  return {
    order:[], triggered:new Set(), features:new Set(),
    systems:{
      water:{level:0,type:'none'}, vegetation:{level:0,type:'none'}, heat:{level:0,type:'none'},
      machine:{level:0,type:'none'}, settlement:{level:0,type:'none'}, magic:{level:0,type:'none'},
      creature:{level:0,type:'none'}, cosmic:{level:0,type:'none'},
    },
    terrain:{crater:false,scorched:false,fertileAsh:false,flooded:false},
  };
}

const feature=(world,...ids)=>ids.forEach(id=>world.features.add(id));
const remove=(world,...ids)=>ids.forEach(id=>world.features.delete(id));
const evolve=(world,system,type,amount=1)=>{const target=world.systems[system];target.level=Math.min(4,target.level+amount);target.type=type;};
const has=(world,...cards)=>cards.every(card=>world.order.includes(card));
const before=(world,a,b)=>world.order.indexOf(a)<world.order.indexOf(b);

const BASE_EFFECTS={
  water:{title:'A spring breaks through',description:'Freshwater carves a stream and settles into the island basin.',apply:w=>{evolve(w,'water','river');feature(w,'river');}},
  life:{title:'Hardy life takes root',description:'A stubborn patch of grasses and shrubs claims the bare soil.',apply:w=>{evolve(w,'vegetation','hardy_patch');feature(w,'hardyPlants');}},
  fire:{title:'The ground opens',description:'A geothermal fissure glows beneath cracked volcanic stone.',apply:w=>{evolve(w,'heat','geothermal_vent');feature(w,'geothermal');}},
  machine:{title:'The first workshop',description:'Timber, stone and simple mechanisms become a primitive workshop.',apply:w=>{evolve(w,'machine','primitive_workshop');feature(w,'workshop');}},
  mind:{title:'The first inhabitants',description:'A small band raises tents and a fire, beginning a fragile settlement.',apply:w=>{evolve(w,'settlement','camp');feature(w,'camp');}},
  magic:{title:'Crystal breaks the surface',description:'A physical seam of luminous crystal rises from the island.',apply:w=>{evolve(w,'magic','crystal_outcrop');feature(w,'crystals');}},
  egg:{title:'Something is waiting',description:'A large shell settles into a woven nest, warm with hidden movement.',apply:w=>{evolve(w,'creature','mysterious_egg');feature(w,'eggNest');}},
  meteor:{title:'Impact',description:'Stone and soil erupt outward. A smoking crater remains.',apply:w=>{evolve(w,'cosmic','meteorite');w.terrain.crater=true;feature(w,'crater');}},
};

const interaction=(id,required,priority,title,description,...resolver)=>({
  id,required,priority,title,description,once:true,
  condition:resolver.length>2?resolver.at(-2):null,
  apply:resolver.at(-1),
});
const ordered=(a,b)=>world=>before(world,a,b);

const INTERACTIONS=[
  // Three-system cascades resolve before pairs.
  interaction('water-life-machine',['water','life','machine'],330,'The river works for the living world','A watermill, irrigation channels and cultivated plots grow into one agricultural system.',null,w=>{evolve(w,'water','irrigation_network');evolve(w,'machine','watermill');evolve(w,'vegetation','cultivated');feature(w,'waterwheel','canals','farmland');}),
  interaction('fire-water-machine',['fire','water','machine'],326,'Steam drives the workshop','Heat, flowing water and machinery combine into a working steam engine.',null,w=>{evolve(w,'heat','steam_power');evolve(w,'machine','steam_engine');feature(w,'steamEngine','steam');}),
  interaction('fire-egg-magic',['fire','egg','magic'],324,'A dragon hatches','Crystal energy and geothermal heat awaken the creature inside the shell.',null,w=>{evolve(w,'creature','dragon',2);remove(w,'eggNest');feature(w,'dragon');}),
  interaction('water-egg-life',['water','egg','life'],322,'The shallows teem with life','The egg hatches into an amphibious species and the pond becomes a living nursery.',null,w=>{evolve(w,'creature','amphibious_species');evolve(w,'vegetation','wetland');remove(w,'eggNest');feature(w,'wetland','creature');}),
  interaction('mind-machine-magic',['mind','machine','magic'],320,'Arcane technology','Inhabitants bind crystal energy into machinery and reshape the settlement around it.',null,w=>{evolve(w,'settlement','arcane_city',2);evolve(w,'machine','arcane_engine');evolve(w,'magic','crystal_network');feature(w,'arcaneTower','crystalEngine','roads');}),
  interaction('mind-machine-life',['mind','machine','life'],318,'A working civilization','People organize tools, crops and workshops into an agricultural-industrial village.',null,w=>{evolve(w,'settlement','working_village',2);evolve(w,'vegetation','farmland');feature(w,'settlement','farmland','roads');}),
  interaction('meteor-magic-machine',['meteor','magic','machine'],316,'Star-powered engineering','Machines refine crystal-laced meteor material into an exotic energy core.',null,w=>{evolve(w,'cosmic','star_core');evolve(w,'machine','exotic_engine');feature(w,'starEngine','crystalEngine');}),
  interaction('meteor-life-magic',['meteor','life','magic'],314,'An alien enchanted ecosystem','Meteor material, crystal energy and living tissue merge into strange new growth.',null,w=>{evolve(w,'vegetation','alien_grove',2);evolve(w,'magic','living_crystal');feature(w,'alienGrove','crystals');}),
  interaction('water-mind-machine',['water','mind','machine'],312,'The river is engineered','Inhabitants extend millraces, pumps and canals into a hydro-powered settlement.',null,w=>{evolve(w,'water','engineered_canals');evolve(w,'settlement','hydro_village');feature(w,'canals','pumps','settlement','roads');}),
  interaction('fire-mind-machine',['fire','mind','machine'],310,'The industrial forge','People turn geothermal heat and machinery into a productive foundry.',null,w=>{evolve(w,'machine','industrial_forge');evolve(w,'settlement','forge_town');feature(w,'forge','settlement','roads');}),
  interaction('life-mind-magic',['life','mind','magic'],308,'A druidic civilization','The settlement grows around living crystal groves and treats the island as sacred.',null,w=>{evolve(w,'settlement','druidic_village',2);evolve(w,'vegetation','sacred_grove');feature(w,'druidCircle','settlement','enchantedFlora');}),
  interaction('egg-mind-machine',['egg','mind','machine'],306,'The creature laboratory','Inhabitants build a careful hatchery to study and domesticate the unknown species.',null,w=>{evolve(w,'creature','engineered_species');evolve(w,'machine','hatchery');feature(w,'laboratory','creature');}),
  interaction('water-fire-magic',['water','fire','magic'],304,'Enchanted hot springs','Crystal-lined geothermal pools steam with restorative energy.',null,w=>{evolve(w,'water','enchanted_springs');feature(w,'hotLake','crystals','steam');}),
  interaction('water-life-mind',['water','life','mind'],302,'A river settlement','Inhabitants build among the trees and follow the river with paths and gardens.',null,w=>{evolve(w,'settlement','river_village');feature(w,'settlement','roads','wetland');}),

  // Order-sensitive pairs.
  interaction('water-then-life',['water','life'],220,'A river ecosystem','Trees and reeds grow thickest along the freshwater created earlier.',null,ordered('water','life'),w=>{evolve(w,'water','ecosystem');evolve(w,'vegetation','lush_forest');remove(w,'hardyPlants');feature(w,'lushForest','wetland');}),
  interaction('life-then-water',['water','life'],220,'Roots carry the water','The existing vegetation draws the new stream outward and spreads rapidly.',null,ordered('life','water'),w=>{evolve(w,'water','rooted_streams');evolve(w,'vegetation','rooted_forest');remove(w,'hardyPlants');feature(w,'lushForest','rootChannels');}),
  interaction('water-then-machine',['water','machine'],218,'A waterwheel turns','The new machinery settles beside the existing river and captures its flow.',null,ordered('water','machine'),w=>{evolve(w,'machine','waterwheel');feature(w,'waterwheel');}),
  interaction('machine-then-water',['water','machine'],218,'Pumps redirect the spring','Existing mechanisms channel the arriving water through pipes and cut canals.',null,ordered('machine','water'),w=>{evolve(w,'machine','pumpworks');evolve(w,'water','pumped_canals');feature(w,'pumps','canals');}),
  interaction('life-then-fire',['life','fire'],216,'The forest burns','Flame crosses the existing vegetation, leaving blackened ground and fertile ash.',null,ordered('life','fire'),w=>{w.terrain.scorched=true;w.terrain.fertileAsh=true;evolve(w,'vegetation','ash_regrowth');feature(w,'scorched','ashSprouts');}),
  interaction('fire-then-life',['life','fire'],216,'Life adapts to heat','Hardy red grasses and waxy shrubs thrive around the older geothermal vent.',null,ordered('fire','life'),w=>{evolve(w,'vegetation','ember_flora');feature(w,'emberFlora');}),
  interaction('water-then-fire',['water','fire'],214,'Steam reshapes the banks','The existing freshwater flashes into steam around a new geothermal fissure.',null,ordered('water','fire'),w=>{evolve(w,'heat','steam_vents');feature(w,'steam','geothermal');}),
  interaction('fire-then-water',['water','fire'],214,'A volcanic lake forms','Freshwater floods the old vent and settles into a steaming mineral lake.',null,ordered('fire','water'),w=>{evolve(w,'water','hot_lake');feature(w,'hotLake','steam');}),
  interaction('machine-then-mind',['machine','mind'],212,'An industrial camp','The newcomers gather around the mysterious workshop and learn to operate it.',null,ordered('machine','mind'),w=>{evolve(w,'settlement','industrial_camp');feature(w,'settlement','roads');}),
  interaction('mind-then-machine',['machine','mind'],212,'The camp mechanizes','Existing inhabitants construct a workshop and lay the first deliberate road.',null,ordered('mind','machine'),w=>{evolve(w,'machine','civic_workshop');evolve(w,'settlement','mechanized_camp');feature(w,'workshop','roads');}),
  interaction('magic-then-machine',['magic','machine'],210,'Crystal power is harnessed','Machinery wraps around the older crystal seam and begins drawing energy.',null,ordered('magic','machine'),w=>{evolve(w,'machine','crystal_engine');feature(w,'crystalEngine');}),
  interaction('machine-then-magic',['magic','machine'],210,'A crystal refinery','The existing workshop excavates and processes the newly surfaced material.',null,ordered('machine','magic'),w=>{evolve(w,'machine','crystal_refinery');feature(w,'crystalEngine','mine');}),
  interaction('life-then-magic',['life','magic'],208,'The forest mutates','Existing organisms take on luminous veins and unfamiliar forms.',null,ordered('life','magic'),w=>{evolve(w,'vegetation','magical_forest');feature(w,'enchantedFlora');}),
  interaction('magic-then-life',['life','magic'],208,'An enchanted grove','New life clusters around the older crystals and grows into spiral forms.',null,ordered('magic','life'),w=>{evolve(w,'vegetation','crystal_grove');feature(w,'enchantedFlora','lushForest');}),
  interaction('egg-then-fire',['egg','fire'],206,'A fire creature hatches','Heat cracks the waiting shell and a small fire-blooded creature emerges.',null,ordered('egg','fire'),w=>{evolve(w,'creature','fire_creature');remove(w,'eggNest');feature(w,'creature','geothermal');}),
  interaction('fire-then-egg',['egg','fire'],206,'A geothermal incubator','The new egg nests beside the older vent and draws warmth through the stone.',null,ordered('fire','egg'),w=>{evolve(w,'creature','incubating_fire_egg');feature(w,'heatedNest');}),
  interaction('egg-then-water',['egg','water'],204,'The shell answers the tide','Freshwater reaches the waiting egg and an amphibious hatchling appears.',null,ordered('egg','water'),w=>{evolve(w,'creature','amphibious_hatchling');remove(w,'eggNest');feature(w,'creature','wetland');}),
  interaction('water-then-egg',['egg','water'],204,'A waterline nest','The egg develops within the existing pond reeds and takes on aquatic traits.',null,ordered('water','egg'),w=>{evolve(w,'creature','aquatic_egg');feature(w,'waterNest');}),
  interaction('meteor-then-water',['meteor','water'],202,'A crater lake','The arriving water fills the older impact scar with a deep circular lake.',null,ordered('meteor','water'),w=>{evolve(w,'water','crater_lake');feature(w,'craterLake');}),
  interaction('water-then-meteor',['meteor','water'],202,'The river floods','The impact strikes the existing watershed and sends muddy flood scars outward.',null,ordered('water','meteor'),w=>{w.terrain.flooded=true;evolve(w,'water','flooded_river');feature(w,'floodScars','crater');}),
  interaction('meteor-then-life',['meteor','life'],200,'The crater blooms','Life colonizes the old crater and mutates around fragments of star stone.',null,ordered('meteor','life'),w=>{evolve(w,'vegetation','crater_bloom');feature(w,'craterBloom');}),
  interaction('life-then-meteor',['meteor','life'],200,'The forest falls—and returns','Impact destroys part of the ecosystem, then unusual silver growth pushes through.',null,ordered('life','meteor'),w=>{w.terrain.scorched=true;evolve(w,'vegetation','impact_regrowth');feature(w,'scorched','silverGrove');}),
  interaction('mind-then-magic',['mind','magic'],198,'A culture of crystal','Existing inhabitants study the phenomenon and raise a circle for shared rituals.',null,ordered('mind','magic'),w=>{evolve(w,'settlement','magical_culture');feature(w,'druidCircle','roads');}),
  interaction('magic-then-mind',['mind','magic'],198,'The awakened camp','Older crystal energy accelerates the newcomers’ knowledge and reshapes their homes.',null,ordered('magic','mind'),w=>{evolve(w,'settlement','awakened_village');feature(w,'settlement','arcaneTower');}),
  interaction('machine-meteor',['machine','meteor'],190,'Star metal tools','The workshop cuts the meteor into unusually strong components.',null,null,w=>{evolve(w,'machine','star_metal_workshop');feature(w,'mine','starEngine');}),
  interaction('magic-meteor',['magic','meteor'],188,'A resonant crater','Meteor fragments answer the crystal seam with a low blue glow.',null,null,w=>{evolve(w,'magic','star_crystals');feature(w,'crystalCrater');}),
  interaction('mind-meteor',['mind','meteor'],186,'The sky is studied','The inhabitants raise a small observatory beside the impact site.',null,null,w=>{evolve(w,'settlement','scholarly_camp');feature(w,'observatory','roads');}),
  interaction('mind-egg',['mind','egg'],184,'The egg is protected','Inhabitants build a fenced hatchery and begin watching the shell.',null,null,w=>{evolve(w,'creature','studied_egg');feature(w,'hatchery');}),
];

function playBaseCard(world,card){
  world.order.push(card);
  BASE_EFFECTS[card].apply(world);
  return BASE_EFFECTS[card];
}

function resolveInteractions(world){
  const eligible=INTERACTIONS
    .filter(item=>!world.triggered.has(item.id)&&has(world,...item.required)&&(!item.condition||item.condition(world)))
    .sort((a,b)=>(b.required.length-a.required.length)||(b.priority-a.priority));
  // Reserve the most specific result first, then let precursor pair upgrades
  // build toward it so the final semantic type remains the cascade outcome.
  for(const item of [...eligible].reverse()){item.apply(world);world.triggered.add(item.id);}
  return eligible;
}

window.WorldforgeInteractions={CARD_DEFS,INTERACTIONS,createWorld,has,before,playBaseCard,resolveInteractions};
})();
