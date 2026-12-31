import { JOB_BY_ID, SOCIAL_PERSON_BY_ID, TRAINING_BY_ID } from "./data";
import { advanceTime, clamp, levelFromXp } from "./logic";
import type { ActionResult, JobDefinition, PlayerState, SocialActivity, SocialPersonId } from "./types";

export const SOCIAL_ACTIVITIES: Record<SocialActivity, {
  name: string;
  description: string;
  cost: number;
  minutes: number;
  energyCost: number;
  mood: number;
  energy: number;
  reputation: number;
  xp: number;
  relationship: number;
  requiredRelationship?: number;
}> = {
  talk: {
    name: "Discuter",
    description: "Prendre des nouvelles · gratuit · 30 min",
    cost: 0,
    minutes: 30,
    energyCost: 0,
    mood: 4,
    energy: 0,
    reputation: 1,
    xp: 0,
    relationship: 6,
  },
  outing: {
    name: "Sortir au maquis",
    description: "Un repas ensemble · 500 cr · +5 énergie",
    cost: 500,
    minutes: 60,
    energyCost: 0,
    mood: 15,
    energy: 5,
    reputation: 2,
    xp: 10,
    relationship: 12,
  },
  event: {
    name: "Inviter à une soirée",
    description: "Événement du quartier · 1 000 cr · -5 énergie",
    cost: 1000,
    minutes: 120,
    energyCost: 5,
    mood: 20,
    energy: 0,
    reputation: 5,
    xp: 20,
    relationship: 18,
    requiredRelationship: 30,
  },
};

export function getJobSalary(state: PlayerState) {
  const job = JOB_BY_ID[state.career.jobId ?? ""];
  if (!job) return 0;
  return Math.round(job.baseSalary * (1 + (state.career.rank - 1) * 0.35));
}

export function getJobRequirement(state: PlayerState, job: JobDefinition) {
  if (state.career.jobId === job.id) return "Poste actuel";
  if (levelFromXp(state.xp) < job.requiredLevel) return `Niveau ${job.requiredLevel} requis`;
  if (job.requiredSkill && !state.skills.includes(job.requiredSkill)) {
    const training = TRAINING_BY_ID[job.requiredSkill];
    return `Formation ${training?.name ?? job.requiredSkill} requise`;
  }
  return null;
}

export function passInterview(state: PlayerState, jobId: string, answerId: string): ActionResult {
  const job = JOB_BY_ID[jobId];
  if (!job) return { state, message: "Offre d’emploi introuvable.", ok: false };
  const requirement = getJobRequirement(state, job);
  if (requirement) return { state, message: requirement, ok: false };
  if (state.energy < 10) return { state, message: "Tu es trop fatigué pour passer un entretien.", ok: false };
  const answer = job.interview.answers.find((item) => item.id === answerId);
  if (!answer?.correct) {
    return { state, message: "Mauvaise réponse. Écoute la question et réessaie l’entretien.", ok: false };
  }

  return {
    state: {
      ...state,
      ...advanceTime(state, 60),
      energy: clamp(state.energy - 10),
      mood: clamp(state.mood + 5),
      reputation: clamp(state.reputation + 2),
      xp: state.xp + 20,
      career: { jobId: job.id, rank: 1, shifts: 0, performance: 50, lates: 0 },
    },
    message: `Embauché comme ${job.name} · ${job.company}.`,
    ok: true,
  };
}

// Resets the career to “no job” (after a dismissal or a resignation).
function clearCareer(state: PlayerState): PlayerState {
  return { ...state, career: { jobId: null, rank: 1, shifts: 0, performance: 50, lates: 0 } };
}

// A shift started with a low mood counts as late: pay is reduced and performance drops.
// On time: performance improves. Performance 0 or 3 late shifts ends the job.
export function workShift(state: PlayerState): ActionResult {
  const job = JOB_BY_ID[state.career.jobId ?? ""];
  if (!job) return { state, message: "Trouve d’abord un emploi à l’Agence Emploi.", ok: false };
  if (state.energy < job.energyCost) return { state, message: `Il te faut ${job.energyCost} points d’énergie pour cette journée.`, ok: false };
  const late = state.mood < 40;
  const fullSalary = getJobSalary(state);
  const salary = late ? Math.round(fullSalary * 0.8) : fullSalary;
  const lates = state.career.lates + (late ? 1 : 0);
  const performance = clamp(state.career.performance + (late ? -10 : 3), 0, 100);
  const worked: PlayerState = {
    ...state,
    ...advanceTime(state, 240),
    credits: state.credits + salary,
    energy: clamp(state.energy - job.energyCost),
    mood: clamp(state.mood - 8),
    reputation: clamp(state.reputation + 2),
    xp: state.xp + 30,
    career: { ...state.career, shifts: state.career.shifts + 1, performance, lates },
  };
  const pay = `+${salary.toLocaleString("fr-FR")} crédits`;
  if (performance <= 0 || lates >= 3) {
    const reason = lates >= 3 ? "trois retards" : "performance trop faible";
    return {
      state: { ...clearCareer(worked), reputation: clamp(worked.reputation - 5) },
      message: `Licenciement · ${job.company} met fin à ton poste (${reason}). Journée payée ${pay}.`,
      ok: true,
    };
  }
  const note = late ? " Journée en retard : salaire réduit de 20 %." : "";
  return { state: worked, message: `Journée terminée · ${pay} · +30 XP.${note}`, ok: true };
}

// Resignation: no penalty to money, a small reputation cost.
export function resignJob(state: PlayerState): ActionResult {
  const job = JOB_BY_ID[state.career.jobId ?? ""];
  if (!job) return { state, message: "Tu n’as pas de poste à quitter.", ok: false };
  return {
    state: { ...clearCareer(state), reputation: clamp(state.reputation - 2) },
    message: `Démission de ${job.company}. Tu peux repostuler à l’Agence Emploi.`,
    ok: true,
  };
}

export function train(state: PlayerState, trainingId: string): ActionResult {
  const training = TRAINING_BY_ID[trainingId];
  if (!training) return { state, message: "Formation introuvable.", ok: false };
  if (state.skills.includes(trainingId)) return { state, message: "Tu as déjà cette compétence.", ok: false };
  if (state.credits < training.cost) return { state, message: `Il te faut ${training.cost.toLocaleString("fr-FR")} crédits pour cette formation.`, ok: false };
  if (state.energy < training.energyCost) return { state, message: "Pas assez d’énergie pour suivre cette formation.", ok: false };

  return {
    state: {
      ...state,
      ...advanceTime(state, training.minutes),
      credits: state.credits - training.cost,
      energy: clamp(state.energy - training.energyCost),
      mood: clamp(state.mood + 3),
      xp: state.xp + training.xp,
      skills: [...state.skills, trainingId],
    },
    message: `Compétence acquise · ${training.name}.`,
    ok: true,
  };
}

export function promote(state: PlayerState): ActionResult {
  const job = JOB_BY_ID[state.career.jobId ?? ""];
  if (!job) return { state, message: "Tu n’as pas encore de poste à faire évoluer.", ok: false };
  if (state.career.rank >= 3) return { state, message: "Tu as déjà atteint le rang maximal.", ok: false };
  const requiredShifts = state.career.rank * 3;
  if (state.career.shifts < requiredShifts) {
    return { state, message: `Effectue encore ${requiredShifts - state.career.shifts} journée(s) avant cette promotion.`, ok: false };
  }
  if (state.career.rank === 2 && !state.skills.includes("management")) {
    return { state, message: "La formation Management d’équipe est requise pour le rang 3.", ok: false };
  }

  return {
    state: {
      ...state,
      xp: state.xp + 40,
      reputation: clamp(state.reputation + 5),
      career: { ...state.career, rank: state.career.rank + 1 },
    },
    message: `Promotion obtenue · ${job.name} rang ${state.career.rank + 1}.`,
    ok: true,
  };
}

export function socialize(state: PlayerState, personId: SocialPersonId, activityId: SocialActivity): ActionResult {
  const person = SOCIAL_PERSON_BY_ID[personId];
  const activity = SOCIAL_ACTIVITIES[activityId];
  if (!person || !activity) return { state, message: "Cette activité n’est pas disponible.", ok: false };
  const currentRelationship = state.relationships[personId] ?? 0;
  if (activity.requiredRelationship && currentRelationship < activity.requiredRelationship) {
    return { state, message: `${person.name} a besoin de ${activity.requiredRelationship} points de relation pour cet événement.`, ok: false };
  }
  if (state.credits < activity.cost) return { state, message: `Il te faut ${activity.cost.toLocaleString("fr-FR")} crédits pour cette sortie.`, ok: false };
  if (state.energy < activity.energyCost) return { state, message: "Tu es trop fatigué pour cette sortie.", ok: false };

  const nextRelationship = clamp(currentRelationship + activity.relationship, 0, 100);
  return {
    state: {
      ...state,
      ...advanceTime(state, activity.minutes),
      credits: state.credits - activity.cost,
      energy: clamp(state.energy + activity.energy - activity.energyCost),
      mood: clamp(state.mood + activity.mood),
      reputation: clamp(state.reputation + activity.reputation),
      xp: state.xp + activity.xp,
      relationships: { ...state.relationships, [personId]: nextRelationship },
    },
    message: `${person.name} · +${activity.relationship} relation · ${relationshipLabel(nextRelationship)}.`,
    ok: true,
  };
}

export function relationshipLabel(value: number) {
  if (value >= 80) return "Amitié solide";
  if (value >= 50) return "Ami proche";
  if (value >= 20) return "Ami";
  return "Connaissance";
}
