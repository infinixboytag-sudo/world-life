import type { CatalogItem, CharacterDefinition, CharacterId, JobDefinition, SocialPersonId, TrainingDefinition, VehicleDefinition } from "./types";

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
    baseSalary: 2400,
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
export const SOCIAL_PERSON_BY_ID = Object.fromEntries(SOCIAL_PEOPLE.map((person) => [person.id, person])) as Record<SocialPersonId, { id: SocialPersonId; name: string; role: string; color: string }>;

export const VEHICLES: VehicleDefinition[] = [
  { id: "velo", name: "Vélo", description: "Rapide en ville, sans carburant.", price: 15000, speedMultiplier: 1.6, color: "#80ed99" },
  { id: "moto", name: "Moto", description: "Très rapide. Plus chère, plus de liberté.", price: 60000, speedMultiplier: 2.3, color: "#e76f51" },
];
export const VEHICLE_BY_ID = Object.fromEntries(VEHICLES.map((vehicle) => [vehicle.id, vehicle])) as Record<string, VehicleDefinition>;

// Bus line: the stop is in the centre; a ride drops the player next to a destination.
export const BUS = {
  fare: 150,
  minutes: 15,
  destinations: ["emploi", "boutique", "maison", "restaurant", "marche", "bonamoussadi", "deido"] as const,
};

export const WORLD = { width: 2640, height: 1400 };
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
  { id: "bonamoussadi", name: "Marché de Bonamoussadi", district: "Bonamoussadi", x: 2280, y: 540 },
  { id: "deido", name: "Pharmacie de Deido", district: "Deido", x: 2280, y: 1110 },
  { id: "bus", name: "Arrêt de bus", district: "Centre", x: 1000, y: 820 },
] as const;
