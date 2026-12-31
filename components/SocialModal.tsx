"use client";

import { useState } from "react";
import { CalendarDays, MessageCircle, Sparkles, Utensils, Users, Wallet } from "lucide-react";
import { SOCIAL_PEOPLE, SOCIAL_PERSON_BY_ID } from "@/game/data";
import { eatAtRestaurant } from "@/game/logic";
import { withCounter } from "@/game/missions";
import { relationshipLabel, socialize, SOCIAL_ACTIVITIES } from "@/game/career";
import type { ActionResult, PlayerState, SocialActivity, SocialPersonId } from "@/game/types";

interface SocialModalProps {
  player: PlayerState;
  initialPerson: SocialPersonId;
  restaurant?: boolean;
  onResult: (result: ActionResult) => void;
}

export default function SocialModal({ player, initialPerson, restaurant = false, onResult }: SocialModalProps) {
  const [personId, setPersonId] = useState<SocialPersonId>(initialPerson);
  const person = SOCIAL_PERSON_BY_ID[personId];
  const relationship = player.relationships[personId] ?? 0;

  return (
    <div className="social-content">
      {restaurant && (
        <div className="restaurant-card">
          <div className="restaurant-icon"><Utensils size={25} /></div>
          <div><small>MAQUIS DU WOURI · AKWA</small><h3>Un bon repas, une bonne histoire.</h3><p>Mange seul ou invite quelqu’un pour renforcer ta vie sociale.</p></div>
          <button className="button button-secondary" onClick={() => onResult(eatAtRestaurant(player))}><Wallet size={15} /> Manger · 500 cr</button>
        </div>
      )}

      <div className="social-tabs" aria-label="Choisir une personne">
        {SOCIAL_PEOPLE.map((item) => (
          <button key={item.id} className={personId === item.id ? "active" : ""} onClick={() => setPersonId(item.id)}>
            <span style={{ background: item.color }}>{item.name.charAt(0)}</span>{item.name}
          </button>
        ))}
      </div>

      <div className="relationship-card">
        <div className="relationship-avatar" style={{ background: person.color }}>{person.name.charAt(0)}</div>
        <div className="relationship-info"><small>{person.role}</small><h3>{person.name}</h3><p>{relationshipLabel(relationship)} · {relationship}/100</p><div className="mission-progress"><span style={{ width: `${relationship}%`, background: person.color }} /></div></div>
        <Users size={25} />
      </div>

      <div className="social-activities">
        {(Object.keys(SOCIAL_ACTIVITIES) as SocialActivity[]).map((activityId) => {
          const activity = SOCIAL_ACTIVITIES[activityId];
          const locked = Boolean(activity.requiredRelationship && relationship < activity.requiredRelationship);
          const Icon = activityId === "talk" ? MessageCircle : activityId === "outing" ? Utensils : CalendarDays;
          return (
            <button key={activityId} disabled={locked} onClick={() => onResult(withCounter(socialize(player, personId, activityId), `social:${personId}:${activityId}`))}>
              <span className="social-activity-icon"><Icon size={20} /></span>
              <span><strong>{activity.name}</strong><small>{locked ? `Relation ${activity.requiredRelationship} requise` : activity.description}</small></span>
              <span className="social-gain">+{activity.relationship}<small>relation</small></span>
            </button>
          );
        })}
      </div>
      <p className="modal-footnote"><Sparkles size={13} /> Les amitiés se construisent avec le temps. À 30 points, les événements deviennent accessibles.</p>
    </div>
  );
}
