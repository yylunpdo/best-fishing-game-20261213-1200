// Golden Hour Reel data: 24 species, 3 spots, 4 times of day, baits, gear, quests.
// Every fish is drawn from its palette + pattern, so a species looks like itself.

export const RARITIES = [
  { id: 'common',    label: 'Common',    color: '#b8c7d9', stars: 1 },
  { id: 'uncommon',  label: 'Uncommon',  color: '#7fe3a8', stars: 2 },
  { id: 'rare',      label: 'Rare',      color: '#57c8ff', stars: 3 },
  { id: 'epic',      label: 'Epic',      color: '#c792ff', stars: 4 },
  { id: 'legendary', label: 'Legendary', color: '#ffd34d', stars: 5 },
];
export const rarityOf = (id) => RARITIES.find((r) => r.id === id) || RARITIES[0];

// spot: 0 Dawn Reef, 1 Mangrove Shade, 2 Moonlit Deep. time: 0 dawn 1 noon 2 dusk 3 night (best hour).
// body/belly/fin colours, pattern: stripes|spots|bands|plain|glow, kg range, base coins, fight 1..10.
export const SPECIES = [
  { id:'sardine',   name:'Silver Sardine',    rarity:'common',    spot:0, time:1, body:'#c9d6e2', belly:'#f4f8fb', fin:'#8fa9bd', pattern:'plain',   kg:[0.1,0.5],  coins:4,   fight:1 },
  { id:'mackerel',  name:'Tiger Mackerel',    rarity:'common',    spot:0, time:0, body:'#3f9db8', belly:'#e8f6f2', fin:'#1d6f8c', pattern:'stripes', kg:[0.4,1.6],  coins:9,   fight:2 },
  { id:'snapper',   name:'Ember Snapper',     rarity:'uncommon',  spot:0, time:2, body:'#ff7a4d', belly:'#ffd9b0', fin:'#d94f2a', pattern:'bands',   kg:[0.8,3.2],  coins:18,  fight:3 },
  { id:'grouper',   name:'Coral Grouper',     rarity:'uncommon',  spot:0, time:1, body:'#b5526e', belly:'#f2c4ce', fin:'#7e3350', pattern:'spots',   kg:[1.5,6.0],  coins:26,  fight:4 },
  { id:'parrot',    name:'Parrot Wrasse',     rarity:'rare',      spot:0, time:1, body:'#27c2a5', belly:'#b8ffe9', fin:'#ff5fa2', pattern:'bands',   kg:[0.6,2.4],  coins:44,  fight:3 },
  { id:'tuna',      name:'Comet Tuna',        rarity:'rare',      spot:0, time:0, body:'#2b6fd6', belly:'#dcefff', fin:'#123f7d', pattern:'stripes', kg:[4,14],     coins:68,  fight:6 },
  { id:'marlin',    name:'Aurora Marlin',     rarity:'legendary', spot:0, time:2, body:'#7a4fd0', belly:'#ffe9a8', fin:'#ffd34d', pattern:'glow',    kg:[18,42],    coins:320, fight:10 },
  { id:'sunfish',   name:'Golden Sunfish',    rarity:'epic',      spot:0, time:2, body:'#f2b63c', belly:'#fff0c2', fin:'#d98a1f', pattern:'spots',   kg:[6,20],     coins:140, fight:5 },
  { id:'perch',     name:'Mangrove Perch',    rarity:'common',    spot:1, time:1, body:'#8fae4e', belly:'#eef3c8', fin:'#5d7a2e', pattern:'bands',   kg:[0.3,1.4],  coins:7,   fight:2 },
  { id:'catfish',   name:'Whisker Catfish',   rarity:'common',    spot:1, time:3, body:'#5b6b7a', belly:'#c8d2da', fin:'#39434e', pattern:'plain',   kg:[0.8,4.5],  coins:12,  fight:3 },
  { id:'archer',    name:'Archerfish Ace',    rarity:'uncommon',  spot:1, time:0, body:'#d9c26a', belly:'#fff6d8', fin:'#8a6d2f', pattern:'bands',   kg:[0.2,0.9],  coins:22,  fight:2 },
  { id:'barramundi',name:'Barra Baron',       rarity:'rare',      spot:1, time:2, body:'#9db8c4', belly:'#ffffff', fin:'#5f7f8f', pattern:'plain',   kg:[3,11],     coins:62,  fight:6 },
  { id:'mudskip',   name:'Mudskipper King',   rarity:'uncommon',  spot:1, time:1, body:'#a9743f', belly:'#ecd3ac', fin:'#6e4a22', pattern:'spots',   kg:[0.1,0.6],  coins:20,  fight:1 },
  { id:'snakehead', name:'Jade Snakehead',    rarity:'epic',      spot:1, time:3, body:'#1f8a5b', belly:'#c9f2d8', fin:'#0d5c3a', pattern:'stripes', kg:[2,8],      coins:118, fight:7 },
  { id:'arowana',   name:'Scarlet Arowana',   rarity:'legendary', spot:1, time:0, body:'#e83a3a', belly:'#ffd9a0', fin:'#ffb03a', pattern:'glow',    kg:[1.5,5],    coins:300, fight:8 },
  { id:'tilapia',   name:'Dusk Tilapia',      rarity:'common',    spot:1, time:2, body:'#7a8fa8', belly:'#e2ebf2', fin:'#4a5f78', pattern:'stripes', kg:[0.3,1.8],  coins:8,   fight:2 },
  { id:'lantern',   name:'Lanternfish',       rarity:'common',    spot:2, time:3, body:'#33415e', belly:'#9fd8ff', fin:'#1c2740', pattern:'glow',    kg:[0.1,0.4],  coins:10,  fight:1 },
  { id:'squid',     name:'Violet Squid',      rarity:'uncommon',  spot:2, time:3, body:'#9a5fd0', belly:'#e6d4ff', fin:'#6a3fa0', pattern:'spots',   kg:[0.5,2.5],  coins:28,  fight:3 },
  { id:'angler',    name:'Abyss Angler',      rarity:'rare',      spot:2, time:3, body:'#26304a', belly:'#5a6b8f', fin:'#121a2c', pattern:'glow',    kg:[1,6],      coins:74,  fight:5 },
  { id:'oarfish',   name:'Ribbon Oarfish',    rarity:'epic',      spot:2, time:0, body:'#e8eef4', belly:'#ffffff', fin:'#ff5f6e', pattern:'bands',   kg:[8,26],     coins:165, fight:6 },
  { id:'coelacanth',name:'Moon Coelacanth',   rarity:'legendary', spot:2, time:3, body:'#3a5a8c', belly:'#bcd6f2', fin:'#223c63', pattern:'spots',   kg:[12,34],    coins:360, fight:9 },
  { id:'jelly',     name:'Prism Jellyfish',   rarity:'rare',      spot:2, time:2, body:'#ff9ad5', belly:'#ffe3f4', fin:'#c95fa8', pattern:'glow',    kg:[0.4,2.0],  coins:58,  fight:2 },
  { id:'hammer',    name:'Hammerhead Pup',    rarity:'epic',      spot:2, time:1, body:'#6b7f92', belly:'#eef4f8', fin:'#42536a', pattern:'plain',   kg:[5,16],     coins:132, fight:8 },
  { id:'koi',       name:'Starfall Koi',      rarity:'legendary', spot:2, time:2, body:'#fff4e0', belly:'#ffffff', fin:'#ff7a3c', pattern:'glow',    kg:[1,4],      coins:340, fight:7 },
];

export const SPOTS = [
  { id:'reef', name:'Dawn Reef',     unlock:0,  blurb:'Coral shallows, tuna runs at first light', sky:['#ff9e5e','#ffd98a','#7fd4e8'], sea:['#1b8fb8','#0b5d84','#073d5e'], sun:'#fff3b0' },
  { id:'mangrove', name:'Mangrove Shade', unlock:5, blurb:'Roots, shade and ambush hunters',      sky:['#a8e6b0','#e8f7c8','#8fd8c8'], sea:['#2e9e7a','#17705a','#0a4a3e'], sun:'#fffbe0' },
  { id:'deep', name:'Moonlit Deep',  unlock:12, blurb:'Lanterns in the dark, giants below',       sky:['#1b2a5e','#3a4a8c','#7a6ab8'], sea:['#1d3a7a','#12275e','#081638'], sun:'#f4f0ff' },
];

export const TIMES = [
  { id:'dawn',  label:'Dawn 05:40',  icon:'🌅' },
  { id:'noon',  label:'Noon 12:10',  icon:'☀️' },
  { id:'dusk',  label:'Dusk 18:20',  icon:'🌇' },
  { id:'night', label:'Night 22:05', icon:'🌙' },
];

export const BAITS = [
  { id:'worm',    name:'Earthworm',     icon:'🪱', price:0,  bite:1.0, rare:0,    blurb:'Free, honest, wiggly' },
  { id:'shrimp',  name:'Glow Shrimp',   icon:'🦐', price:6,  bite:1.35, rare:0.6, blurb:'Bites come faster' },
  { id:'squidbait',name:'Squid Strip',  icon:'🦑', price:14, bite:1.15, rare:1.4, blurb:'Big fish notice it' },
  { id:'goldlure',name:'Golden Lure',   icon:'✨', price:30, bite:1.5,  rare:2.4, blurb:'Legendaries circle it' },
];

// Gear tiers: each level changes the fight you can feel, not just a number.
export const GEAR = {
  rod:  { label:'Rod',  icon:'🎣', tiers:['Bamboo Pole','Carbon Rod','Reef Pro','Aurora Rod','Dragonscale Rod'],
          prices:[0,60,150,340,720], effect:'wider hook window, steadier tension' },
  reel: { label:'Reel', icon:'🌀', tiers:['Hand Reel','Smooth Reel','Turbo Reel','Storm Reel','Tide Engine'],
          prices:[0,55,140,320,680], effect:'reel faster, fish tire sooner' },
  line: { label:'Line', icon:'🧵', tiers:['Twine','Mono Line','Braided Line','Titan Line','Starweave Line'],
          prices:[0,45,120,280,600], effect:'survives red tension longer' },
};

export const QUESTS = [
  { id:'q1', text:'Land 3 fish today',        goal:3,  reward:25,  kind:'catches' },
  { id:'q2', text:'Hook 2 PERFECT bites',     goal:2,  reward:40,  kind:'perfects' },
  { id:'q3', text:'Land a Rare or better',    goal:1,  reward:60,  kind:'rareplus' },
  { id:'q4', text:'Fill 8 log species',       goal:8,  reward:90,  kind:'species' },
  { id:'q5', text:'Earn 400 coins of fish',   goal:400,reward:120, kind:'earned' },
  { id:'q6', text:'Land a Legendary',         goal:1,  reward:250, kind:'legendary' },
];

export const WEATHERS = [
  { id:'calm', label:'Calm glass', icon:'🪞', bite:1.0 },
  { id:'breeze', label:'Sea breeze', icon:'🍃', bite:1.15 },
  { id:'rain', label:'Warm rain', icon:'🌧️', bite:1.3 },
  { id:'sparkle', label:'Plankton sparkle', icon:'✨', bite:1.45 },
];
