"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Briefcase, Check, Clock, GraduationCap, TrendingUp, Wallet, Zap } from "lucide-react";
import { JOBS, JOB_BY_ID, TRAININGS } from "@/game/data";
import { formatCredits, levelFromXp } from "@/game/logic";
import { getJobRequirement, getJobSalary, passInterview, promote, resignJob, train, workShift } from "@/game/career";
import type { ActionResult, PlayerState } from "@/game/types";

interface CareerModalProps {
  player: PlayerState;
  onResult: (result: ActionResult) => boolean;
}

export default function CareerModal({ player, onResult }: CareerModalProps) {
  const [interviewJobId, setInterviewJobId] = useState<string | null>(null);
  const interviewJob = interviewJobId ? JOB_BY_ID[interviewJobId] : null;
  const currentJob = player.career.jobId ? JOB_BY_ID[player.career.jobId] : null;
  const salary = getJobSalary(player);
  const level = levelFromXp(player.xp);

  if (interviewJob) {
    return (
      <div className="interview-content">
        <button className="back-button" onClick={() => setInterviewJobId(null)}><ArrowLeft size={16} /> Autres offres</button>
        <div className="interview-company"><Briefcase size={22} /><div><small>ENTRETIEN · {interviewJob.company}</small><h3>{interviewJob.name}</h3></div></div>
        <p className="interview-question">{interviewJob.interview.question}</p>
        <div className="interview-answers">
          {interviewJob.interview.answers.map((answer, index) => (
            <button key={answer.id} onClick={() => {
              const success = onResult(passInterview(player, interviewJob.id, answer.id));
              if (success) setInterviewJobId(null);
            }}>
              <span>{index + 1}</span>{answer.text}<ArrowRight size={16} />
            </button>
          ))}
        </div>
        <p className="modal-footnote">Une bonne réponse te permet d’obtenir le poste. La formation Communication est un atout pour tes futures candidatures.</p>
      </div>
    );
  }

  const requiredShifts = currentJob ? player.career.rank * 3 : 0;
  return (
    <div className="career-content">
      <div className={`career-overview ${currentJob ? "employed" : ""}`}>
        <div className="career-overview-icon"><Briefcase size={25} /></div>
        <div>
          <small>{currentJob ? `${currentJob.company} · NIVEAU ${player.career.rank}` : "TON PARCOURS PROFESSIONNEL"}</small>
          <h3>{currentJob ? currentJob.name : "Aucun emploi pour le moment"}</h3>
          <p>{currentJob ? `${formatCredits(salary)} par journée · ${player.career.shifts} journée(s) travaillée(s)` : "L’Agence Emploi t’attend à Bonanjo."}</p>
        </div>
        <span className="career-level">NIV. {level}</span>
      </div>

      {currentJob && (
        <div className="career-actions">
          <button className="button button-primary" onClick={() => onResult(workShift(player))}><Zap size={16} /> Travailler · +{formatCredits(salary)}</button>
          <button className="button button-secondary" onClick={() => onResult(promote(player))}><TrendingUp size={16} /> {player.career.rank >= 3 ? "Rang maximal" : "Demander une promotion"}</button>
          <button className="text-button" onClick={() => onResult(resignJob(player))}>Démissionner</button>
        </div>
      )}
      {currentJob && (
        <p className="modal-footnote">Performance {player.career.performance}/100 · Retards {player.career.lates}/3 · Une journée commencée avec une humeur inférieure à 40 compte comme retard. Trois retards ou une performance à 0 mènent au licenciement.</p>
      )}
      {currentJob && player.career.rank < 3 && (
        <div className="promotion-progress">
          <div><span>Progression vers le rang {player.career.rank + 1}</span><strong>{player.career.shifts}/{requiredShifts} journée(s)</strong></div>
          <div className="mission-progress"><span style={{ width: `${Math.min(100, (player.career.shifts / requiredShifts) * 100)}%` }} /></div>
          {player.career.rank === 2 && !player.skills.includes("management") && <small>La formation Management sera nécessaire pour le rang 3.</small>}
        </div>
      )}

      <section className="career-section">
        <div className="section-heading"><GraduationCap size={19} /><div><h3>Formations</h3><p>Acquiers des compétences pour débloquer de nouveaux postes.</p></div></div>
        <div className="training-grid">
          {TRAININGS.map((training) => {
            const owned = player.skills.includes(training.id);
            return (
              <article className="training-card" key={training.id}>
                <div><small>{owned ? "COMPÉTENCE ACQUISE" : `${training.cost.toLocaleString("fr-FR")} cr · ${training.minutes} min`}</small><h4>{training.name}</h4><p>{training.description}</p><span><Clock size={13} /> +{training.xp} XP · -{training.energyCost} énergie</span></div>
                <button className={`item-button ${owned ? "owned" : ""}`} disabled={owned} onClick={() => onResult(train(player, training.id))}>{owned ? <><Check size={14} /> Acquise</> : "Suivre la formation"}</button>
              </article>
            );
          })}
        </div>
      </section>

      <section className="career-section">
        <div className="section-heading"><Briefcase size={19} /><div><h3>Offres d’emploi</h3><p>Chaque poste a ses prérequis et son propre entretien.</p></div></div>
        <div className="job-list">
          {JOBS.map((job) => {
            const isCurrent = player.career.jobId === job.id;
            const requirement = getJobRequirement(player, job);
            return (
              <article className={`job-card ${isCurrent ? "current" : ""}`} key={job.id}>
                <div className="job-card-icon"><Briefcase size={20} /></div>
                <div className="job-card-info"><small>{job.company}</small><h4>{job.name}</h4><p>{job.description}</p><span><Wallet size={13} /> {job.baseSalary.toLocaleString("fr-FR")} cr de base · {job.energyCost} énergie/journée</span></div>
                <div className="job-card-action">
                  <button className="item-button" disabled={Boolean(requirement)} onClick={() => setInterviewJobId(job.id)}>{isCurrent ? <><Check size={14} /> Poste actuel</> : requirement ?? "Passer l’entretien"}</button>
                  {requirement && !isCurrent && <small>{requirement}</small>}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
