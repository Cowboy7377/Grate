import { BiomeId, CampStationId, HuntingContract, ReserveId, SpeciesId } from '../types/game';

export interface NpcTopic {
  id: string;
  label: string;
  reply: string;
}

export interface ShopNpcProfile {
  station: CampStationId;
  npcName: string;
  npcRole: string;
  shopTitle: string;
  accessKind: 'closed' | 'outside';
  greeting: string;
  serviceButtonLabel: string;
  topics: NpcTopic[];
}

export const SHOP_ACCESS_KIND: Record<CampStationId, 'closed' | 'outside'> = {
  house: 'closed',
  gunsmith: 'closed',
  taxidermist: 'closed',
  realestate: 'closed',
  trader: 'closed',
  butcher: 'outside',
  vehicle: 'outside',
  dock: 'outside',
};

export const YUKON_SHOP_ACCESS_KIND: Record<CampStationId, 'closed' | 'outside'> = {
  house: 'closed',
  butcher: 'closed',
  gunsmith: 'outside',
  taxidermist: 'closed',
  realestate: 'closed',
  trader: 'closed',
  vehicle: 'outside',
  dock: 'outside',
};

export function getShopAccessKind(
  station: CampStationId,
  reserveId: ReserveId = 'timberline'
): 'closed' | 'outside' {
  return reserveId === 'glacier_basin' ? YUKON_SHOP_ACCESS_KIND[station] : SHOP_ACCESS_KIND[station];
}

export const YUKON_NPC_PROFILES: Record<Exclude<CampStationId, 'house'>, ShopNpcProfile> = {
  butcher: {
    station: 'butcher',
    npcName: 'Sven Halvorsen',
    npcRole: 'Ice-House Camp Butcher',
    shopTitle: 'Ice-House Butcher & Cold-Smoke Hall',
    accessKind: 'closed',
    greeting:
      'Step inside out of the blowing snow! Haul fresh Yukon Moose, Muskox, Fox, and Geese right to my indoor frost counter — I pay top Yukon Nuggets by weight and rarity.',
    serviceButtonLabel: 'Open Ice-House Counter',
    topics: [
      {
        id: 'currency',
        label: 'Why Yukon Nuggets instead of Coins?',
        reply:
          'Every camp up on the Yukon Divide settles accounts strictly in Yukon Nuggets. Timberline Dawn Coins stay down south — bring me fresh Arctic carcasses to build your Klondike purse.',
      },
      {
        id: 'hauling',
        label: 'Hauling Giant Moose & Muskox',
        reply:
          'Heavy bulls weigh twice a mountain goat. Upgrade to a Polar Tracked Quad, Klondike Snowcat, or 8x8 Tundra Hauler to bring multiple big quarters back before dark.',
      },
    ],
  },
  gunsmith: {
    station: 'gunsmith',
    npcName: 'Magnus Lindqvist',
    npcRole: 'Cold-Bore Armorer',
    shopTitle: 'Klondike Open-Air Coal Forge',
    accessKind: 'outside',
    greeting:
      'Pull right up to my outdoor coal forge! Warm-weather Timberline guns lose pressure and cycle stiff at minus twenty-five. Pick up dry-lubed Yukon Arctic steel and Cryo optics here.',
    serviceButtonLabel: 'Browse Arctic Armory',
    topics: [
      {
        id: 'cold_bore',
        label: 'Why are my Timberline rifles weaker here?',
        reply:
          'Standard oil gums up the firing pin and cold powder loses 38% punch in Arctic winds. My Klondike .30-06, Kluane .338, and .45-70 Guide rifles are cryogenically tuned for zero loss.',
      },
      {
        id: 'polar_optics',
        label: 'Nitrogen-purged Cryo optics',
        reply:
          'Pick up the 3-9x Cryo Stalker or 6-24x Glacier Summit Glass so frosted breath and snow squalls never blur your crosshairs on Stone\'s Sheep.',
      },
    ],
  },
  taxidermist: {
    station: 'taxidermist',
    npcName: 'Astrid Holm',
    npcRole: 'Permafrost Preservationist',
    shopTitle: 'Permafrost Preservation Hall',
    accessKind: 'closed',
    greeting:
      'Out of the blowing spindrift! Every trophy in Yukon stays cured in salt casks inside our timber gallery — Polar Bears, Giant Moose, Stone\'s Rams, and vivid King Eiders.',
    serviceButtonLabel: 'Commission Yukon Mount',
    topics: [
      {
        id: 'trophies',
        label: 'Which species mount on pedestals vs walls?',
        reply:
          'Willow Ptarmigan, Spruce Grouse, King Eider, Snow Goose, and Arctic Fox mount on wall plaques; Giant Moose, Tundra Muskox, Polar Bear, Stone\'s Sheep, Lynx, and Wolverine stand on basalt pedestals.',
      },
      {
        id: 'separate',
        label: 'Are my Timberline mounts stored here?',
        reply:
          'Your southern mounts remain in Timberline Reserve. Build your new Nordic A-Frame, Clerestory Hall, and Glacier Basalt Manor here to curate a separate Arctic hall.',
      },
    ],
  },
  realestate: {
    station: 'realestate',
    npcName: 'Gideon Frost',
    npcRole: 'Yukon Survey & Assay Agent',
    shopTitle: 'Yukon Survey & Assay Hall',
    accessKind: 'closed',
    greeting:
      'Pull up a stool by the potbelly stove. Trade your Yukon Nuggets to replace that geodesic expedition dome with a Nordic A-Frame, Klondike Hall, or Glacier Basalt Manor.',
    serviceButtonLabel: 'Inspect Arctic Blueprints',
    topics: [
      {
        id: 'shelters',
        label: 'What changes as I upgrade my Yukon lodge?',
        reply:
          'Tier 2 raises a steep slate Nordic A-Frame with your Reloading & Optics Bench, Tier 3 adds a Clerestory Hall & Tracker Table, and Tier 4 unlocks daily Yukon Nugget Estate Patronage.',
      },
    ],
  },
  vehicle: {
    station: 'vehicle',
    npcName: 'Mechanic Torben',
    npcRole: 'Tracked Fleet Outfitter',
    shopTitle: 'Subarctic Tracked Outpost Depot',
    accessKind: 'outside',
    greeting:
      'Studded treads and antifreeze ready! Southern Timberline quads stay south — deploy a Polar Tracked Quad, Klondike Snowcat, or 8x8 Tundra Hauler built for snowdrifts and rope bridges.',
    serviceButtonLabel: 'Inspect Tracked Fleet',
    topics: [
      {
        id: 'bridges',
        label: 'Crossing glacial island channels',
        reply:
          'Every tracked rig here mounts a free Arctic Ribbed Kayak overhead, and our Black Spruce Island Depot links straight across the frozen channel via a timber suspension bridge.',
      },
    ],
  },
  trader: {
    station: 'trader',
    npcName: 'Kallik Stone',
    npcRole: 'Northern Trapper & Caller',
    shopTitle: 'Domed Caribou-Hide Winter Lodge',
    accessKind: 'closed',
    greeting:
      'Step under the caribou skins beside the stone ember pit. I carve willow whistles and birch moose paddles tuned strictly to Yukon Divide wildlife — barter Yukon game or Nuggets.',
    serviceButtonLabel: 'Barter & Buy Yukon Calls',
    topics: [
      {
        id: 'calls',
        label: 'How northern species calls differ',
        reply:
          'You cannot call a Muskox or Polar Bear with Rockies deer reeds. Watch my 3-minute rotating trade counter for Moose, Wolverine, Lynx, Ptarmigan, and Snow Goose reeds.',
      },
    ],
  },
  dock: {
    station: 'dock',
    npcName: 'Skipper Olaus',
    npcRole: 'Icebreaker Harbor Master',
    shopTitle: 'Glacial Icebreaker Harbor',
    accessKind: 'outside',
    greeting:
      'The glacial main channel never freezes solid! Grab a free Arctic Ribbed Kayak from the timber pilings or rent my twin-fan Glacier Aluminum Skiff for heavy river runs.',
    serviceButtonLabel: 'Open Harbor Services',
    topics: [
      {
        id: 'skiff',
        label: 'Glacier Jet-Sled vs Arctic Kayak',
        reply:
          'Ribbed Arctic Kayaks paddle free anytime and strap cleanly onto Yukon Snowcats; the welded Jet-Sled Aluminum Skiff blasts upstream at over 33 m/s with 14 cargo units.',
      },
    ],
  },
};

export function getShopNpcProfile(
  station: Exclude<CampStationId, 'house'>,
  reserveId: ReserveId = 'timberline'
): ShopNpcProfile {
  if (reserveId === 'glacier_basin') {
    return YUKON_NPC_PROFILES[station];
  }
  return SHOP_NPC_PROFILES[station];
}

export const SHOP_NPC_PROFILES: Record<Exclude<CampStationId, 'house'>, ShopNpcProfile> = {
  butcher: {
    station: 'butcher',
    npcName: 'Marcus Vance',
    npcRole: 'Master Camp Butcher',
    shopTitle: 'Timberline Butcher Pavilion',
    accessKind: 'outside',
    greeting:
      'Keep your blade clean and your game cool! Bring fresh carcasses right up to the chopping block — I pay top coin by weight, prime antlers, and biome rarity.',
    serviceButtonLabel: 'Open Butcher Counter',
    topics: [
      {
        id: 'pricing',
        label: 'How are payouts calculated?',
        reply:
          'Bulls and stags bring 15% more than females, and high-altitude Rocky Mountain quarry pays 25% over forest meat. Clean vital hits keep weight intact without spoiling.',
      },
      {
        id: 'transport',
        label: 'Hauling big game efficiently',
        reply:
          'You can sling one big carcass and five small critters by hand, or load a full rack into an ATV, 6x6 UTV, or Cedar Canoe. Drop excess on the ground and grab them off your map later.',
      },
      {
        id: 'contracts',
        label: 'Any work on the bounty ledger?',
        reply:
          'Check the writing desk inside your lodge! There are always frontier harvest contracts posted there that pay extra coins on top of what I give you at the block.',
      },
    ],
  },
  gunsmith: {
    station: 'gunsmith',
    npcName: 'Silas Thorne',
    npcRole: 'Armorer & Gunsmith',
    shopTitle: 'Thorne Frontier Armory',
    accessKind: 'closed',
    greeting:
      'Step inside out of the timber chill. Every action on these racks is hand-lapped over coal fire — rifles for ridge shots, scatterguns for wings, and blades for close brush.',
    serviceButtonLabel: 'Browse Armory & Optics',
    topics: [
      {
        id: 'calibers',
        label: 'Matching rifle caliber to game',
        reply:
          'The Frontier .243 handles whitetail and pronghorn cleanly, while the Apex .300 and .375 Express anchor elk and bison at 250 meters. Shotguns excel on turkey, ducks, and flushing birds.',
      },
      {
        id: 'wind',
        label: 'Compensating for mountain wind',
        reply:
          'Watch the upper compass banner for wind speed and drift angle. At 200 meters in a 5 m/s crosswind, lead slightly upwind or step up to a variable 12x or 16x optic.',
      },
      {
        id: 'melee',
        label: 'Defending against predators',
        reply:
          'Grizzlies, wolves, and mountain cougars will rush if wounded at close range. A hunting dagger or cavalry saber stays silent — zero muzzle report to spook nearby herds.',
      },
    ],
  },
  taxidermist: {
    station: 'taxidermist',
    npcName: 'Eleanor Rook',
    npcRole: 'Master Taxidermist',
    shopTitle: 'Rook Preservation Studio',
    accessKind: 'closed',
    greeting:
      'Welcome into the gallery — I keep every specimen sheltered indoors away from camp weather. Hand over a fresh harvest and I will cure, sculpt, and brass-tag it for your lodge.',
    serviceButtonLabel: 'Commission Trophy Mount',
    topics: [
      {
        id: 'process',
        label: 'How trophy mounting works',
        reply:
          'Drop a carried carcass at my workbench to start curing. Small birds and hares mount on cedar wall plaques, while big stags, sheep, bears, and bison stand on oak floor pedestals.',
      },
      {
        id: 'capacity',
        label: 'Expanding trophy display space',
        reply:
          'A canvas tent only holds one plaque and one pedestal. Speak with Harlan down at the Land Office to build a full Cedar Lodge or Grand Trophy Estate with eighteen mount slots.',
      },
      {
        id: 'rare_ducks',
        label: 'Rare creek waterfowl varieties',
        reply:
          'Keep an eye on Timberline Creek for Mandarin, Wood Duck, Pintail, Harlequin, and Canvasback drakes. Their iridescent plumage looks striking in a cabin trophy row.',
      },
    ],
  },
  realestate: {
    station: 'realestate',
    npcName: 'Harlan Mercer',
    npcRole: 'Timberline Land Agent',
    shopTitle: 'Mercer Land & Survey Office',
    accessKind: 'closed',
    greeting:
      'Good timing, hunter — blueprints are unrolled on the drafting table. Whenever your coin purse grows, we can raise timber walls and expand your hearth and trophy hall.',
    serviceButtonLabel: 'View Lodge Blueprints',
    topics: [
      {
        id: 'upgrades',
        label: 'What changes as I upgrade my house?',
        reply:
          'Each tier swaps your shelter on Base Camp and unlocks a spacious custom interior with stone fireplaces, larger gear chests, gun racks, and far more wall and floor trophy slots.',
      },
      {
        id: 'desk',
        label: 'Using the writing desk at home',
        reply:
          'Every shelter tier includes a dedicated oak writing desk. Open it inside your home to claim active hunting contracts, study the species almanac, and log expedition notes.',
      },
      {
        id: 'rest',
        label: 'Resting until dawn',
        reply:
          'When dusk or night falls, head back inside and use your bed. You will lie down until morning fog breaks with full health restored.',
      },
    ],
  },
  vehicle: {
    station: 'vehicle',
    npcName: 'Buck Callahan',
    npcRole: 'Backcountry Mechanic',
    shopTitle: 'Callahan Trail & Tire Bay',
    accessKind: 'outside',
    greeting:
      'Mud on the lugs and grease on the bench! Whether you need a nimble 400cc trail quad or a 6x6 cargo rig with an overhead canoe rack, I keep these tires ready for steep ridge grades.',
    serviceButtonLabel: 'Inspect Outpost Fleet',
    topics: [
      {
        id: 'cargo',
        label: 'How vehicle cargo racks work',
        reply:
          'Walk up carrying harvested game and press Interact to strap carcasses directly onto the rear rack before hopping in the saddle. Unload anytime with [G].',
      },
      {
        id: 'canoe',
        label: 'Carrying a canoe overland',
        reply:
          'Every land ATV and UTV ships with a Cedar Canoe strapped overhead. Press [V] beside the vehicle to pull it off, carry it down to any creek bank, and launch it into the current.',
      },
      {
        id: 'terrain',
        label: 'Driving through forest & mountains',
        reply:
          'Land rigs climb rocky grades smoothly and keep out of deep channels. Watch tree trunks around tight timberlines and use reverse throttle when backing off ridge ledges.',
      },
    ],
  },
  trader: {
    station: 'trader',
    npcName: 'Takoda Stone',
    npcRole: 'Native Trapper & Caller',
    shopTitle: 'Painted Hearth Trading Tipi',
    accessKind: 'closed',
    greeting:
      'Come inside by the embers and warm your hands. I carve reed and antler game calls tuned to every herd and flock across these valleys — trade with coins or bring me a fresh carcass.',
    serviceButtonLabel: 'Barter & Buy Calls',
    topics: [
      {
        id: 'calling',
        label: 'Best way to use species calls',
        reply:
          'Crouch downwind behind brush and blow your call every few seconds. Curious bucks, bulls, and flocks within earshot will break off grazing and walk straight toward your reed.',
      },
      {
        id: 'barter',
        label: 'How carcass bartering works',
        reply:
          'Every three minutes my tipi rotates two featured calls. If you carry the matching animal carcass I ask for on the leather counter, we trade straight across without spending a single coin.',
      },
      {
        id: 'scent',
        label: 'Reading wind & spook behavior',
        reply:
          'Predators and high-country rams trust their noses above their eyes. Stay low, stay quiet, and keep the compass wind arrow blowing into your face rather than toward the herd.',
      },
    ],
  },
  dock: {
    station: 'dock',
    npcName: 'Captain Finch',
    npcRole: 'Harbor Master',
    shopTitle: 'Center Island East Harbor',
    accessKind: 'outside',
    greeting:
      'Two cedar canoes are always free at the piling cleats, and the twin-prop River Jet Boat is fueled for deep canyon runs whenever you want fast river cargo hauling.',
    serviceButtonLabel: 'Open Harbor Services',
    topics: [
      {
        id: 'canoe_free',
        label: 'Using the cedar canoes',
        reply:
          'Canoes are free to paddle straight from the pier or haul onto ATV racks. You can even aim and fire light firearms calmly from the canoe bow along quiet creek bends.',
      },
      {
        id: 'jetboat',
        label: 'How the Jet Boat rental works',
        reply:
          'For 20 coins the River Jet Boat is yours for an expedition — it carries up to twelve cargo units downriver and automatically returns to dock once you unload your final carcass.',
      },
    ],
  },
};

export interface SpeciesGuideEntry {
  species: SpeciesId;
  name: string;
  biome: BiomeId;
  biomeLabel: string;
  sizeClass: 'small' | 'big';
  baseCoins: number;
  taxidermyFee: number;
  recommendedWeapon: string;
  fieldTip: string;
}

export const YUKON_SPECIES_ALMANAC: SpeciesGuideEntry[] = [
  {
    species: 'muskox',
    name: 'Tundra Muskox',
    biome: 'plains',
    biomeLabel: 'Tundra Lakes',
    sizeClass: 'big',
    baseCoins: 125,
    taxidermyFee: 190,
    recommendedWeapon: 'Glacier .45-70 Guide / Arctic .375',
    fieldTip: 'Avoid forehead horn shields — aim cleanly into the ribcage behind the heavy shoulder skirt.',
  },
  {
    species: 'arctic_fox',
    name: 'Arctic Fox',
    biome: 'plains',
    biomeLabel: 'Tundra Lakes',
    sizeClass: 'small',
    baseCoins: 42,
    taxidermyFee: 65,
    recommendedWeapon: 'Klondike .30-06 / Boreal 10ga',
    fieldTip: 'White winter fur blends into snowdrifts along frozen kettle lake rims; listen for quick tundra barks.',
  },
  {
    species: 'king_eider',
    name: 'King Eider Drake',
    biome: 'plains',
    biomeLabel: 'Tundra Lakes',
    sizeClass: 'small',
    baseCoins: 28,
    taxidermyFee: 40,
    recommendedWeapon: 'Boreal 10ga Tundra Scattergun',
    fieldTip: 'Vivid orange-billed Arctic sea-ducks swimming open glacial river currents and tundra tarn channels.',
  },
  {
    species: 'snow_goose',
    name: 'Greater Snow Goose',
    biome: 'plains',
    biomeLabel: 'Tundra Lakes',
    sizeClass: 'small',
    baseCoins: 34,
    taxidermyFee: 50,
    recommendedWeapon: 'Boreal 10ga Tundra Scattergun',
    fieldTip: 'Flock high in bright white chevrons above tundra wetlands — draw them low with a Snow Goose flute.',
  },
  {
    species: 'moose',
    name: 'Yukon Giant Moose',
    biome: 'forest',
    biomeLabel: 'Black Spruce Taiga',
    sizeClass: 'big',
    baseCoins: 145,
    taxidermyFee: 220,
    recommendedWeapon: 'Kluane .338 / Arctic .375 Magnum',
    fieldTip: 'Monumental palmated antlers tower above dark spruce flats; stay downwind and lead heart shots carefully.',
  },
  {
    species: 'lynx',
    name: 'Canada Lynx',
    biome: 'forest',
    biomeLabel: 'Black Spruce Taiga',
    sizeClass: 'big',
    baseCoins: 95,
    taxidermyFee: 140,
    recommendedWeapon: 'Klondike .30-06 / Yukon .500',
    fieldTip: 'Tufted silver winter wildcat stalking spruce shadows on silent snowshoe paws.',
  },
  {
    species: 'spruce_grouse',
    name: 'Taiga Spruce Grouse',
    biome: 'forest',
    biomeLabel: 'Black Spruce Taiga',
    sizeClass: 'small',
    baseCoins: 24,
    taxidermyFee: 35,
    recommendedWeapon: 'Boreal 10ga / Yukon Bowie',
    fieldTip: 'Dark mottled conifer grouse roosting beneath snow-laden black spruce branches.',
  },
  {
    species: 'ptarmigan',
    name: 'Willow Ptarmigan',
    biome: 'forest',
    biomeLabel: 'Black Spruce Taiga',
    sizeClass: 'small',
    baseCoins: 22,
    taxidermyFee: 30,
    recommendedWeapon: 'Boreal 10ga Tundra Scattergun',
    fieldTip: 'Pure-white plumage with black tail plumes fluttering swiftly along willow snowbanks.',
  },
  {
    species: 'wolverine',
    name: 'Subarctic Wolverine',
    biome: 'mountains',
    biomeLabel: 'Glacier Peaks',
    sizeClass: 'big',
    baseCoins: 110,
    taxidermyFee: 165,
    recommendedWeapon: 'Yukon .500 Alaskan / Ice Bowie',
    fieldTip: 'Relentless alpine scavenger that charges furiously if wounded; carry heavy close-range backup.',
  },
  {
    species: 'stone_sheep',
    name: "Glacier Stone's Sheep",
    biome: 'mountains',
    biomeLabel: 'Glacier Peaks',
    sizeClass: 'big',
    baseCoins: 175,
    taxidermyFee: 265,
    recommendedWeapon: 'Kluane .338 / 6-24x Glacier Optic',
    fieldTip: 'Dark charcoal-slate thinhorn rams perched on frozen glacier ridges above 25m elevation.',
  },
  {
    species: 'polar_bear',
    name: 'Arctic Polar Bear',
    biome: 'mountains',
    biomeLabel: 'Glacier Peaks',
    sizeClass: 'big',
    baseCoins: 195,
    taxidermyFee: 295,
    recommendedWeapon: 'Glacier .45-70 Guide / Arctic .375',
    fieldTip: 'Apex ice-ridge titan paying top Yukon Nuggets. Wounded Polar Bears charge fast — stay vigilant.',
  },
];

export const SPECIES_ALMANAC: SpeciesGuideEntry[] = [
  {
    species: 'buffalo',
    name: 'Plains Buffalo',
    biome: 'plains',
    biomeLabel: 'Golden Plains',
    sizeClass: 'big',
    baseCoins: 240,
    taxidermyFee: 190,
    recommendedWeapon: 'Kodiak .375 Express / Apex .300',
    fieldTip: 'Dense shoulder hide absorbs light rounds — aim strictly behind the foreleg for heart/lung penetration.',
  },
  {
    species: 'pronghorn',
    name: 'Pronghorn Antelope',
    biome: 'plains',
    biomeLabel: 'Golden Plains',
    sizeClass: 'big',
    baseCoins: 95,
    taxidermyFee: 75,
    recommendedWeapon: 'Frontier .243 / Timberline .270',
    fieldTip: 'Keen eyesight on open sage flats. Use long-range optics or crouched reed calling from grass ridges.',
  },
  {
    species: 'deer',
    name: 'Whitetail Deer',
    biome: 'plains',
    biomeLabel: 'Golden Plains',
    sizeClass: 'big',
    baseCoins: 85,
    taxidermyFee: 65,
    recommendedWeapon: 'Frontier .243 Carbine',
    fieldTip: 'Browse meadows near forest borders at dawn and dusk. Trophy bucks carry heavy multi-point antlers.',
  },
  {
    species: 'coyote',
    name: 'Plains Coyote',
    biome: 'plains',
    biomeLabel: 'Golden Plains',
    sizeClass: 'small',
    baseCoins: 55,
    taxidermyFee: 45,
    recommendedWeapon: 'Frontier .243 / Magnum Revolver',
    fieldTip: 'Alert scavengers that trotting-circle downwind before fleeing. Respond sharply to coyote yelps.',
  },
  {
    species: 'bird',
    name: 'Ring-Necked Pheasant',
    biome: 'plains',
    biomeLabel: 'Golden Plains',
    sizeClass: 'small',
    baseCoins: 35,
    taxidermyFee: 30,
    recommendedWeapon: '12ga Field Shotgun',
    fieldTip: 'High-flying plumes over open grass. Lead flushing roosters cleanly with 12-gauge birdshot.',
  },
  {
    species: 'elk',
    name: 'Roosevelt Elk',
    biome: 'forest',
    biomeLabel: 'Timberline Forest',
    sizeClass: 'big',
    baseCoins: 170,
    taxidermyFee: 135,
    recommendedWeapon: 'Timberline .270 / Apex .300',
    fieldTip: 'Listen for bugles along shaded glades. Six-point bulls anchor highest value in the forest canopy.',
  },
  {
    species: 'red_deer',
    name: 'Red Stag Deer',
    biome: 'forest',
    biomeLabel: 'Timberline Forest',
    sizeClass: 'big',
    baseCoins: 155,
    taxidermyFee: 120,
    recommendedWeapon: 'Timberline .270 / Apex .300',
    fieldTip: 'Shy woodland monarchs with sweeping crowned antlers. Approach slowly in crouch behind pine cover.',
  },
  {
    species: 'bear',
    name: 'Grizzly Bear',
    biome: 'forest',
    biomeLabel: 'Timberline Forest',
    sizeClass: 'big',
    baseCoins: 230,
    taxidermyFee: 185,
    recommendedWeapon: 'Kodiak .375 Express / Dagger',
    fieldTip: 'Territorial apex predator — wounded bears charge aggressively. Carry heavy caliber or a close-range blade.',
  },
  {
    species: 'wolf',
    name: 'Timber Wolf',
    biome: 'forest',
    biomeLabel: 'Timberline Forest',
    sizeClass: 'big',
    baseCoins: 125,
    taxidermyFee: 95,
    recommendedWeapon: 'Timberline .270 / .44 Revolver',
    fieldTip: 'Patrols dense evergreens. Reacts quickly to wind — keep distance unless equipped for close charges.',
  },
  {
    species: 'hare',
    name: 'Snowshoe Hare',
    biome: 'forest',
    biomeLabel: 'Timberline Forest',
    sizeClass: 'small',
    baseCoins: 30,
    taxidermyFee: 25,
    recommendedWeapon: '12ga Shotgun / Service Pistol',
    fieldTip: 'Fast agile leaps along forest floor moss. Easy to pack five into your small-game satchel.',
  },
  {
    species: 'turkey',
    name: 'Wild Turkey',
    biome: 'forest',
    biomeLabel: 'Timberline Forest',
    sizeClass: 'small',
    baseCoins: 42,
    taxidermyFee: 35,
    recommendedWeapon: '12ga Field Shotgun',
    fieldTip: 'Fan-tailed gobblers strut near forest clearings. Slate turkey calls pull flocks within 40 meters.',
  },
  {
    species: 'duck',
    name: 'Reserve Waterfowl (6 Variants)',
    biome: 'forest',
    biomeLabel: 'Timberline Creek',
    sizeClass: 'small',
    baseCoins: 38,
    taxidermyFee: 32,
    recommendedWeapon: '12ga Field Shotgun',
    fieldTip: 'Mallard, Wood Duck, Pintail, Canvasback, Mandarin, and Harlequin drakes swim creek eddies. Paddle in to harvest.',
  },
  {
    species: 'dall_sheep',
    name: 'Dall Sheep',
    biome: 'mountains',
    biomeLabel: 'Rocky Mountains',
    sizeClass: 'big',
    baseCoins: 185,
    taxidermyFee: 145,
    recommendedWeapon: 'Apex .300 Win Mag',
    fieldTip: 'White rams cling to alpine cliffs above 24m elevation. Zero your optic for steep uphill ballistics.',
  },
  {
    species: 'bighorn_sheep',
    name: 'Bighorn Sheep',
    biome: 'mountains',
    biomeLabel: 'Rocky Mountains',
    sizeClass: 'big',
    baseCoins: 195,
    taxidermyFee: 155,
    recommendedWeapon: 'Apex .300 Win Mag',
    fieldTip: 'Massive curled horns weigh heavy on rocky spurs. Rocky Mountain harvests earn +25% biome bonus.',
  },
  {
    species: 'mountain_goat',
    name: 'Mountain Goat',
    biome: 'mountains',
    biomeLabel: 'Rocky Mountains',
    sizeClass: 'big',
    baseCoins: 175,
    taxidermyFee: 140,
    recommendedWeapon: 'Timberline .270 / Apex .300',
    fieldTip: 'Sure-footed climbers on high crags. Take shots when paused broadside against skyline boulders.',
  },
  {
    species: 'caribou',
    name: 'Barren-Ground Caribou',
    biome: 'mountains',
    biomeLabel: 'Rocky Mountains',
    sizeClass: 'big',
    baseCoins: 190,
    taxidermyFee: 150,
    recommendedWeapon: 'Apex .300 Win Mag / .375',
    fieldTip: 'Broad palmated antlers roam snowy basins and alpine saddles. UTV racks make hauling easy.',
  },
  {
    species: 'cougar',
    name: 'Mountain Cougar',
    biome: 'mountains',
    biomeLabel: 'Rocky Mountains',
    sizeClass: 'big',
    baseCoins: 225,
    taxidermyFee: 180,
    recommendedWeapon: 'Kodiak .375 / Saber',
    fieldTip: 'Stealthy ridge stalker that ambushes careless climbers. Keep high-stopping sidearms hot-slotted.',
  },
];

interface ContractTemplate {
  species: SpeciesId;
  targetCount: number;
  tier: 'standard' | 'trophy' | 'apex';
  rewardCoins: number;
  title: string;
  brief: string;
}

const CONTRACT_POOL: ContractTemplate[] = [
  {
    species: 'deer',
    targetCount: 2,
    tier: 'standard',
    rewardCoins: 140,
    title: 'Meadow Venison Supply',
    brief: 'Harvest 2 Whitetail Deer from the Golden Plains or forest edge for camp provisions.',
  },
  {
    species: 'duck',
    targetCount: 3,
    tier: 'standard',
    rewardCoins: 120,
    title: 'Creek Waterfowl Sweep',
    brief: 'Harvest 3 Waterfowl along Timberline Creek by canoe or shoreline.',
  },
  {
    species: 'hare',
    targetCount: 3,
    tier: 'standard',
    rewardCoins: 105,
    title: 'Small-Game Satchel Run',
    brief: 'Harvest 3 Snowshoe Hares in the Timberline Forest.',
  },
  {
    species: 'turkey',
    targetCount: 2,
    tier: 'standard',
    rewardCoins: 115,
    title: 'Gobbler Clearing Census',
    brief: 'Harvest 2 Wild Turkeys echoing through the woodland clearings.',
  },
  {
    species: 'pronghorn',
    targetCount: 2,
    tier: 'trophy',
    rewardCoins: 175,
    title: 'Sagebrush Sprint Quota',
    brief: 'Track and harvest 2 Pronghorn Antelope across the open Golden Plains.',
  },
  {
    species: 'elk',
    targetCount: 2,
    tier: 'trophy',
    rewardCoins: 245,
    title: 'Timberline Bugle Contract',
    brief: 'Bring down 2 Roosevelt Elk roaming the pine valley slopes.',
  },
  {
    species: 'red_deer',
    targetCount: 2,
    tier: 'trophy',
    rewardCoins: 235,
    title: 'Crowned Stag Commission',
    brief: 'Harvest 2 Red Deer from deep Timberline woodland cover.',
  },
  {
    species: 'wolf',
    targetCount: 2,
    tier: 'trophy',
    rewardCoins: 220,
    title: 'Pack Border Thinning',
    brief: 'Harvest 2 Timber Wolves encroaching on camp perimeter trails.',
  },
  {
    species: 'dall_sheep',
    targetCount: 2,
    tier: 'trophy',
    rewardCoins: 265,
    title: 'Alpine Ridge Survey',
    brief: 'Ascend the Rocky Mountains and harvest 2 Dall Sheep.',
  },
  {
    species: 'bighorn_sheep',
    targetCount: 2,
    tier: 'trophy',
    rewardCoins: 280,
    title: 'Curled Horn Bounty',
    brief: 'Harvest 2 Bighorn Sheep along high mountain granite shelves.',
  },
  {
    species: 'buffalo',
    targetCount: 1,
    tier: 'apex',
    rewardCoins: 295,
    title: 'Plains Monarch Hide',
    brief: 'Take 1 Plains Buffalo cleanly on the Golden Plains prairie.',
  },
  {
    species: 'bear',
    targetCount: 1,
    tier: 'apex',
    rewardCoins: 310,
    title: 'Grizzly Trail Clearance',
    brief: 'Harvest 1 Grizzly Bear terrorizing the deep forest trails.',
  },
  {
    species: 'cougar',
    targetCount: 1,
    tier: 'apex',
    rewardCoins: 325,
    title: 'Ghost of the Crags',
    brief: 'Track and harvest 1 Mountain Cougar in the Rocky Mountains.',
  },
];

const YUKON_CONTRACT_POOL: ContractTemplate[] = [
  {
    species: 'ptarmigan',
    targetCount: 3,
    tier: 'standard',
    rewardCoins: 115,
    title: 'White Willow Flush',
    brief: 'Harvest 3 Willow Ptarmigan across Black Spruce Taiga willow snowbanks.',
  },
  {
    species: 'spruce_grouse',
    targetCount: 3,
    tier: 'standard',
    rewardCoins: 125,
    title: 'Spruce Camp Provisions',
    brief: 'Harvest 3 Taiga Spruce Grouse beneath black spruce timber.',
  },
  {
    species: 'king_eider',
    targetCount: 3,
    tier: 'standard',
    rewardCoins: 135,
    title: 'Ice-Channel Sea Ducks',
    brief: 'Harvest 3 King Eiders swimming along open Yukon river leads.',
  },
  {
    species: 'snow_goose',
    targetCount: 2,
    tier: 'standard',
    rewardCoins: 145,
    title: 'Tundra Tarn Flyway',
    brief: 'Harvest 2 Greater Snow Geese flying or resting near Tundra Kettle Lakes.',
  },
  {
    species: 'arctic_fox',
    targetCount: 2,
    tier: 'standard',
    rewardCoins: 155,
    title: 'Winter Pelts for Kallik',
    brief: 'Track and harvest 2 Arctic Foxes patrolling the Tundra Lakes.',
  },
  {
    species: 'lynx',
    targetCount: 2,
    tier: 'trophy',
    rewardCoins: 245,
    title: 'Snowshoe Shadow Quota',
    brief: 'Stalk and harvest 2 Canada Lynx inside the Black Spruce Taiga.',
  },
  {
    species: 'wolverine',
    targetCount: 2,
    tier: 'trophy',
    rewardCoins: 270,
    title: 'Cache Raider Clearance',
    brief: 'Eliminate 2 aggressive Wolverines prowling mountain passes.',
  },
  {
    species: 'muskox',
    targetCount: 2,
    tier: 'trophy',
    rewardCoins: 285,
    title: 'Ice-Age Bull Harvest',
    brief: 'Harvest 2 Tundra Muskox cleanly on the open subarctic flats.',
  },
  {
    species: 'moose',
    targetCount: 2,
    tier: 'trophy',
    rewardCoins: 315,
    title: 'Klondike Palmated Antlers',
    brief: 'Bring down 2 Yukon Giant Moose browsing along Black Spruce river bends.',
  },
  {
    species: 'stone_sheep',
    targetCount: 1,
    tier: 'apex',
    rewardCoins: 340,
    title: 'Black Slate Thinhorn',
    brief: "Ascend Glacier Peaks and harvest 1 trophy Stone's Sheep ram.",
  },
  {
    species: 'polar_bear',
    targetCount: 1,
    tier: 'apex',
    rewardCoins: 380,
    title: 'Sovereign of the Ice Rim',
    brief: 'Track and harvest 1 Arctic Polar Bear high among Yukon Glacier Peaks.',
  },
];

export function getSpeciesAlmanac(reserveId: ReserveId = 'timberline'): SpeciesGuideEntry[] {
  return reserveId === 'glacier_basin' ? YUKON_SPECIES_ALMANAC : SPECIES_ALMANAC;
}

export function createContractFromTemplate(
  tpl: ContractTemplate,
  indexSuffix = Math.floor(Math.random() * 9999),
  reserveId: ReserveId = 'timberline'
): HuntingContract {
  const almanac = [...SPECIES_ALMANAC, ...YUKON_SPECIES_ALMANAC];
  const entry = almanac.find((s) => s.species === tpl.species);
  return {
    id: `contract_${reserveId}_${tpl.species}_${Date.now()}_${indexSuffix}`,
    title: tpl.title,
    brief: tpl.brief,
    species: tpl.species,
    speciesName: entry?.name ?? tpl.species,
    biomeHint: entry?.biomeLabel ?? 'Reserve',
    tier: tpl.tier,
    targetCount: tpl.targetCount,
    currentCount: 0,
    rewardCoins: tpl.rewardCoins,
    completed: false,
    claimed: false,
  };
}

export function pickReplacementContract(
  excludeSpecies: SpeciesId[],
  reserveId: ReserveId = 'timberline'
): HuntingContract {
  const sourcePool = reserveId === 'glacier_basin' ? YUKON_CONTRACT_POOL : CONTRACT_POOL;
  const candidates = sourcePool.filter((c) => !excludeSpecies.includes(c.species));
  const pool = candidates.length > 0 ? candidates : sourcePool;
  const tpl = pool[Math.floor(Math.random() * pool.length)];
  return createContractFromTemplate(tpl, Math.floor(Math.random() * 9999), reserveId);
}

export function generateInitialContracts(reserveId: ReserveId = 'timberline'): HuntingContract[] {
  const sourcePool = reserveId === 'glacier_basin' ? YUKON_CONTRACT_POOL : CONTRACT_POOL;
  const standards = sourcePool.filter((c) => c.tier === 'standard');
  const trophies = sourcePool.filter((c) => c.tier === 'trophy');
  const apexes = sourcePool.filter((c) => c.tier === 'apex');
  const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
  return [
    createContractFromTemplate(pick(standards), 1, reserveId),
    createContractFromTemplate(pick(trophies), 2, reserveId),
    createContractFromTemplate(pick(apexes), 3, reserveId),
  ];
}
