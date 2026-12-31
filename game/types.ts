export type CharacterId = "amara" | "malik" | "noah";
export type ItemSlot = "top" | "shoes" | "bag" | "accessory" | "weapon" | "mission";
export type DriveStat = "driving" | "defense";
export type EncounterChoice = "pay" | "talk" | "weapon" | "flee";
export type EncounterOutcome = "success" | "failure" | "neutral";
export type CrashKind = "car" | "pedestrian" | "walker";
export type MissionStatus = "available" | "toPickup" | "toDeliver" | "completed";
export type SocialActivity = "talk" | "outing" | "event";
export type SocialPersonId = "kevin" | "lea" | "aicha";

export interface CareerState {
  jobId: string | null;
  rank: number;
  shifts: number;
  performance: number; // 0–100, starts at 50 when hired; a dismissal happens at 0
  lates: number; // shifts started in a bad state (mood below 40); 3 late shifts lead to dismissal
}

export interface JobDefinition {
  id: string;
  name: string;
  company: string;
  description: string;
  baseSalary: number;
  requiredLevel: number;
  requiredSkill?: string;
  energyCost: number;
  interview: {
    question: string;
    answers: Array<{ id: string; text: string; correct: boolean }>;
  };
}

export interface TrainingDefinition {
  id: string;
  name: string;
  description: string;
  cost: number;
  minutes: number;
  xp: number;
  energyCost: number;
}

export interface Position {
  x: number;
  y: number;
}

export interface PlayerState {
  version: 1;
  characterId: CharacterId;
  credits: number;
  energy: number;
  mood: number;
  reputation: number;
  xp: number;
  day: number;
  minutes: number;
  inventory: string[];
  equipped: string[];
  vehicles: string[];
  vehicle: string | null;
  vehicleState: Record<string, VehicleCondition>;
  stats: Record<DriveStat, number>;
  counters: Record<string, number>;
  missions: Record<string, MissionProgress>;
  mission: {
    status: MissionStatus;
    completedCount: number;
  };
  career: CareerState;
  skills: string[];
  relationships: Record<SocialPersonId, number>;
  position: Position;
}

export interface CharacterDefinition {
  id: CharacterId;
  name: string;
  title: string;
  description: string;
  perkName: string;
  perkDescription: string;
  colors: {
    background: string;
    accent: string;
    skin: string;
    hair: string;
    outfit: string;
    secondary: string;
  };
}

export interface CatalogItem {
  id: string;
  name: string;
  description: string;
  price: number;
  slot: ItemSlot;
  color: string;
  icon: string;
  shop: boolean;
}

export interface NearbyInfo {
  id: string;
  name: string;
  action: string;
}

export interface ActionResult {
  state: PlayerState;
  message: string;
  ok: boolean;
  outcome?: EncounterOutcome;
}

export interface DistrictOption {
  id: string;
  label: string;
  cost: number;
  minutes: number;
  effects: { energy?: number; mood?: number; reputation?: number; xp?: number };
  sound: "coin" | "blip" | "whoosh";
  reply: string;
}

export interface DistrictScene {
  eyebrow: string;
  title: string;
  intro: string;
  options: DistrictOption[];
}

export interface EncounterScript {
  attacker: string;
  title: string;
  text: string;
  replies: Record<EncounterChoice, Record<EncounterOutcome, string>>;
}

export interface VehicleDefinition {
  id: string;
  name: string;
  description: string;
  price: number;
  speedMultiplier: number;
  color: string;
  needsFuel: boolean;
  fuelPer1000: number;
  wearPer1000: number;
}

export interface VehicleCondition {
  fuel: number;
  condition: number;
}

export interface BusStop {
  id: string;
  name: string;
  district: string;
  x: number;
  y: number;
}

export type MissionKind = "story" | "daily" | "career" | "social";
export type MissionStat = string; // "counter:<key>", "shifts", "vehicles", "rank" or "job"

export interface MissionDefinition {
  id: string;
  kind: MissionKind;
  title: string;
  description: string;
  place: string;
  goal: { stat: MissionStat; target: number };
  // Extra conditions that must also be met, counted from the moment the mission started.
  requires?: Array<{ stat: MissionStat; target: number }>;
  reward: { credits: number; xp: number; reputation?: number };
  difficulty: 1 | 2 | 3;
}

export interface MissionProgress {
  requireBases?: number[];
  status: "available" | "active" | "success" | "failed";
  base?: number;
  day?: number;
}
