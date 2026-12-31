import type { BusStop, CatalogItem, CharacterDefinition, CharacterId, DistrictScene, EncounterScript, JobDefinition, MissionDefinition, SocialPersonId, TrainingDefinition, VehicleDefinition } from "./types";

export const CHARACTERS: CharacterDefinition[] = [
  {
    id: "amara",
    name: "AMARA",
    title: "La créative",
    description: "Mode, photographie, communication et entrepreneuriat. Elle voit le style partout.",
    perkName: "Œil mode",
    perkDescription: "+2 de réputation à chaque achat vestimentaire.",
    colors: { background: "#f2c14e", accent: "#f4d35e", skin: "#7a4a32", hair: "#171717", outfit: "#f4d35e", secondary: "#315b7d" },
  },
  {
    id: "malik",
    name: "MALIK",
    title: "L'ambitieux",
    description: "Commerce, sport, management et développement professionnel. Il vise toujours plus haut.",
    perkName: "Business",
    perkDescription: "+10 % de crédits sur les missions rémunérées.",
    colors: { background: "#2a9d8f", accent: "#80ed99", skin: "#5b3526", hair: "#151515", outfit: "#2a9d8f", secondary: "#e9c46a" },
  },
  {
    id: "noah",
    name: "NOAH",
    title: "Le stratège",
    description: "Technologie, innovation, études et métiers du numérique. Il anticipe chaque mouvement.",
    perkName: "Optimisation",
    perkDescription: "Le repos restaure 10 points d'énergie supplémentaires.",
    colors: { background: "#6c63ff", accent: "#a5d8ff", skin: "#8c5a3c", hair: "#202020", outfit: "#6c63ff", secondary: "#ffd166" },
  },
];

export const CATALOG: CatalogItem[] = [
  { id: "tshirt-base", name: "T-shirt Essentiel", description: "Ta première tenue, simple et confortable.", price: 0, slot: "top", color: "#f4f1e8", icon: "shirt", shop: false },
  { id: "casquette-wouri", name: "Casquette Wouri", description: "Une casquette jaune inspirée des bords du fleuve.", price: 800, slot: "accessory", color: "#f4d35e", icon: "cap", shop: true },
  { id: "sneakers-kiri", name: "Sneakers Kiri", description: "Des baskets blanches pour arpenter la ville.", price: 1800, slot: "shoes", color: "#f4f1e8", icon: "shoe", shop: true },
  { id: "sac-bonanjo", name: "Sac Bonanjo", description: "Un sac compact avec une touche turquoise.", price: 1200, slot: "bag", color: "#2a9d8f", icon: "bag", shop: true },
  { id: "veste-bonanjo", name: "Veste Bonanjo", description: "Une veste corail pour les soirées en ville.", price: 2500, slot: "top", color: "#e76f51", icon: "jacket", shop: true },
  { id: "lunettes-horizon", name: "Lunettes Horizon", description: "Des lunettes noires, prêtes pour le grand large.", price: 950, slot: "accessory", color: "#1d3557", icon: "glasses", shop: true },
  { id: "baton-marche", name: "Bâton de marche", description: "Un bâton solide pour se défendre sans blesser. Bonus de riposte léger.", price: 800, slot: "weapon", color: "#8d5524", icon: "stick", shop: true },
  { id: "pistolet-impulsion", name: "Pistolet à impulsion", description: "Arme non létale stylisée : étourdit l’agresseur quelques secondes. Bonus de riposte fort.", price: 6000, slot: "weapon", color: "#2b2d42", icon: "pistol", shop: true },
  { id: "colis-express", name: "Colis express", description: "Le colis à livrer à Aïcha au Studio Nomad.", price: 0, slot: "mission", color: "#d98e32", icon: "package", shop: false },
];

export const JOBS: JobDefinition[] = [
  {
    id: "livreur",
    name: "Livreur express",
    company: "Wouri Logistics",
    description: "Des livraisons sur le terrain pour gagner ses premiers crédits stables.",
    baseSalary: 1200,
    requiredLevel: 1,
    energyCost: 20,
    interview: {
      question: "Comment gères-tu une livraison urgente ?",
      answers: [
        { id: "plan", text: "Je priorise le trajet et je préviens le client.", correct: true },
        { id: "rush", text: "Je pars immédiatement sans vérifier le colis.", correct: false },
        { id: "wait", text: "J’attends que le client appelle.", correct: false },
      ],
    },
  },
  {
    id: "assistant-mode",
    name: "Assistant mode",
    company: "Maison & Mode",
    description: "Tu aides Léa avec les collections, les photos et les clients.",
    baseSalary: 1800,
    requiredLevel: 2,
    requiredSkill: "communication",
    energyCost: 20,
    interview: {
      question: "Un client veut un look pour ce soir. Que fais-tu ?",
      answers: [
        { id: "listen", text: "J’écoute son style et je propose deux looks.", correct: true },
        { id: "expensive", text: "Je lui vends toujours l’article le plus cher.", correct: false },
        { id: "decide", text: "Je décide à sa place sans lui parler.", correct: false },
      ],
    },
  },
  {
    id: "technicien",
    name: "Technicien digital",
    company: "Studio Nomad",
    description: "Tu développes des outils numériques pour les créateurs de Douala.",
    baseSalary: 3500,
    requiredLevel: 3,
    requiredSkill: "numerique",
    energyCost: 25,
    interview: {
      question: "Un site met plusieurs secondes à charger. Par où commences-tu ?",
      answers: [
        { id: "measure", text: "Je mesure les temps et j’identifie le goulot.", correct: true },
        { id: "rewrite", text: "Je réécris tout le site sans diagnostic.", correct: false },
        { id: "ignore", text: "J’ignore le problème.", correct: false },
      ],
    },
  },
  {
    id: "teleconseiller",
    name: "Téléconseiller",
    company: "Wouri Contact",
    description: "Tu réponds aux appels des clients et règles leurs problèmes au téléphone.",
    baseSalary: 1000,
    requiredLevel: 1,
    requiredSkill: "communication",
    energyCost: 20,
    interview: {
      question: "Un client appelle, furieux à cause d’un colis en retard. Ta première réponse ?",
      answers: [
        { id: "listen", text: "Je l’écoute jusqu’au bout et je reformule son problème.", correct: true },
        { id: "hangup", text: "Je lui raccroche au nez.", correct: false },
        { id: "notmine", text: "Je lui dis que ce n’est pas mon service.", correct: false },
      ],
    },
  },
  {
    id: "vendeur",
    name: "Vendeur",
    company: "Marché Central Boutiques",
    description: "Tu accueilles les clients, tu conseilles et tu encaisses au comptoir.",
    baseSalary: 1400,
    requiredLevel: 1,
    energyCost: 20,
    interview: {
      question: "Un client entre sans savoir ce qu’il veut. Que fais-tu ?",
      answers: [
        { id: "ask", text: "Je lui demande son besoin et je lui montre deux options.", correct: true },
        { id: "ignore", text: "Je le laisse seul sans rien dire.", correct: false },
        { id: "pushy", text: "Je lui impose le produit le plus cher.", correct: false },
      ],
    },
  },
  {
    id: "chauffeur",
    name: "Chauffeur",
    company: "Akwa Express",
    description: "Tu conduis des passagers entre les quartiers. La sécurité passe avant tout.",
    baseSalary: 2000,
    requiredLevel: 2,
    energyCost: 25,
    interview: {
      question: "Un passager veut un trajet dangereux pour gagner du temps. Que fais-tu ?",
      answers: [
        { id: "safe", text: "Je propose la route sûre et j’explique pourquoi.", correct: true },
        { id: "fast", text: "J’accélère sans réfléchir.", correct: false },
        { id: "refuse", text: "Je refuse de répondre.", correct: false },
      ],
    },
  },
  {
    id: "receptionniste",
    name: "Réceptionniste",
    company: "Hôtel Wouri",
    description: "Tu accueilles les visiteurs, gères l’agenda et réponds au téléphone de l’hôtel.",
    baseSalary: 1600,
    requiredLevel: 2,
    requiredSkill: "communication",
    energyCost: 20,
    interview: {
      question: "Un visiteur arrive sans rendez-vous et l’agenda est plein. Que fais-tu ?",
      answers: [
        { id: "slots", text: "Je vérifie les créneaux et je propose un rappel.", correct: true },
        { id: "send", text: "Je le renvoie sans explication.", correct: false },
        { id: "wait", text: "Je le fais attendre sans dire quand.", correct: false },
      ],
    },
  },
  {
    id: "comptable",
    name: "Comptable",
    company: "Cabinet Bonanjo",
    description: "Tu tiens les comptes, rapproches les relevés et prépares les déclarations.",
    baseSalary: 4000,
    requiredLevel: 3,
    requiredSkill: "management",
    energyCost: 25,
    interview: {
      question: "Une facture ne correspond pas au relevé bancaire. Par où commences-tu ?",
      answers: [
        { id: "match", text: "Je rapproche ligne par ligne pour trouver l’écart.", correct: true },
        { id: "fix", text: "Je corrige le total sans vérifier.", correct: false },
        { id: "wait", text: "Je classe la facture et j’attends.", correct: false },
      ],
    },
  },
];

export const TRAININGS: TrainingDefinition[] = [
  {
    id: "communication",
    name: "Communication professionnelle",
    description: "Écoute, présentation et relation client. Débloque le poste d’assistant mode.",
    cost: 800,
    minutes: 60,
    xp: 20,
    energyCost: 5,
  },
  {
    id: "numerique",
    name: "Fondamentaux du numérique",
    description: "Bases techniques pour viser les métiers du digital.",
    cost: 1500,
    minutes: 120,
    xp: 30,
    energyCost: 10,
  },
  {
    id: "management",
    name: "Management d’équipe",
    description: "Compétence requise pour accéder au rang 3.",
    cost: 2500,
    minutes: 120,
    xp: 40,
    energyCost: 10,
  },
];

export const SOCIAL_PEOPLE: Array<{ id: SocialPersonId; name: string; role: string; color: string }> = [
  { id: "kevin", name: "Kevin", role: "Ami de quartier", color: "#80ed99" },
  { id: "lea", name: "Léa", role: "Passionnée de mode", color: "#e76f51" },
  { id: "aicha", name: "Aïcha", role: "Mentor créative", color: "#f4d35e" },
];

export const ITEM_BY_ID = Object.fromEntries(CATALOG.map((item) => [item.id, item])) as Record<string, CatalogItem>;
export const CHARACTER_BY_ID = Object.fromEntries(CHARACTERS.map((character) => [character.id, character])) as Record<CharacterId, CharacterDefinition>;
export const JOB_BY_ID = Object.fromEntries(JOBS.map((job) => [job.id, job])) as Record<string, JobDefinition>;
export const TRAINING_BY_ID = Object.fromEntries(TRAININGS.map((training) => [training.id, training])) as Record<string, TrainingDefinition>;
// Lines spoken to the player, by relationship tier (below 20, 20–49, 50–79, 80 and above).
// Talking several times rotates through the lines of the current tier.
export const SOCIAL_TIERS = ["Connaissance", "Ami", "Ami proche", "Amitié solide"] as const;
export const SOCIAL_LINES: Record<SocialPersonId, string[][]> = {
  aicha: [
    ["« Ah, tu es le livreur dont on m’a parlé ? Ponctuel, j’espère. »", "« Le Studio Nomad, c’est d’abord de la rigueur. Le reste viendra. »"],
    ["« Tu as l’œil. Regarde la lumière sur le mur du marché, c’est une photo qui attend. »", "« Quand un client hésite, ne vends pas la robe. Vends l’envie de la porter. »"],
    ["« Je te confie un projet pour l’exposition. Tu me montres ce que tu vaux. »", "« Tu as tenu parole sur chaque livraison. C’est rare à Bonanjo. »"],
    ["« Ensemble, on peut ouvrir un atelier à Akwa. Ta marque, mon réseau. »", "« Dans dix ans, on parlera de notre studio comme d’une référence de Douala. »"],
  ],
  kevin: [
    ["« Salut, tu es nouveau sur la place ? Ici, tout le monde se connaît. »", "« Si tu cherches un bon plan, demande-moi. Je connais chaque arrêt de bus. »"],
    ["« Le bus de Deido est souvent en retard le matin, pars tôt. »", "« Tu as vu le trafic sur la route ? Les cars s’arrêtent n’importe où. »"],
    ["« Tu sais, si on a un problème dans la rue, je suis là. Pas besoin de te battre. »", "« Un ami, c’est quelqu’un qui te prévient avant que ça tourne mal. »"],
    ["« Viens, on fait un tour au marché. Je te présente tout le monde. »", "« Un jour, on montera un petit projet ensemble, toi et moi. »"],
  ],
  lea: [
    ["« Tu t’habilles comme quelqu’un qui va au travail. Pas mal, mais tu peux mieux faire. »", "« Bonanjo, c’est la vitrine. Il faut savoir s’y montrer. »"],
    ["« Il y a une boutique à Akwa qui fait des pièces superbes. Je te l’ai notée. »", "« Ta veste est bien. Essaie avec la casquette Wouri, ça change tout. »"],
    ["« On devrait sortir ensemble un soir. Un vrai dîner, pas juste un café. »", "« Tu as du goût. Ça se voit, même dans ton sac. »"],
    ["« Je prépare un défilé de quartier. Tu veux être dans les coulisses avec moi ? »", "« Franchement, tu es la personne à qui je fais le plus confiance pour un avis. »"],
  ],
};

export function socialTierIndex(relationship: number) {
  if (relationship >= 80) return 3;
  if (relationship >= 50) return 2;
  if (relationship >= 20) return 1;
  return 0;
}

export const SOCIAL_PERSON_BY_ID = Object.fromEntries(SOCIAL_PEOPLE.map((person) => [person.id, person])) as Record<SocialPersonId, { id: SocialPersonId; name: string; role: string; color: string }>;

export const VEHICLES: VehicleDefinition[] = [
  { id: "velo", name: "Vélo", description: "Rapide en ville, sans carburant. S’use vite sur les pistes.", price: 15000, speedMultiplier: 1.6, color: "#80ed99", needsFuel: false, fuelPer1000: 0, wearPer1000: 0.15 },
  { id: "moto", name: "Moto", description: "Très rapide, mais consomme de l’essence.", price: 60000, speedMultiplier: 2.3, color: "#e76f51", needsFuel: true, fuelPer1000: 0.8, wearPer1000: 0.3 },
];
export const VEHICLE_BY_ID = Object.fromEntries(VEHICLES.map((vehicle) => [vehicle.id, vehicle])) as Record<string, VehicleDefinition>;

// Bus line: passengers board at a stop and ride to another stop on the same line.
export const BUS = {
  baseFare: 150,
  extraStopFare: 75,
  minutesPerStop: 5,
};
export const FUEL_PRICE = 120; // credits per fuel point
export const REPAIR_PRICE = 150; // credits per condition point
export const MAX_SKILL_LEVEL = 10;

// Bus line in order along the city: the stops are on the avenue or the sidewalk.
export const BUS_STOPS: BusStop[] = [
  { id: "stop-bonanjo", name: "Arrêt Bonanjo", district: "Bonanjo", x: 760, y: 640 },
  { id: "stop-centre", name: "Arrêt Place du Wouri", district: "Centre", x: 1000, y: 820 },
  { id: "stop-akwa", name: "Arrêt Akwa", district: "Akwa", x: 560, y: 1150 },
  { id: "stop-route", name: "Arrêt Route de l’Ouest", district: "Route de l’Ouest", x: 2300, y: 640 },
  { id: "stop-bonamoussadi", name: "Arrêt Bonamoussadi", district: "Bonamoussadi", x: 2980, y: 640 },
  { id: "stop-deido", name: "Arrêt Deido", district: "Deido", x: 4560, y: 640 },
];
export const BUS_STOP_BY_ID = Object.fromEntries(BUS_STOPS.map((stop) => [stop.id, stop])) as Record<string, BusStop>;

export const WORLD = { width: 5000, height: 1400 };
export const START_POSITION = { x: 1100, y: 580 };
export const MISSION_REWARD = 3000;
export const MISSION_XP = 60;

export const LOCATIONS = [
  { id: "aicha", name: "Studio Nomad", district: "Bonanjo", x: 465, y: 550 },
  { id: "boutique", name: "Maison & Mode", district: "Bonanjo", x: 1495, y: 550 },
  { id: "kevin", name: "Place du Wouri", district: "Centre-ville", x: 1210, y: 1000 },
  { id: "emploi", name: "Agence Emploi", district: "Bonanjo", x: 775, y: 550 },
  { id: "restaurant", name: "Maquis du Wouri", district: "Akwa", x: 775, y: 1120 },
  { id: "maison", name: "Résidence Wouri", district: "Akwa", x: 450, y: 1120 },
  { id: "marche", name: "Marché Central", district: "Akwa", x: 1500, y: 1100 },
  { id: "aeroport", name: "Aéroport international", district: "Douala", x: 1790, y: 1100 },
  { id: "bonamoussadi", name: "Marché de Bonamoussadi", district: "Bonamoussadi", x: 2980, y: 540 },
  { id: "deido", name: "Pharmacie de Deido", district: "Deido", x: 4460, y: 1110 },
  { id: "station", name: "Station du Wouri", district: "Route de l’Ouest", x: 2310, y: 530 },
  { id: "garage", name: "Garage de Deido", district: "Deido", x: 4820, y: 1110 },
] as const;

// Ambient visits: each building opens a short scene with optional paid choices and effects.
export const DISTRICT_SCENES: Record<string, DistrictScene> = {
  bonamoussadi: {
    eyebrow: "MARCHÉ DE BONAMOUSSADI",
    title: "Le marché de la zone nord-est",
    intro: "Les commerçantes crient les prix du plantain, des arachides et du poisson fumé. Un joueur de tam-tam fait vibrer toute l’allée.",
    options: [
      { id: "fruits", label: "Acheter des fruits frais (400 cr)", cost: 400, minutes: 20, effects: { energy: 12, mood: 5 }, sound: "coin", reply: "Mangue sucrée et ananas. Tu te sens plus léger." },
      { id: "tam-tam", label: "Écouter le joueur de tam-tam", cost: 0, minutes: 15, effects: { mood: 10, xp: 5 }, sound: "blip", reply: "Le rythme te gagne. Une femme se met à danser à côté de toi." },
      { id: "vendeuse", label: "Discuter avec la vendeuse de poisson", cost: 0, minutes: 10, effects: { reputation: 3, mood: 3 }, sound: "blip", reply: "« Tu es du quartier ? Passe nous voir plus souvent ! »" },
    ],
  },
  deido: {
    eyebrow: "PHARMACIE DE DEIDO",
    title: "Une pharmacie près du port",
    intro: "L’odeur de la mer et du poisson grillé remplit la rue. Le pharmacien range des boîtes derrière un comptoir en bois.",
    options: [
      { id: "remede", label: "Acheter un remède contre la fatigue (600 cr)", cost: 600, minutes: 10, effects: { energy: 20 }, sound: "coin", reply: "Le pharmacien te glisse une notice en français simple. Tu te sens plus vif." },
      { id: "conseil", label: "Demander un conseil", cost: 0, minutes: 10, effects: { mood: 5, reputation: 2 }, sound: "blip", reply: "« Garde ton calme et ne montre jamais tout ton argent. »" },
      { id: "check", label: "Faire un contrôle de santé (1500 cr)", cost: 1500, minutes: 30, effects: { energy: 15, mood: 8 }, sound: "coin", reply: "Tout est en ordre. Tu repars avec une bonne mine." },
    ],
  },
};

// Street encounters: each script has a speaker and one reply per choice and outcome.
export const ENCOUNTER_SCRIPTS: EncounterScript[] = [
  {
    attacker: "Un jeune",
    title: "Un jeune te bloque le passage",
    text: "« Hé, frère ! Ta monnaie, là. Ça ne prend pas longtemps. » Ses copains observent de loin.",
    replies: {
      pay: { success: "", failure: "", neutral: "« Merci, grand frère ! » Il disparaît dans la foule." },
      talk: { success: "« Ah bon, tu es du quartier ? Bon, on se revoit. » Il s’éloigne en riant.", failure: "« Tu te moques de moi ? » Il te suit encore un moment.", neutral: "" },
      weapon: { success: "« Aïe ! Ça va, ça va ! » Il se relève et file sans demander son reste.", failure: "« Tu crois que tu peux me toucher ? » Il t’arrache 400 crédits et court.", neutral: "" },
      flee: { success: "« Reviens ! » Tu es déjà loin.", failure: "Il te rattrape au coin de la rue et prend 150 crédits.", neutral: "" },
    },
  },
  {
    attacker: "Un vendeur",
    title: "Un vendeur insiste",
    text: "Il veut te vendre un téléphone « presque neuf » et te suit sur trois mètres en parlant sans s’arrêter.",
    replies: {
      pay: { success: "", failure: "", neutral: "« Pour toi, c’est bon. » Il te laisse 300 crédits de moins et s’éloigne." },
      talk: { success: "« D’accord, d’accord, une autre fois, patron ! »", failure: "« Tu vas regretter ! » Il te suit encore dix mètres.", neutral: "" },
      weapon: { success: "Il recule les bras levés. « Pas de problème, pas de problème ! »", failure: "Il esquive et te vole 400 crédits au passage.", neutral: "" },
      flee: { success: "Il crie dans ton dos, puis abandonne.", failure: "Il te rattrape et prend 150 crédits.", neutral: "" },
    },
  },
  {
    attacker: "Un type à moto",
    title: "Un type à moto",
    text: "Il frôle ton épaule en passant et tente de t’arracher ton sac. Son moteur gronde derrière toi.",
    replies: {
      pay: { success: "", failure: "", neutral: "Il prend l’argent sans ralentir et file vers le marché." },
      talk: { success: "« Pardon, pardon ! » Il repart sans insister.", failure: "Il revient en klaxonnant et frôle ton sac une deuxième fois.", neutral: "" },
      weapon: { success: "Il perd l’équilibre et s’arrête dans un nuage de poussière.", failure: "Il t’esquive et emporte 400 crédits dans sa course.", neutral: "" },
      flee: { success: "Il n’aime pas courir après toi. Il repart.", failure: "Il te coupe la route et prend 150 crédits.", neutral: "" },
    },
  },
  {
    attacker: "Une vendeuse de cartes",
    title: "Une vendeuse de cartes",
    text: "« Carte de recharge, pas cher ! Allez, prends-en deux, je te fais un prix d’ami. »",
    replies: {
      pay: { success: "", failure: "", neutral: "« Merci, tu es un vrai ami ! » Elle te glisse une carte et repart." },
      talk: { success: "« Ah, tu n’as pas besoin ? Pas de souci, bonne journée ! »", failure: "« Tu fais le fier ? » Elle crie un moment dans ton dos.", neutral: "" },
      weapon: { success: "Elle lâche ses cartes et court. Tu ramasses une carte par terre.", failure: "Elle t’esquive et ses copains te prennent 400 crédits.", neutral: "" },
      flee: { success: "Elle rit et retourne à son étal.", failure: "Elle t’insulte et te suit jusqu’au carrefour, puis prend 150 crédits.", neutral: "" },
    },
  },
  {
    attacker: "Un faux guide",
    title: "Un faux guide",
    text: "« Tu cherches quelque chose ? Je connais tous les raccourcis de Bonamoussadi. Juste cinq cents francs. »",
    replies: {
      pay: { success: "", failure: "", neutral: "« Suis-moi, je te montre le raccourci ! » Il te mène dans la mauvaise rue, puis disparaît." },
      talk: { success: "« Tu connais déjà le quartier ? Bien ! » Il s’en va en hochant la tête.", failure: "« Tu ne me crois pas ? » Il te suit à pas pressés.", neutral: "" },
      weapon: { success: "Il tombe en arrière en lâchant son carnet de faux plans.", failure: "Il esquive et prend 400 crédits à ton portefeuille ouvert.", neutral: "" },
      flee: { success: "Il ne court pas plus vite que toi.", failure: "Il te rattrape et prend 150 crédits, sans se fâcher.", neutral: "" },
    },
  },
  {
    attacker: "Un homme pressé",
    title: "Un homme pressé",
    text: "Il te bouscule en courant vers l’arrêt, puis revient en criant qu’il a raté son bus. Il tend la main.",
    replies: {
      pay: { success: "", failure: "", neutral: "« Merci, mon frère, tu me sauves ! » Il court vers l’arrêt." },
      talk: { success: "« Ah, je vais attendre le suivant alors. » Il s’assied sur le banc.", failure: "« Tu n’as pas de cœur ! » Il te bloque le passage un moment.", neutral: "" },
      weapon: { success: "Il trébuche et s’assoit sur le trottoir, surpris.", failure: "Il t’écarte d’un geste et emporte 400 crédits.", neutral: "" },
      flee: { success: "Il a déjà raté son bus, il ne s’acharne pas.", failure: "Il te suit jusqu’au bus et prend 150 crédits au passage.", neutral: "" },
    },
  },
];

// Bus route: the line runs along the avenue, and the Akwa stop is on the southern road.
export const BUS_PATH_Y = 735;

// Missions: story chapter 1 runs in order; daily, career and social missions are taken from the board.
export const MISSIONS: MissionDefinition[] = [
  { id: "s1", kind: "story", title: "Première livraison", description: "Parle à Aïcha, récupère le colis au Marché Central et livre-le au Studio Nomad.", place: "Studio Nomad · Marché Central", goal: { stat: "counter:delivery", target: 1 }, requires: [{ stat: "counter:social:aicha:talk", target: 1 }], reward: { credits: 0, xp: 60, reputation: 5 }, difficulty: 1 },
  { id: "s2", kind: "story", title: "Premier poste", description: "Passe un entretien à l’Agence Emploi et décroche ton premier poste.", place: "Agence Emploi · Bonanjo", goal: { stat: "job", target: 1 }, reward: { credits: 1500, xp: 40 }, difficulty: 1 },
  { id: "s3", kind: "story", title: "Découvrir Deido", description: "Prends le bus jusqu’à Deido et choisis une option à la pharmacie.", place: "Pharmacie de Deido", goal: { stat: "counter:district:deido", target: 1 }, reward: { credits: 1000, xp: 30 }, difficulty: 2 },
  { id: "s4", kind: "story", title: "Premier véhicule", description: "Achète un vélo ou une moto à l’arrêt de bus.", place: "Arrêt de bus · Place du Wouri", goal: { stat: "vehicles", target: 1 }, reward: { credits: 1000, xp: 30 }, difficulty: 2 },
  { id: "s5", kind: "story", title: "Une semaine à l’Agence", description: "Travaille trois journées pour ta carrière.", place: "Agence Emploi · Bonanjo", goal: { stat: "shifts", target: 3 }, reward: { credits: 2500, xp: 50 }, difficulty: 2 },
  { id: "d1", kind: "daily", title: "Courses au marché", description: "Achète des fruits frais au marché de Bonamoussadi.", place: "Marché de Bonamoussadi", goal: { stat: "counter:district:bonamoussadi:fruits", target: 1 }, reward: { credits: 1200, xp: 10 }, difficulty: 1 },
  { id: "d2", kind: "daily", title: "Remède pour la voisine", description: "Achète un remède à la pharmacie de Deido.", place: "Pharmacie de Deido", goal: { stat: "counter:district:deido:remede", target: 1 }, reward: { credits: 1000, xp: 10 }, difficulty: 1 },
  { id: "d3", kind: "daily", title: "Trajet express", description: "Fais deux trajets en bus dans la journée.", place: "Lignes de bus", goal: { stat: "counter:bus", target: 2 }, reward: { credits: 800, xp: 10 }, difficulty: 1 },
  { id: "c1", kind: "career", title: "Rang à gagner", description: "Atteins le rang 2 dans ton poste.", place: "Agence Emploi · Bonanjo", goal: { stat: "rank", target: 2 }, reward: { credits: 3000, xp: 80 }, difficulty: 3 },
  { id: "so1", kind: "social", title: "Sortie avec Léa", description: "Organise une sortie avec Léa.", place: "Maison & Mode", goal: { stat: "counter:social:lea:outing", target: 1 }, reward: { credits: 1500, xp: 20, reputation: 3 }, difficulty: 2 },
  { id: "so2", kind: "social", title: "Bavarder avec Kevin", description: "Parle deux fois à Kevin.", place: "Place du Wouri", goal: { stat: "counter:social:kevin:talk", target: 2 }, reward: { credits: 600, xp: 10 }, difficulty: 1 },
];
export const MISSION_BY_ID = Object.fromEntries(MISSIONS.map((mission) => [mission.id, mission])) as Record<string, MissionDefinition>;
export const MAX_ACTIVE_MISSIONS = 3;
