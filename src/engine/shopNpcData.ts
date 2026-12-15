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

export const TIAN_SHAN_SHOP_ACCESS_KIND: Record<CampStationId, 'closed' | 'outside'> = {
  house: 'closed',
  butcher: 'closed',
  gunsmith: 'closed',
  taxidermist: 'closed',
  realestate: 'outside',
  trader: 'closed',
  vehicle: 'outside',
  dock: 'outside',
};

export const THUNDERHEAD_SHOP_ACCESS_KIND: Record<CampStationId, 'closed' | 'outside'> = {
  house: 'closed',
  butcher: 'outside',
  gunsmith: 'closed',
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
  if (reserveId === 'thunderhead_peaks') return THUNDERHEAD_SHOP_ACCESS_KIND[station];
  if (reserveId === 'tian_shan') return TIAN_SHAN_SHOP_ACCESS_KIND[station];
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

export const TIAN_SHAN_NPC_PROFILES: Record<Exclude<CampStationId, 'house'>, ShopNpcProfile> = {
  butcher: {
    station: 'butcher',
    npcName: 'Kofi Mensah',
    npcRole: 'Biltong & Game Butcher',
    shopTitle: 'Biltong Smokehouse & Provisions',
    accessKind: 'closed',
    greeting:
      'Step inside out of the savanna heat! Bring Cape Buffalo, Gemsbok, Marco Polo Argali, and game birds into my limewash smokehouse — I pay top Silk Shillings by weight and trophy class.',
    serviceButtonLabel: 'Open Biltong Counter',
    topics: [
      {
        id: 'currency',
        label: 'Why Silk Shillings in this reserve?',
        reply:
          'All safari outposts here settle accounts in Silk Shillings (SS). Dawn Coins and Yukon Nuggets remain in your northern camps — harvest native game to fill your purse here.',
      },
      {
        id: 'hauling',
        label: 'Hauling heavy Cape Buffalo & Argali',
        reply:
          'Cape Buffalo and Marco Polo rams weigh heavy across the steppe. Deploy a Steppe Buggy, Safari 4x4 Cruiser, Tracked Rover, or 6x6 Hauler from an outpost bay.',
      },
    ],
  },
  gunsmith: {
    station: 'gunsmith',
    npcName: 'Juma Okonkwo',
    npcRole: 'Safari Master Gunsmith',
    shopTitle: 'Savanna Big-Game Armory',
    accessKind: 'closed',
    greeting:
      'Step inside the stone armory! Northern rifles from Timberline and Yukon lose 60% damage and fail vital shots here. Outfit pressurized native rifles and blades built for big game.',
    serviceButtonLabel: 'Browse Big-Game Armory',
    topics: [
      {
        id: 'debuff',
        label: 'Why are my northern guns failing vital hits?',
        reply:
          'Foreign northern actions jam in savanna dust and thin mountain air (-60% damage, wide sway, and failed vital hits). Equip our pressurized native rifles here for full vital penetration.',
      },
      {
        id: 'optics',
        label: 'Optics for open steppe & ridge shots',
        reply:
          'Fit the 3-9x Stalker or 6-24x Summit Glass onto your rifle to anchor Gemsbok across open grasslands and Ibex on distant cliffs.',
      },
    ],
  },
  taxidermist: {
    station: 'taxidermist',
    npcName: 'Nadia Osei',
    npcRole: 'Kopje Preservationist',
    shopTitle: 'Kopje Trophy & Curing Rondavel',
    accessKind: 'closed',
    greeting:
      'Welcome inside our cool thatched rondavel. Every mount cures indoors away from savanna sun and dust — Cape Buffalo, Gemsbok, Snow Leopards, and vibrant Himalayan Monals.',
    serviceButtonLabel: 'Commission Safari Mount',
    topics: [
      {
        id: 'trophies',
        label: 'Wall plaques vs floor pedestals?',
        reply:
          'Bar-Headed Goose, Himalayan Monal, and Red Panda mount on wall plaques; Cape Buffalo, Gemsbok, Snow Leopard, Marco Polo Sheep, Siberian Ibex, Moon Bear, and Tibetan Gazelle stand on floor pedestals.',
      },
    ],
  },
  realestate: {
    station: 'realestate',
    npcName: 'Arthur Vance',
    npcRole: 'Safari Land & Survey Steward',
    shopTitle: 'Safari Land & Deeds Gazebo',
    accessKind: 'outside',
    greeting:
      'Pull up to the open-air survey desk here in the Bamboo Groves! Invest Silk Shillings to upgrade your Safari Canvas Bush Camp Tent into a Makuti-Thatch Rondavel, Colonial Veranda Bungalow, and Kopje-Stone Safari Manor.',
    serviceButtonLabel: 'Inspect Safari Deeds',
    topics: [
      {
        id: 'phases',
        label: 'How do the 4 safari camp tiers differ?',
        reply:
          'Tier 2 raises a circular Makuti-Thatch Acacia Rondavel with a Reloading Bench; Tier 3 builds a Colonial Safari Veranda Bungalow with Tracker Table; Tier 4 crowns a Kopje-Stone Safari Manor paying daily Silk Shilling dividends.',
      },
    ],
  },
  vehicle: {
    station: 'vehicle',
    npcName: 'Tariq Kamau',
    npcRole: 'Overland Safari Outfitter',
    shopTitle: 'Safari Overland Bay',
    accessKind: 'outside',
    greeting:
      'Diesel primed and suspension raised for bush tracks and bamboo bridges! Choose from our Steppe Buggy, Safari 4x4 Cruiser, Tracked Rover, and 6x6 Hauler.',
    serviceButtonLabel: 'Inspect Overland Fleet',
    topics: [
      {
        id: 'fleet',
        label: 'Which vehicle fits my route?',
        reply:
          'The Steppe Buggy sprints across open grasslands, the 4x4 Cruiser balances speed and haul, the Tracked Rover climbs steep crags, and the 6x6 Hauler carries 6 big trophies plus a roof Sampan.',
      },
    ],
  },
  trader: {
    station: 'trader',
    npcName: 'Zuberi Moyo',
    npcRole: 'Tracker & Horn Carver',
    shopTitle: 'Bamboo Tracker Rondavel',
    accessKind: 'closed',
    greeting:
      'Step inside under the makuti thatch by the ember ring. I carve acacia reeds and horn clashers tuned to savanna and mountain wildlife — barter harvested game or Silk Shillings.',
    serviceButtonLabel: 'Barter & Buy Calls',
    topics: [
      {
        id: 'calls',
        label: 'Calling trophy herds and big cats',
        reply:
          'Sound the horn clash on open steppe for Gemsbok, Cape Buffalo, and Argali, or check my rotating 3-minute counter for bird and predator calls.',
      },
    ],
  },
  dock: {
    station: 'dock',
    npcName: 'Captain Jabari',
    npcRole: 'River Landing Master',
    shopTitle: 'River Landing Pier',
    accessKind: 'outside',
    greeting:
      'Deep river water runs right past Bamboo Groves Pier! Cast off in a free Bamboo River Sampan or charter the twin-jet River Boat to haul big game straight to Base Camp.',
    serviceButtonLabel: 'Open Pier Services',
    topics: [
      {
        id: 'boats',
        label: 'River Sampan vs Twin-Jet Boat',
        reply:
          'Your Bamboo River Sampan is free anytime and straps atop all safari land vehicles; the twin-jet boat blasts upstream at 34 m/s with 14 cargo slots.',
      },
    ],
  },
};

export const THUNDERHEAD_NPC_PROFILES: Record<Exclude<CampStationId, 'house'>, ShopNpcProfile> = {
  butcher: {
    station: 'butcher',
    npcName: 'Kaelen Mercer',
    npcRole: 'Alpine Game Factor',
    shopTitle: 'Sovereign Coastal Butcher & Delivery Yard',
    accessKind: 'outside',
    greeting:
      'Unload at the coastal pier block or check the carcass pile beside my table! I pay rich Alpine Gold (AG) for Thunderhead game — especially fat Goldeneye and Emerald Ducks.',
    serviceButtonLabel: 'Open Alpine Butcher Counter',
    topics: [
      {
        id: 'watchtower_pile',
        label: 'How does Watchtower Butcher Delivery work?',
        reply:
          'Every Watchtower across the 4 biomes has a ground delivery chute. Pay 5% of your carried meat value in AG (FREE at House Tier 5+) to haul your load right to my coastal butcher pile — then return here to cash it out.',
      },
      {
        id: 'duck_payouts',
        label: 'Why do waterfowl pay so much here?',
        reply:
          'Barrow\'s Goldeneyes and Thunderhead Emerald Ducks dive through icy glacial inlets. High-velocity spread loads from Thunderhead shotguns drop flocking birds cleanly for huge Alpine Gold.',
      },
    ],
  },
  gunsmith: {
    station: 'gunsmith',
    npcName: 'Torin Calder',
    npcRole: 'Sovereign Master Armorer',
    shopTitle: 'Thunderhead Alpine Sovereign Foundry',
    accessKind: 'closed',
    greeting:
      'Step inside the granite vault. Rifles, shotguns, and sidearms brought up from Timberline, Yukon, or Tian Shan suffer an 80% debuff and cannot pierce vitals in Thunderhead Peaks — forge native Sovereign iron instead.',
    serviceButtonLabel: 'Browse Sovereign Armory',
    topics: [
      {
        id: 'sovereign_immunity',
        label: 'Why do Thunderhead weapons work everywhere?',
        reply:
          'Every one of our 5 Alpine rifles, 3 wide-choke scatterguns, 3 magnum sidearms, and extreme optics is precision-tuned to Sovereign tolerances — zero debuffs and lethal vitals in Thunderhead Peaks, Tian Shan, Yukon, and Timberline alike.',
      },
      {
        id: 'alpine_binos',
        label: 'What about the Alpine 20x–60x Binoculars?',
        reply:
          'Cheap, featherweight, and crystal clear out to 4,800 meters. Toggle 20x through 60x magnification right from your hotbar to glass Ibex, Rocky Rams, and Marmots clear across the central lake.',
      },
    ],
  },
  taxidermist: {
    station: 'taxidermist',
    npcName: 'Sora Lindholm',
    npcRole: 'Grand Lodge Preservationist',
    shopTitle: 'Crown Sovereign Taxidermy Conservatory',
    accessKind: 'closed',
    greeting:
      'Welcome into the cedar conservatory. Bring any of the sixteen exclusive Thunderhead species — once your Mountain Estate reaches Tier 5, my studio completes instant zero-second mounting at higher payout prestige.',
    serviceButtonLabel: 'Commission Alpine Mount',
    topics: [
      {
        id: 'instant_taxidermy',
        label: 'How do House Tiers 5–7 boost taxidermy?',
        reply:
          'From Tier 5 upward your Layton Crown Manor unlocks dedicated trophy wings holding up to 36 plaques and 26 pedestals, completes taxidermy instantly with no wait timer, and boosts final trophy payouts up to +50%.',
      },
    ],
  },
  realestate: {
    station: 'realestate',
    npcName: 'Alistair Sterling',
    npcRole: 'Sovereign Estate Architect',
    shopTitle: 'Thunderhead Crown Drafting Hall',
    accessKind: 'closed',
    greeting:
      'Laying claim to Thunderhead Peaks unlocks seven monumental residence tiers — culminating in the Crown Sovereign Manor with multi-room Trophy Wings, 300 HP vitality conditioning, and 2x sprint speed.',
    serviceButtonLabel: 'Inspect Crown Estate Deeds',
    topics: [
      {
        id: 'seven_tiers',
        label: 'What do Tiers 5, 6, and 7 unlock?',
        reply:
          'Tier 5 gives +100 base HP (200 total), +100% stamina with 2x movement speed, instant taxidermy, FREE watchtower butcher delivery, and +15% trophy value. Tiers 6 & 7 expand your multi-room Layton wings and raise payouts to +30% and +50%, plus paid +100 HP training to 300 HP.',
      },
    ],
  },
  vehicle: {
    station: 'vehicle',
    npcName: 'Bramwell Vance',
    npcRole: 'Extreme Terrain Fabricator',
    shopTitle: 'Thunderhead Rockbouncer & Crawler Yard',
    accessKind: 'outside',
    greeting:
      'Nothing fragile leaves this bay. We weld three tube-frame Rockbouncers built to claw up 45-degree talus slopes alongside two regular alpine expedition trucks for haulage.',
    serviceButtonLabel: 'Inspect 5-Chassis Mountain Fleet',
    topics: [
      {
        id: 'rockbouncers',
        label: 'Rockbouncers vs Regular Alpine Trucks',
        reply:
          'Pick a Rockbouncer (Crag Hopper, Granite Crawler, Apex Bouncer) when scaling steep snowy crags above tree line; take the Alpine 4x4 or Timberline 6x6 Hauler along the coastal highway and bridge crossings.',
      },
    ],
  },
  trader: {
    station: 'trader',
    npcName: 'Koda Running-Cloud',
    npcRole: 'High-Country Elder Caller',
    shopTitle: 'Basalt Sanctuary Calling Hall',
    accessKind: 'closed',
    greeting:
      'Warm yourself beside the granite hearth. Sixteen wild spirits roam the treed hills, frosted timberlines, and barren snow peaks — carve your bone whistles here or barter fresh pelts across the river.',
    serviceButtonLabel: 'Barter & Buy Alpine Calls',
    topics: [
      {
        id: 'northern_lights',
        label: 'Hunting under the Northern Lights',
        reply:
          'When night settles over the Giant Lake, green and violet auroras shimmer across the sky. Wolves, Mountain Lions, and Grizzlies stalk the valley mouths under the stars.',
      },
    ],
  },
  dock: {
    station: 'dock',
    npcName: 'Captain Astrid Solberg',
    npcRole: 'Alpine Harbor Commander',
    shopTitle: 'West Shore Lake Harbor & Slipway',
    accessKind: 'outside',
    greeting:
      'Three deep river channels branch out from the Giant Central Lake toward the four biomes. Launch our nimble Expedition Skiff or take the Twin-Jet Alpine Launch loaded with waterfowl.',
    serviceButtonLabel: 'Open Coastal Harbor',
    topics: [
      {
        id: 'water_routes',
        label: 'Navigating the Giant Lake & 3 Rivers',
        reply:
          'You can anchor boats along any river mouth, cross via our three heavy stone-and-timber river bridges, or swim fast between shorelines when sprinting in deep water.',
      },
    ],
  },
};

export function getShopNpcProfile(
  station: Exclude<CampStationId, 'house'>,
  reserveId: ReserveId = 'timberline'
): ShopNpcProfile {
  if (reserveId === 'thunderhead_peaks') {
    return THUNDERHEAD_NPC_PROFILES[station];
  }
  if (reserveId === 'tian_shan') {
    return TIAN_SHAN_NPC_PROFILES[station];
  }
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

export const TIAN_SHAN_SPECIES_ALMANAC: SpeciesGuideEntry[] = [
  {
    species: 'bar_headed_goose',
    name: 'Bar-Headed Goose',
    biome: 'plains',
    biomeLabel: 'Bamboo Groves & Jade River',
    sizeClass: 'small',
    baseCoins: 28,
    taxidermyFee: 40,
    recommendedWeapon: 'Steppe Dragon 12ga or .300 Alpine',
    fieldTip: 'Flocks along highland riverbanks and flies high across mountain passes with dark double-barred crown markings.',
  },
  {
    species: 'himalayan_monal',
    name: 'Himalayan Monal',
    biome: 'forest',
    biomeLabel: 'Bamboo Groves & Steppe',
    sizeClass: 'small',
    baseCoins: 35,
    taxidermyFee: 50,
    recommendedWeapon: 'Steppe Dragon 12ga Damascus',
    fieldTip: 'Iridescent metallic-blue, copper, and emerald mountain pheasant foraging in bamboo understory and wild peach clearings.',
  },
  {
    species: 'red_panda',
    name: 'Red Panda',
    biome: 'forest',
    biomeLabel: 'Bamboo Groves',
    sizeClass: 'small',
    baseCoins: 48,
    taxidermyFee: 70,
    recommendedWeapon: 'Tian Shan .300 Alpine or Dao Dagger',
    fieldTip: 'Chestnut-russet bamboo climber with ringed bushy tail and white facial mask. Quiet and alert near highland bamboo clumps.',
  },
  {
    species: 'tibetan_gazelle',
    name: 'Tibetan Gazelle',
    biome: 'plains',
    biomeLabel: 'Golden Steppe',
    sizeClass: 'big',
    baseCoins: 58,
    taxidermyFee: 95,
    recommendedWeapon: 'Tian Shan .300 Alpine Magnum',
    fieldTip: 'Swift sandy-gold antelope with crisp white heart-shaped rump patch and S-curved horns dashing across steppe terraces.',
  },
  {
    species: 'siberian_ibex',
    name: 'Siberian Ibex',
    biome: 'mountains',
    biomeLabel: 'Celestial Peaks',
    sizeClass: 'big',
    baseCoins: 130,
    taxidermyFee: 215,
    recommendedWeapon: 'Celestial 7.62×54R or Jade Emperor .338',
    fieldTip: 'Sure-footed mountain goat sporting massive ridged scimitar horns sweeping backward over dark winter shoulders.',
  },
  {
    species: 'moon_bear',
    name: 'Asian Moon Bear',
    biome: 'forest',
    biomeLabel: 'Bamboo Groves & Foothills',
    sizeClass: 'big',
    baseCoins: 140,
    taxidermyFee: 220,
    recommendedWeapon: 'Steppe Dragon 12ga or Celestial 7.62×54R',
    fieldTip: 'Jet-black shaggy bear bearing a distinct golden-cream V-shaped crescent on its chest. Charges aggressively if startled close.',
  },
  {
    species: 'marco_polo_sheep',
    name: 'Marco Polo Argali',
    biome: 'mountains',
    biomeLabel: 'Celestial Peaks & High Steppe',
    sizeClass: 'big',
    baseCoins: 185,
    taxidermyFee: 285,
    recommendedWeapon: 'Jade Emperor .338 Lapua + 6-24x Glass',
    fieldTip: 'World\'s largest wild mountain sheep carrying colossal wide-flaring spiral horns exceeding five feet across alpine ridges.',
  },
  {
    species: 'snow_leopard',
    name: 'Snow Leopard',
    biome: 'mountains',
    biomeLabel: 'Celestial Peaks',
    sizeClass: 'big',
    baseCoins: 210,
    taxidermyFee: 310,
    recommendedWeapon: 'Jade Emperor .338 or Steppe Dragon 12ga',
    fieldTip: 'Smoky-silver ghost of the high peaks dappled with dark rosettes and a thick balancing tail. Stalks steep crags silently.',
  },
  {
    species: 'gemsbok',
    name: 'Gemsbok (Oryx)',
    biome: 'plains',
    biomeLabel: 'Golden Steppe',
    sizeClass: 'big',
    baseCoins: 145,
    taxidermyFee: 225,
    recommendedWeapon: 'Celestial 7.62×54R or Tian Shan .300 Alpine',
    fieldTip: 'Muscular fawn-tan antelope marked with bold black facial masks, flank stripes, and twin needle-straight rapier horns.',
  },
  {
    species: 'cape_buffalo',
    name: 'Cape Buffalo',
    biome: 'plains',
    biomeLabel: 'Golden Steppe & Bamboo Riverbanks',
    sizeClass: 'big',
    baseCoins: 220,
    taxidermyFee: 325,
    recommendedWeapon: 'Jade Emperor .338 Lapua or Steppe Dragon 12ga',
    fieldTip: 'Massive coal-black horned bovid crowned with a fused boss shield. Charges relentlessly if wounded — never engage without heavy native calibers.',
  },
];

const TIAN_SHAN_CONTRACT_POOL: ContractTemplate[] = [
  {
    species: 'bar_headed_goose',
    targetCount: 3,
    tier: 'standard',
    rewardCoins: 115,
    title: 'High-Altitude Flyway',
    brief: 'Harvest 3 Bar-Headed Geese along the Jade River channel.',
  },
  {
    species: 'himalayan_monal',
    targetCount: 3,
    tier: 'standard',
    rewardCoins: 130,
    title: 'Iridescent Plumage',
    brief: 'Flush and harvest 3 Himalayan Monals in Bamboo & Wild Peach Groves.',
  },
  {
    species: 'red_panda',
    targetCount: 2,
    tier: 'standard',
    rewardCoins: 125,
    title: 'Bamboo Grove Forage',
    brief: 'Track and harvest 2 Red Pandas inside Highland Bamboo Groves.',
  },
  {
    species: 'tibetan_gazelle',
    targetCount: 2,
    tier: 'standard',
    rewardCoins: 150,
    title: 'Steppe Wind Runners',
    brief: 'Harvest 2 Tibetan Gazelles across the Golden Steppe Terraces.',
  },
  {
    species: 'gemsbok',
    targetCount: 2,
    tier: 'trophy',
    rewardCoins: 285,
    title: 'Rapier Horns of the Steppe',
    brief: 'Stalk and harvest 2 trophy Gemsbok (Oryx) across Golden Steppe terraces.',
  },
  {
    species: 'siberian_ibex',
    targetCount: 2,
    tier: 'trophy',
    rewardCoins: 270,
    title: 'Scimitar Horns of the Crags',
    brief: 'Scale the Celestial Peaks and harvest 2 trophy Siberian Ibex.',
  },
  {
    species: 'moon_bear',
    targetCount: 2,
    tier: 'trophy',
    rewardCoins: 295,
    title: 'Crescent Chest Stalker',
    brief: 'Bring down 2 Asian Moon Bears foraging in mountain timber.',
  },
  {
    species: 'cape_buffalo',
    targetCount: 1,
    tier: 'apex',
    rewardCoins: 420,
    title: 'Black Death of the Riverbend',
    brief: 'Take down 1 charging Cape Buffalo bull cleanly with a native heavy rifle.',
  },
  {
    species: 'marco_polo_sheep',
    targetCount: 1,
    tier: 'apex',
    rewardCoins: 360,
    title: 'Spiral Crown of Marco Polo',
    brief: 'Ascend Celestial Peaks and harvest 1 trophy Marco Polo Argali ram.',
  },
  {
    species: 'snow_leopard',
    targetCount: 1,
    tier: 'apex',
    rewardCoins: 410,
    title: 'Ghost of Tian Shan',
    brief: 'Track and harvest 1 elusive Snow Leopard among the snow ridges.',
  },
];

export const THUNDERHEAD_SPECIES_ALMANAC: SpeciesGuideEntry[] = [
  {
    species: 'hoary_marmot',
    name: 'Hoary Crag Marmot',
    biome: 'hilly_barren',
    biomeLabel: 'Scree Hills (Hilly Barren)',
    sizeClass: 'small',
    baseCoins: 95,
    taxidermyFee: 110,
    recommendedWeapon: 'Thunderhead .22-250 / Sovereign Sidearm',
    fieldTip: 'Sunbathes atop granite talus boulders and whistles piercingly at danger. Spot them from afar with 60x Alpine Binoculars.',
  },
  {
    species: 'dusky_grouse',
    name: 'Dusky Timber Grouse',
    biome: 'hilly_treed',
    biomeLabel: 'Douglas & Cedar Hills (Hilly Treed)',
    sizeClass: 'small',
    baseCoins: 110,
    taxidermyFee: 120,
    recommendedWeapon: 'Thunderhead 12ga Over-Under',
    fieldTip: 'Flushes explosively from Douglas fir slopes — lead rising wingbeats cleanly with enhanced Thunderhead birdshot spread.',
  },
  {
    species: 'goldeneye_duck',
    name: 'Barrow\'s Goldeneye Duck',
    biome: 'hilly_treed',
    biomeLabel: 'Central Lake & River Mouths',
    sizeClass: 'small',
    baseCoins: 145,
    taxidermyFee: 125,
    recommendedWeapon: 'Thunderhead 10ga / Magnum Wing Shotgun',
    fieldTip: 'Prized high-paying alpine lake diver with golden eyes and crescent cheek plumage. Brings rich Alpine Gold at the coastal butcher.',
  },
  {
    species: 'thunderhead_duck',
    name: 'Thunderhead Emerald Duck',
    biome: 'snowy_treed',
    biomeLabel: 'Frozen Timber Rivers',
    sizeClass: 'small',
    baseCoins: 180,
    taxidermyFee: 145,
    recommendedWeapon: 'Thunderhead Sovereign 10ga Magnum',
    fieldTip: 'Rare iridescent crest drake inhabiting icy river inlets — highest small-game payout in the reserve.',
  },
  {
    species: 'silver_fox',
    name: 'Alpine Silver Fox',
    biome: 'snowy_treed',
    biomeLabel: 'Subalpine Spruce & Hemlock',
    sizeClass: 'small',
    baseCoins: 165,
    taxidermyFee: 155,
    recommendedWeapon: 'Thunderhead .22-250 Varmint',
    fieldTip: 'Silver-frosted black pelage stands out against fresh snowdrifts along frozen tree lines.',
  },
  {
    species: 'mule_deer',
    name: 'Rocky Mule Deer',
    biome: 'hilly_treed',
    biomeLabel: 'Hilly Treed Valleys',
    sizeClass: 'big',
    baseCoins: 210,
    taxidermyFee: 240,
    recommendedWeapon: 'Thunderhead .270 Mountain',
    fieldTip: 'Forked massive antlers browse steep timbered draws; watch wind drift across wide river canyons.',
  },
  {
    species: 'chamois',
    name: 'Alpine Chamois',
    biome: 'hilly_barren',
    biomeLabel: 'Scree Hills (Hilly Barren)',
    sizeClass: 'big',
    baseCoins: 235,
    taxidermyFee: 260,
    recommendedWeapon: 'Thunderhead .270 / .308 Sovereign',
    fieldTip: 'Hook-horned rock jumpers darting across sheer exposed shale saddles at dizzying altitude.',
  },
  {
    species: 'alpine_wolf',
    name: 'Northern Lights Wolf',
    biome: 'snowy_treed',
    biomeLabel: 'Snowy Treed Pass',
    sizeClass: 'big',
    baseCoins: 265,
    taxidermyFee: 295,
    recommendedWeapon: 'Thunderhead .308 / .454 Casull Sidearm',
    fieldTip: 'Silent snowline pack hunter that circles downwind beneath the aurora.',
  },
  {
    species: 'cinnamon_bear',
    name: 'Highland Cinnamon Bear',
    biome: 'hilly_treed',
    biomeLabel: 'Hilly Treed Ridge',
    sizeClass: 'big',
    baseCoins: 280,
    taxidermyFee: 310,
    recommendedWeapon: 'Thunderhead .300 Win Mag / .375 Crown',
    fieldTip: 'Russet-bronze mountain bear charging viciously if only wounded; use Sovereign vitals only.',
  },
  {
    species: 'glacier_goat',
    name: 'Glacier Mountain Goat',
    biome: 'snowy_barren',
    biomeLabel: 'Snowy Alpine Summits',
    sizeClass: 'big',
    baseCoins: 300,
    taxidermyFee: 340,
    recommendedWeapon: 'Thunderhead .300 Win Mag + 12-40x Optic',
    fieldTip: 'Long white winter coat camouflages along wind-scoured cornice rims.',
  },
  {
    species: 'roosevelt_elk',
    name: 'Thunderhead Bull Elk',
    biome: 'hilly_treed',
    biomeLabel: 'Hilly Treed Timberlands',
    sizeClass: 'big',
    baseCoins: 315,
    taxidermyFee: 350,
    recommendedWeapon: 'Thunderhead .338 / .375 Crown',
    fieldTip: 'Heavy-antlered sovereign bulls bugle through cedar & lodgepole ridges across the southern hills.',
  },
  {
    species: 'arctic_caribou',
    name: 'Snowridge Caribou',
    biome: 'snowy_treed',
    biomeLabel: 'Snowy Treed Tundra',
    sizeClass: 'big',
    baseCoins: 330,
    taxidermyFee: 365,
    recommendedWeapon: 'Thunderhead .338 Sovereign',
    fieldTip: 'Broad sweeping antlers graze frosted larch meadows between Watchtower ridge lines.',
  },
  {
    species: 'alpine_ibex',
    name: 'Thunderhead Alpine Ibex',
    biome: 'hilly_barren',
    biomeLabel: 'Scree Hills (Hilly Barren)',
    sizeClass: 'big',
    baseCoins: 355,
    taxidermyFee: 390,
    recommendedWeapon: 'Thunderhead .338 / 12-40x Spire Glass',
    fieldTip: 'Knotted crescent horns skyline along rocky ridgelines — glass with Watchtower telescopes first.',
  },
  {
    species: 'rocky_ram',
    name: 'Sovereign Rocky Ram',
    biome: 'snowy_barren',
    biomeLabel: 'Snowy Alpine Summits',
    sizeClass: 'big',
    baseCoins: 380,
    taxidermyFee: 420,
    recommendedWeapon: 'Thunderhead .375 Crown + 12-40x Glass',
    fieldTip: 'Heavy curled granite-horn rams perched atop snowbound peaks above 65m elevation.',
  },
  {
    species: 'mountain_lion',
    name: 'Crag Mountain Lion',
    biome: 'hilly_barren',
    biomeLabel: 'Scree Hills & Canyons',
    sizeClass: 'big',
    baseCoins: 395,
    taxidermyFee: 430,
    recommendedWeapon: 'Thunderhead .375 Crown / .500 Sovereign Sidearm',
    fieldTip: 'Ambush stalker among rimrock ledges; keep your Sovereign revolver hot-slotted when climbing scree.',
  },
  {
    species: 'grizzly_bear',
    name: 'Thunderhead Silvertip Grizzly',
    biome: 'snowy_barren',
    biomeLabel: 'Snowy Barren Peaks & Passes',
    sizeClass: 'big',
    baseCoins: 440,
    taxidermyFee: 475,
    recommendedWeapon: 'Thunderhead .375 Crown / .500 Sovereign Sidearm',
    fieldTip: 'Colossal apex monarch paying top Alpine Gold. Never engage without native Thunderhead Sovereign weaponry.',
  },
];

const THUNDERHEAD_CONTRACT_POOL: ContractTemplate[] = [
  {
    species: 'goldeneye_duck',
    targetCount: 3,
    tier: 'standard',
    rewardCoins: 320,
    title: 'Central Lake Goldeneye Harvest',
    brief: 'Drop 3 Barrow\'s Goldeneye Ducks over the Giant Lake inlets with shotgun spread.',
  },
  {
    species: 'thunderhead_duck',
    targetCount: 3,
    tier: 'standard',
    rewardCoins: 380,
    title: 'Emerald Drake Flight',
    brief: 'Harvest 3 Thunderhead Emerald Ducks cruising the snowy river tributaries.',
  },
  {
    species: 'hoary_marmot',
    targetCount: 3,
    tier: 'standard',
    rewardCoins: 240,
    title: 'Scree Sentinel Survey',
    brief: 'Spot and harvest 3 Hoary Marmots sunning on barren rocky boulders.',
  },
  {
    species: 'mule_deer',
    targetCount: 2,
    tier: 'trophy',
    rewardCoins: 460,
    title: 'Timber Ridge Forkhorns',
    brief: 'Bring down 2 Rocky Mule Deer across the Hilly Treed slopes.',
  },
  {
    species: 'roosevelt_elk',
    targetCount: 2,
    tier: 'trophy',
    rewardCoins: 620,
    title: 'Sovereign Bull Bugle',
    brief: 'Harvest 2 Thunderhead Bull Elk and dispatch meat via a biome Watchtower.',
  },
  {
    species: 'alpine_ibex',
    targetCount: 2,
    tier: 'trophy',
    rewardCoins: 680,
    title: 'High Scree Crescent Horns',
    brief: 'Scale the barren crags and take 2 trophy Alpine Ibex.',
  },
  {
    species: 'rocky_ram',
    targetCount: 1,
    tier: 'apex',
    rewardCoins: 540,
    title: 'Crown of the Snow Peaks',
    brief: 'Glass the highest snow ridge and harvest 1 Sovereign Rocky Ram.',
  },
  {
    species: 'mountain_lion',
    targetCount: 1,
    tier: 'apex',
    rewardCoins: 580,
    title: 'Canyon Ghost Takedown',
    brief: 'Track and harvest 1 Crag Mountain Lion along the barren shale passes.',
  },
  {
    species: 'grizzly_bear',
    targetCount: 1,
    tier: 'apex',
    rewardCoins: 690,
    title: 'Silvertip Sovereign Bounty',
    brief: 'Anchor 1 Thunderhead Silvertip Grizzly with native Sovereign vitals.',
  },
];

export function getSpeciesAlmanac(reserveId: ReserveId = 'timberline'): SpeciesGuideEntry[] {
  if (reserveId === 'thunderhead_peaks') return THUNDERHEAD_SPECIES_ALMANAC;
  if (reserveId === 'tian_shan') return TIAN_SHAN_SPECIES_ALMANAC;
  return reserveId === 'glacier_basin' ? YUKON_SPECIES_ALMANAC : SPECIES_ALMANAC;
}

export function createContractFromTemplate(
  tpl: ContractTemplate,
  indexSuffix = Math.floor(Math.random() * 9999),
  reserveId: ReserveId = 'timberline'
): HuntingContract {
  const almanac = [
    ...SPECIES_ALMANAC,
    ...YUKON_SPECIES_ALMANAC,
    ...TIAN_SHAN_SPECIES_ALMANAC,
    ...THUNDERHEAD_SPECIES_ALMANAC,
  ];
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
  const sourcePool =
    reserveId === 'thunderhead_peaks'
      ? THUNDERHEAD_CONTRACT_POOL
      : reserveId === 'tian_shan'
        ? TIAN_SHAN_CONTRACT_POOL
        : reserveId === 'glacier_basin'
          ? YUKON_CONTRACT_POOL
          : CONTRACT_POOL;
  const candidates = sourcePool.filter((c) => !excludeSpecies.includes(c.species));
  const pool = candidates.length > 0 ? candidates : sourcePool;
  const tpl = pool[Math.floor(Math.random() * pool.length)];
  return createContractFromTemplate(tpl, Math.floor(Math.random() * 9999), reserveId);
}

export function generateInitialContracts(reserveId: ReserveId = 'timberline'): HuntingContract[] {
  const sourcePool =
    reserveId === 'thunderhead_peaks'
      ? THUNDERHEAD_CONTRACT_POOL
      : reserveId === 'tian_shan'
        ? TIAN_SHAN_CONTRACT_POOL
        : reserveId === 'glacier_basin'
          ? YUKON_CONTRACT_POOL
          : CONTRACT_POOL;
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
