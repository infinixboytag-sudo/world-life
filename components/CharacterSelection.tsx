"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Globe2, Sparkles } from "lucide-react";
import CharacterPortrait from "./CharacterPortrait";
import { CHARACTERS } from "@/game/data";
import type { CharacterId } from "@/game/types";

interface CharacterSelectionProps {
  hasSave: boolean;
  onBack: () => void;
  onStart: (characterId: CharacterId) => void;
}

export default function CharacterSelection({ hasSave, onBack, onStart }: CharacterSelectionProps) {
  const [selected, setSelected] = useState<CharacterId>("amara");
  const selectedCharacter = CHARACTERS.find((character) => character.id === selected)!;

  return (
    <main className="selection-screen">
      <nav className="selection-nav">
        <button className="back-button" onClick={onBack}><ArrowLeft size={18} /> Retour</button>
        <div className="brand brand-light">
          <span className="brand-mark"><Globe2 size={20} /></span>
          <span>WORLD<span>LIFE</span></span>
        </div>
        <span className="prototype-badge">ÉTAPE 01 / 03</span>
      </nav>

      <section className="selection-content">
        <div className="selection-heading">
          <div className="eyebrow"><Sparkles size={15} /> CRÉE TON DESTIN</div>
          <h2>Qui vas-tu <span>incarner ?</span></h2>
          <p>Trois histoires, trois aptitudes. Tous les chemins restent ouverts.</p>
        </div>

        <div className="character-grid">
          {CHARACTERS.map((character) => {
            const isSelected = selected === character.id;
            return (
              <button
                key={character.id}
                className={`character-card ${isSelected ? "selected" : ""}`}
                onClick={() => setSelected(character.id)}
                aria-pressed={isSelected}
              >
                <div className="character-card-art">
                  <CharacterPortrait characterId={character.id} />
                  {isSelected && <span className="selected-check"><Check size={18} strokeWidth={3} /></span>}
                  <span className="character-number">0{CHARACTERS.indexOf(character) + 1}</span>
                </div>
                <div className="character-card-body">
                  <div className="character-title-row">
                    <div><h3>{character.name}</h3><p>{character.title}</p></div>
                    <span className="character-dot" style={{ background: character.colors.accent }} />
                  </div>
                  <p className="character-description">{character.description}</p>
                  <div className="perk-box">
                    <Sparkles size={16} />
                    <div><strong>{character.perkName}</strong><span>{character.perkDescription}</span></div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {hasSave && <p className="replace-warning">Commencer une nouvelle partie remplacera ta sauvegarde actuelle.</p>}

        <div className="selection-footer">
          <div className="selected-summary">
            <span className="selected-summary-dot" style={{ background: selectedCharacter.colors.accent }} />
            <div><small>TON PERSONNAGE</small><strong>{selectedCharacter.name} · {selectedCharacter.title}</strong></div>
          </div>
          <button className="button button-primary button-large" onClick={() => onStart(selected)}>
            Commencer à Douala <ArrowRight size={19} />
          </button>
        </div>
      </section>
    </main>
  );
}
