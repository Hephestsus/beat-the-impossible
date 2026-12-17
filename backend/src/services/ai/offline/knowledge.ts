/**
 * Small built-in knowledge base used by the offline judge (no API key configured).
 * It is intentionally limited: real gameplay uses Gemini / OpenRouter.
 *
 * Format: name | aliases (comma) | emoji | power 1-100 | size in meters | tags (comma)
 */
const ITEMS_RAW = `
rock|stone,boulder|🪨|10|0.3|solid,earth,mineral
paper|sheet|📄|8|0.3|soft,flammable
scissors|shears|✂️|9|0.2|blade,metal
pebble||🪨|4|0.02|solid,earth
sand|grain of sand|🏖️|3|0.001|earth
dust|dust particle|🌫️|1|0.00001|earth
water|h2o|💧|14|0.1|water,liquid
ice|ice cube|🧊|12|0.03|water,cold,solid
fire|flame|🔥|16|1|fire,hot
lava|magma|🌋|30|5|fire,hot,earth
steam|vapor|♨️|13|1|water,hot,gas
wind|air,breeze|🌬️|12|10|air
tornado|twister|🌪️|38|500|air,storm,disaster
hurricane|typhoon,cyclone|🌀|45|500000|air,water,storm,disaster
lightning|thunderbolt,thunder|⚡|35|5000|electric,storm,energy
earthquake||🫨|50|100000|earth,disaster
tsunami|tidal wave|🌊|52|100000|water,disaster
flood||🌊|36|10000|water,disaster
volcano||🌋|55|3000|fire,earth,disaster
blizzard|snowstorm|🌨️|34|50000|cold,storm
sword|blade,katana|🗡️|22|1|blade,metal,weapon
knife|dagger|🔪|15|0.25|blade,metal,weapon
axe||🪓|20|0.8|blade,metal,weapon,tool
hammer|sledgehammer|🔨|18|0.4|metal,tool,blunt
shield||🛡️|19|0.8|metal,defense
armor|plate armor|🛡️|23|1.8|metal,defense
gun|pistol,rifle|🔫|30|0.3|weapon,metal
cannon||💣|36|3|weapon,metal,explosive
bomb|grenade,dynamite,tnt|💣|40|0.3|explosive,weapon
tank||🪖|48|8|vehicle,metal,weapon
nuke|nuclear bomb,atomic bomb,nuclear weapon|☢️|75|3|explosive,weapon,radiation
missile|rocket missile|🚀|46|10|explosive,weapon
laser||🔦|33|1|energy,light
magnet||🧲|14|0.1|metal,electric
rust||🟫|13|0.01|chemical
acid||🧪|26|0.1|chemical,liquid
electricity||⚡|28|1|electric,energy
battery||🔋|10|0.05|electric
computer|pc,laptop|💻|24|0.4|tech,electric
internet|the internet|🌐|42|40000000|tech,idea
virus|computer virus|🦠|30|0.0000001|disease,tech
ai|artificial intelligence|🤖|58|1|tech,idea,mind
robot|android|🤖|35|1.8|tech,metal
hacker||🧑‍💻|34|1.7|human,tech,mind
emp|electromagnetic pulse|💥|50|1000|electric,energy,anti-tech
bacteria|germ|🦠|11|0.000002|disease,tiny
antibiotic|antibiotics|💊|25|0.01|medicine
vaccine||💉|33|0.05|medicine
plague|pandemic|☣️|52|1000000|disease,disaster
soap||🧼|12|0.08|chemical,clean
ant||🐜|3|0.005|animal,insect,tiny
spider||🕷️|6|0.02|animal,insect
bee||🐝|5|0.015|animal,insect
mosquito||🦟|4|0.006|animal,insect
mouse||🐭|5|0.08|animal
cat|kitten|🐈|11|0.5|animal
dog|puppy|🐕|12|0.8|animal
snake|cobra,python|🐍|17|2|animal,venom
eagle|hawk|🦅|16|0.9|animal,bird
bear|grizzly|🐻|26|2.2|animal
lion||🦁|27|2.5|animal
tiger||🐅|28|3|animal
shark||🦈|29|5|animal,water
crocodile|alligator|🐊|27|5|animal,water
gorilla||🦍|25|1.8|animal
elephant||🐘|31|6|animal,giant
whale|blue whale|🐋|33|30|animal,water,giant
hippo|hippopotamus|🦛|28|5|animal,water
t-rex|tyrannosaurus,dinosaur|🦖|40|12|animal,giant,ancient
dragon||🐉|60|30|myth,fire,giant
kraken||🐙|57|100|myth,water,giant
godzilla|kaiju|🦖|68|120|myth,giant,radiation
unicorn||🦄|30|2|myth,magic
phoenix||🐦‍🔥|55|3|myth,fire,immortal
vampire|dracula|🧛|36|1.8|undead,myth
werewolf||🐺|35|2|myth,animal
zombie||🧟|20|1.8|undead
ghost|spirit|👻|32|1.8|undead,spirit
garlic||🧄|7|0.05|food,anti-undead
sunlight|sun light|☀️|26|1|light,fire,anti-undead
holy water||💧|29|0.1|water,holy,anti-undead
cross|crucifix|✝️|21|0.3|holy,anti-undead
silver bullet||🔫|31|0.01|metal,weapon,anti-werewolf
wizard|mage,sorcerer|🧙|45|1.8|human,magic,mind
witch||🧙‍♀️|40|1.7|human,magic
magic|sorcery|✨|50|1|magic
knight||🤺|28|1.8|human,metal,weapon
ninja||🥷|30|1.7|human,weapon
army|soldiers|🪖|50|10000|human,weapon
human|person,man,woman|🧑|15|1.7|human,mind
baby||👶|2|0.5|human,cute
teacher||🧑‍🏫|20|1.7|human,mind
mom|mother|👩|35|1.7|human,love
time|time itself|⏳|80|1|abstract,cosmic
death|grim reaper|💀|82|1.8|abstract,cosmic
love||❤️|60|1|abstract,emotion
hope||🕊️|55|1|abstract,emotion
fear||😱|45|1|abstract,emotion,mind
boredom||🥱|25|1|abstract,emotion
idea||💡|40|1|abstract,mind
knowledge|science|📚|57|1|abstract,mind
money|cash|💰|38|0.15|economy
taxes|tax|🧾|44|0.3|economy,bureaucracy
bureaucracy|paperwork|🗂️|46|1|bureaucracy
inflation||📈|47|1|economy
moon||🌕|62|3474000|cosmic,space
earth|planet earth,the earth,planet|🌍|64|12742000|cosmic,space,planet
jupiter||🪐|67|139820000|cosmic,space,planet
sun|the sun|☀️|72|1392700000|cosmic,space,fire,star
star||⭐|71|1392700000|cosmic,space,star
asteroid|meteor,meteorite|☄️|65|1000|cosmic,space,disaster
comet||☄️|63|10000|cosmic,space
supernova||💥|85|1e13|cosmic,space,explosion
black hole||🕳️|90|1e10|cosmic,space,gravity
galaxy|milky way|🌌|88|1e21|cosmic,space
universe|the universe,cosmos|🌌|95|8.8e26|cosmic,space
multiverse||🌀|97|1e30|cosmic
big bang||💥|96|8.8e26|cosmic,explosion
god|a god,deity|🙏|98|1|divine,cosmic
nothing|nothingness,void|⚫|99|0|abstract,cosmic
car|automobile|🚗|25|4.5|vehicle,metal
bus||🚌|27|12|vehicle,metal
train||🚆|32|200|vehicle,metal
airplane|plane,jet|✈️|34|60|vehicle,metal
ship|boat|🚢|33|300|vehicle,water
titanic||🚢|34|269|vehicle,water
iceberg||🧊|38|200|water,cold,giant
house|home|🏠|20|10|building
skyscraper|tower|🏙️|30|400|building
eiffel tower||🗼|30|330|building
wall|great wall|🧱|24|3|building,defense,solid
castle||🏰|33|100|building,defense
city||🏙️|42|20000|building
mountain|everest,mount everest|⛰️|45|8849|earth,giant
ocean|sea|🌊|55|10000000|water,giant
forest||🌲|28|10000|plant
tree||🌳|14|20|plant
termite||🐜|6|0.01|insect,anti-wood
chainsaw||🪚|24|0.8|blade,tool,anti-wood
banana||🍌|4|0.2|food
apple||🍎|4|0.08|food
pizza||🍕|9|0.3|food
salt||🧂|6|0.01|food,anti-slug
slug|snail|🐌|2|0.05|animal
microbe|microorganism|🦠|2|0.000001|tiny
atom||⚛️|8|1e-10|tiny,science
quark||⚛️|9|1e-18|tiny,science
electron||⚛️|8|2.8e-15|tiny,science
cell|human cell|🧫|5|0.00001|tiny
hair|human hair|💇|2|0.0001|tiny
coin||🪙|5|0.025|metal,economy
football field|soccer field|🏟️|10|105|place
football|soccer ball|⚽|4|0.22|sport
olympic pool|swimming pool|🏊|10|50|water,place
country|russia,usa,china,canada|🗺️|50|5000000|place
continent|asia,africa,europe|🗺️|55|10000000|place
`;

export interface KbItem {
  name: string;
  aliases: string[];
  emoji: string;
  power: number;
  size: number;
  tags: string[];
}

export const ITEMS: KbItem[] = ITEMS_RAW.trim()
  .split("\n")
  .map((line) => {
    const [name, aliases, emoji, power, size, tags] = line.split("|");
    return {
      name,
      aliases: aliases ? aliases.split(",") : [],
      emoji,
      power: Number(power),
      size: Number(size),
      tags: tags.split(","),
    };
  });

/** "attacker tag" beats "defender tag", with a short reason. */
export const COUNTERS: [string, string, string][] = [
  ["water", "fire", "puts out"],
  ["fire", "plant", "burns down"],
  ["fire", "flammable", "burns"],
  ["fire", "cold", "melts"],
  ["fire", "undead", "purifies"],
  ["cold", "water", "freezes"],
  ["blade", "soft", "cuts through"],
  ["solid", "blade", "blunts"],
  ["soft", "solid", "wraps around"],
  ["metal", "solid", "smashes"],
  ["chemical", "metal", "corrodes"],
  ["electric", "water", "electrifies"],
  ["electric", "tech", "fries"],
  ["anti-tech", "tech", "shuts down"],
  ["anti-tech", "electric", "knocks out"],
  ["tech", "human", "outsmarts"],
  ["medicine", "disease", "cures"],
  ["clean", "disease", "washes away"],
  ["disease", "human", "infects"],
  ["disease", "animal", "infects"],
  ["anti-undead", "undead", "repels"],
  ["anti-werewolf", "myth", "takes down"],
  ["holy", "undead", "banishes"],
  ["anti-wood", "plant", "chews through"],
  ["anti-slug", "animal", "dissolves"],
  ["weapon", "animal", "defeats"],
  ["explosive", "building", "blows up"],
  ["explosive", "vehicle", "blows up"],
  ["magic", "human", "enchants"],
  ["mind", "animal", "outwits"],
  ["emotion", "human", "overwhelms"],
  ["bureaucracy", "human", "paralyzes"],
  ["economy", "human", "controls"],
  ["gravity", "space", "swallows"],
  ["gravity", "star", "devours"],
  ["cosmic", "earth", "dwarfs"],
  ["disaster", "building", "destroys"],
  ["disaster", "human", "overwhelms"],
  ["storm", "vehicle", "wrecks"],
  ["water", "earth", "erodes"],
  ["earth", "electric", "grounds"],
  ["cute", "emotion", "melts the heart of"],
  ["love", "emotion", "conquers"],
];

/** Words that push an unknown answer's power up or down. */
export const POWER_WORDS: [RegExp, number][] = [
  [/\b(infinite|infinity|omnipotent|everything|all-powerful)\b/, 60],
  [/\b(god|divine|cosmic|universal)\b/, 45],
  [/\b(nuclear|atomic|planet|galactic)\b/, 40],
  [/\b(mega|ultra|super|hyper|giant|gigantic|colossal|titanic)\b/, 18],
  [/\b(big|huge|large|strong|angry|evil|dark)\b/, 8],
  [/\b(tiny|small|little|baby|weak|broken|sad|wet)\b/, -6],
];

export interface Character {
  name: string;
  aliases: string[];
  universe: string;
  emoji: string;
  power: number;
}

const CHARACTERS_RAW = `
Mario||Super Mario|🍄|18
Luigi||Super Mario|🟢|16
Bowser||Super Mario|🐢|30
Pikachu||Pokémon|⚡|22
Mewtwo||Pokémon|🧬|55
Charizard||Pokémon|🔥|35
Link||The Legend of Zelda|🗡️|33
Ganondorf|ganon|The Legend of Zelda|😈|48
Sonic|sonic the hedgehog|Sonic|💨|34
Kirby||Kirby|🌸|45
Pac-Man|pacman|Pac-Man|🟡|12
Master Chief||Halo|🪖|38
Kratos||God of War|🪓|62
Steve|minecraft steve|Minecraft|⛏️|20
Creeper||Minecraft|💥|14
Geralt|geralt of rivia|The Witcher|🐺|40
Doom Slayer|doomguy|Doom|🔫|70
Harry Potter|harry|Harry Potter|⚡|30
Voldemort|lord voldemort|Harry Potter|🐍|50
Dumbledore|albus dumbledore|Harry Potter|🧙|55
Gandalf|gandalf the white|The Lord of the Rings|🧙|60
Sauron||The Lord of the Rings|👁️|72
Frodo|frodo baggins|The Lord of the Rings|💍|10
Gollum||The Lord of the Rings|💍|8
Darth Vader|vader|Star Wars|⚫|58
Yoda|master yoda|Star Wars|🟢|60
Luke Skywalker|luke|Star Wars|🔵|50
Palpatine|emperor palpatine,darth sidious|Star Wars|⚡|65
Iron Man|tony stark|Marvel|🦾|52
Captain America|steve rogers|Marvel|🛡️|42
Thor||Marvel|🔨|72
Hulk|the hulk|Marvel|💚|70
Spider-Man|spiderman,peter parker|Marvel|🕷️|45
Thanos||Marvel|🟣|85
Doctor Strange||Marvel|🌀|78
Scarlet Witch|wanda|Marvel|🔴|82
Deadpool||Marvel|⚔️|48
Wolverine||Marvel|🐾|47
Superman|clark kent|DC|🦸|88
Batman|bruce wayne|DC|🦇|44
Wonder Woman|diana|DC|⭐|70
The Flash|flash|DC|⚡|74
Joker|the joker|DC|🃏|32
Goku|son goku|Dragon Ball|🟠|92
Vegeta||Dragon Ball|👑|88
Naruto|naruto uzumaki|Naruto|🍥|70
Sasuke|sasuke uchiha|Naruto|⚡|69
Saitama|one punch man|One Punch Man|👊|99
Luffy|monkey d luffy|One Piece|🏴‍☠️|75
Eren Yeager|eren|Attack on Titan|🧱|58
Light Yagami|kira|Death Note|📓|35
Gojo|satoru gojo|Jujutsu Kaisen|🕶️|90
Sailor Moon||Sailor Moon|🌙|60
Shrek||Shrek|🧅|30
Elsa||Frozen|❄️|55
Mickey Mouse|mickey|Disney|🐭|25
SpongeBob|spongebob squarepants|SpongeBob|🧽|20
Homer Simpson|homer|The Simpsons|🍩|8
Rick Sanchez|rick|Rick and Morty|🧪|80
Sherlock Holmes|sherlock|Sherlock Holmes|🔍|28
Dracula||Dracula|🧛|45
Godzilla||Godzilla|🦖|78
King Kong||King Kong|🦍|60
John Wick||John Wick|🔫|40
The Terminator|terminator,t-800|The Terminator|🤖|50
Neo||The Matrix|🕶️|83
Optimus Prime||Transformers|🚛|60
Cthulhu||Cthulhu Mythos|🐙|94
`;

export const CHARACTERS: Character[] = CHARACTERS_RAW.trim()
  .split("\n")
  .map((line) => {
    const [name, aliases, universe, emoji, power] = line.split("|");
    return { name, aliases: aliases ? aliases.split(",") : [], universe, emoji, power: Number(power) };
  });

/** Opponents for Character Battle, in rough order of difficulty. */
export const BATTLE_OPPONENTS: { name: string; universe: string; emoji: string }[] = [
  { name: "Pac-Man", universe: "Pac-Man", emoji: "🟡" },
  { name: "Homer Simpson", universe: "The Simpsons", emoji: "🍩" },
  { name: "Pikachu", universe: "Pokémon", emoji: "⚡" },
  { name: "Mario", universe: "Super Mario", emoji: "🍄" },
  { name: "Shrek", universe: "Shrek", emoji: "🧅" },
  { name: "Batman", universe: "DC", emoji: "🦇" },
  { name: "Link", universe: "The Legend of Zelda", emoji: "🗡️" },
  { name: "Geralt of Rivia", universe: "The Witcher", emoji: "🐺" },
  { name: "Spider-Man", universe: "Marvel", emoji: "🕷️" },
  { name: "Darth Vader", universe: "Star Wars", emoji: "⚫" },
  { name: "Gandalf", universe: "The Lord of the Rings", emoji: "🧙" },
  { name: "Naruto", universe: "Naruto", emoji: "🍥" },
  { name: "Thor", universe: "Marvel", emoji: "🔨" },
  { name: "Kratos", universe: "God of War", emoji: "🪓" },
  { name: "Doom Slayer", universe: "Doom", emoji: "🔫" },
  { name: "Thanos", universe: "Marvel", emoji: "🟣" },
  { name: "Superman", universe: "DC", emoji: "🦸" },
  { name: "Goku", universe: "Dragon Ball", emoji: "🟠" },
  { name: "Cthulhu", universe: "Cthulhu Mythos", emoji: "🐙" },
  { name: "Saitama", universe: "One Punch Man", emoji: "👊" },
];

/** Infinite Craft recipes for the offline judge (order-independent). */
const RECIPES_RAW = `
water+fire=Steam|♨️|A hissing cloud of hot vapor.
water+earth=Mud|🟫|Squishy, messy and great for building.
fire+earth=Lava|🌋|Molten rock that glows menacingly.
air+fire=Smoke|💨|Grey and drifting, it gets everywhere.
air+water=Rain|🌧️|Water that falls from the sky.
air+earth=Dust|🌫️|Tiny bits of earth carried by the wind.
water+water=Lake|🏞️|A calm body of fresh water.
fire+fire=Inferno|🔥|An unstoppable blaze.
earth+earth=Mountain|⛰️|Very big pile of earth.
air+air=Wind|🌬️|Moving air with an attitude.
lava+water=Stone|🪨|Lava cooled into solid rock.
lava+air=Stone|🪨|Lava cooled in the breeze.
mud+fire=Brick|🧱|Baked mud, ready for building.
brick+brick=Wall|🧱|Bricks stacked with purpose.
wall+wall=House|🏠|Four walls and a roof.
house+house=Village|🏘️|A cozy cluster of homes.
village+village=City|🏙️|Busy, loud and full of people.
stone+fire=Metal|⚙️|Ore smelted out of stone.
metal+fire=Sword|🗡️|Forged steel with a sharp edge.
stone+stone=Wall|🧱|A sturdy stack of rocks.
rain+earth=Plant|🌱|Life sprouting from wet soil.
plant+plant=Garden|🪴|Lots of plants living together.
plant+fire=Ash|⚱️|What is left after a plant burns.
plant+water=Swamp|🐊|Soggy, green and suspicious.
lake+plant=Algae|🟢|Slimy green life on the water.
swamp+lightning=Life|🧬|The spark of living things.
rain+air=Storm|⛈️|Rain plus wind equals trouble.
storm+fire=Lightning|⚡|A crackling bolt of energy.
storm+storm=Hurricane|🌀|A storm that refuses to stop.
mountain+fire=Volcano|🌋|A mountain with an angry heart.
water+wind=Wave|🌊|Water pushed into motion.
wave+wave=Ocean|🌊|Endless water.
life+earth=Human|🧑|A curious creature made of clay and spark.
life+water=Fish|🐟|Life that prefers swimming.
life+air=Bird|🐦|Life that took to the skies.
human+metal=Tool|🔧|Humans learned to shape the world.
human+fire=Cooking|🍳|Humans discovered dinner.
tool+metal=Machine|⚙️|Gears that work for you.
machine+lightning=Electricity|🔌|Power on demand.
electricity+machine=Computer|💻|A machine that thinks fast.
computer+computer=Internet|🌐|Computers gossiping with each other.
internet+human=Social Media|📱|Endless scrolling.
human+human=Family|👨‍👩‍👧|More humans, more love.
fish+fire=Grilled Fish|🐟|Dinner is served, slightly smoky.
bird+fire=Phoenix|🐦‍🔥|A bird reborn from flames.
fire+lizard=Dragon|🐉|A lizard with a fiery temper.
life+swamp=Lizard|🦎|A cold-blooded survivor.
ocean+life=Whale|🐋|The gentle giant of the sea.
stone+air=Sand|🏖️|Rock worn down by wind.
sand+fire=Glass|🪟|Melted sand turned transparent.
glass+sand=Hourglass|⏳|Measures time grain by grain.
hourglass+life=Time|⏰|The thing nobody has enough of.
`;

export const RECIPES = new Map<string, { result: string; emoji: string; description: string }>();
for (const line of RECIPES_RAW.trim().split("\n")) {
  const [combo, emoji, description] = line.split("|");
  const [pair, result] = combo.split("=");
  const key = pair.split("+").map((s) => s.trim()).sort().join("+");
  RECIPES.set(key, { result, emoji, description });
}
