"use client";

import { useState } from "react";
import { ArrowRight, Globe2, MapPin, Play, Sparkles, Wallet } from "lucide-react";
import CityIllustration from "./CityIllustration";
import CharacterPortrait from "./CharacterPortrait";
import { CHARACTER_BY_ID } from "@/game/data";
import { formatCredits } from "@/game/logic";
import type { PlayerState } from "@/game/types";

interface HomeScreenProps {
  save: PlayerState | null;
  onStart: () => void;
  onContinue: () => void;
  onRestore: (code: string) => Promise<string | null>;
}

export default function HomeScreen({ save, onStart, onContinue, onRestore }: HomeScreenProps) {
  const savedCharacter = save ? CHARACTER_BY_ID[save.characterId] : null;
  const [code, setCode] = useState("");
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);

  const submitRestore = async () => {
    setRestoring(true);
    setRestoreError(await onRestore(code));
    setRestoring(false);
  };

  return (
    <main className="home-screen">
      <nav className="home-nav" aria-label="Navigation principale">
        <div className="brand brand-light">
          <span className="brand-mark"><Globe2 size={22} strokeWidth={2.4} /></span>
          <span>WORLD<span>LIFE</span></span>
        </div>
        <div className="nav-meta">
          <span className="prototype-badge">PROTOTYPE 0.2</span>
          <span className="nav-location"><MapPin size={15} /> Douala, CM</span>
        </div>
      </nav>

      <section className="home-hero">
        <div className="home-copy">
          <div className="eyebrow"><Sparkles size={15} /> DESTINS SANS FRONTIÈRES</div>
          <h1>
            VIS TA VIE.<br />
            <span>CONSTRUIS<br />TON AVENIR.</span>
          </h1>
          <p className="hero-subtitle">EXPLORE LE MONDE.</p>
          <p className="hero-description">
            Choisis ton personnage, construis ta carrière, affine ton style et transforme Douala en terrain de jeu.
          </p>
          <div className="home-actions">
            {save && savedCharacter ? (
              <>
                <button className="button button-primary button-large" onClick={onContinue}>
                  <Play size={19} fill="currentColor" /> Continuer · {savedCharacter.name}
                </button>
                <button className="button button-ghost button-large" onClick={onStart}>
                  Nouvelle partie <ArrowRight size={18} />
                </button>
              </>
            ) : (
              <button className="button button-primary button-large" onClick={onStart}>
                Commencer mon aventure <ArrowRight size={19} />
              </button>
            )}
          </div>

          {save && savedCharacter && (
            <div className="save-chip">
              <CharacterPortrait characterId={save.characterId} className="save-avatar" />
              <div>
                <strong>{savedCharacter.name} · Jour {save.day}</strong>
                <span><Wallet size={13} /> {formatCredits(save.credits)} · {save.mission.completedCount} livraison(s)</span>
              </div>
              <span className="save-status">Sauvegarde locale</span>
            </div>
          )}

          <form
            className="restore-form"
            onSubmit={(event) => { event.preventDefault(); if (code.trim()) submitRestore(); }}
          >
            <label htmlFor="restore-code">Restaurer ma progression sur cet appareil</label>
            <div>
              <input
                id="restore-code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder="Code de synchronisation"
                autoComplete="off"
                spellCheck={false}
              />
              <button type="submit" className="button button-secondary" disabled={restoring || !code.trim()}>
                {restoring ? "Recherche…" : "Restaurer"}
              </button>
            </div>
            {restoreError && <p className="restore-error" role="alert">{restoreError}</p>}
          </form>

          <div className="hero-features">
            <span><strong>03</strong> personnages</span>
            <span><strong>01</strong> ville jouable</span>
            <span><strong>PC</strong> & <strong>mobile</strong></span>
          </div>
        </div>

        <div className="city-art-wrap">
          <div className="city-art-glow" />
          <CityIllustration className="city-illustration" />
          <div className="floating-card floating-location">
            <span className="floating-icon"><MapPin size={18} /></span>
            <div><small>TA NOUVELLE VILLE</small><strong>Douala</strong></div>
          </div>
          <div className="floating-card floating-credits">
            <span className="floating-icon gold"><Wallet size={18} /></span>
            <div><small>PORTEFEUILLE</small><strong>25 000 cr</strong></div>
          </div>
          <div className="city-art-caption"><span /> UNE AVENTURE COMMENCE ICI</div>
        </div>
      </section>

      <footer className="home-footer">
        <span>WORLD LIFE — DESTINS SANS FRONTIÈRES</span>
        <span>Prototype jouable · Sauvegarde automatique</span>
      </footer>
    </main>
  );
}
