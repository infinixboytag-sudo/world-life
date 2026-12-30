import { CHARACTER_BY_ID } from "@/game/data";
import type { CharacterId } from "@/game/types";

export default function CharacterPortrait({ characterId, className = "" }: { characterId: CharacterId; className?: string }) {
  const character = CHARACTER_BY_ID[characterId];
  const { colors } = character;
  const gradientId = `portrait-${characterId}`;

  return (
    <svg className={className} viewBox="0 0 260 300" role="img" aria-label={`Portrait de ${character.name}`}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={colors.background} />
          <stop offset="1" stopColor={colors.accent} />
        </linearGradient>
      </defs>
      <rect width="260" height="300" rx="28" fill={`url(#${gradientId})`} />
      <circle cx="28" cy="48" r="54" fill="#ffffff" opacity=".16" />
      <circle cx="238" cy="72" r="72" fill="#0b1220" opacity=".08" />
      <path d="M-20 242 C60 198 174 204 282 148 L282 320 L-20 320Z" fill="#0b1220" opacity=".10" />
      <ellipse cx="130" cy="278" rx="70" ry="13" fill="#0b1220" opacity=".22" />

      {characterId === "amara" && (
        <>
          <path d="M91 190 L86 266 Q104 278 119 266 L124 197Z" fill={colors.secondary} />
          <path d="M136 197 L141 266 Q158 278 176 266 L169 190Z" fill={colors.secondary} />
          <path d="M86 254 Q103 263 119 254 L119 272 Q101 282 84 270Z" fill="#f4f1e8" />
          <path d="M141 254 Q158 263 176 254 L178 270 Q161 282 141 272Z" fill="#f4f1e8" />
          <path d="M91 126 Q130 108 169 126 L163 202 Q130 216 97 202Z" fill={colors.outfit} />
          <path d="M96 130 L72 190 Q75 201 87 197 L111 145Z" fill={colors.skin} />
          <path d="M164 130 L188 190 Q185 201 173 197 L149 145Z" fill={colors.skin} />
          <rect x="116" y="103" width="28" height="28" rx="10" fill={colors.skin} />
          <rect x="91" y="48" width="78" height="72" rx="34" fill={colors.skin} />
          <circle cx="91" cy="82" r="10" fill={colors.skin} />
          <circle cx="169" cy="82" r="10" fill={colors.skin} />
          <g fill={colors.hair}>
            <circle cx="96" cy="54" r="22" /><circle cx="119" cy="42" r="24" /><circle cx="145" cy="43" r="25" /><circle cx="167" cy="57" r="22" />
            <circle cx="84" cy="76" r="17" /><circle cx="178" cy="78" r="17" /><circle cx="89" cy="99" r="14" /><circle cx="173" cy="101" r="14" />
          </g>
          <path d="M103 79 Q111 73 119 79 M141 79 Q149 73 157 79" stroke="#171717" strokeWidth="4" strokeLinecap="round" fill="none" />
          <circle cx="112" cy="85" r="3" fill="#171717" /><circle cx="148" cy="85" r="3" fill="#171717" />
          <path d="M130 86 L126 99 L134 99 M116 111 Q130 121 144 111" stroke="#4b281d" strokeWidth="3" strokeLinecap="round" fill="none" />
          <circle cx="86" cy="102" r="8" stroke="#f4d35e" strokeWidth="4" fill="none" />
          <circle cx="174" cy="102" r="8" stroke="#f4d35e" strokeWidth="4" fill="none" />
          <path d="M104 132 Q130 145 156 132" stroke="#fff3b0" strokeWidth="4" fill="none" />
        </>
      )}

      {characterId === "malik" && (
        <>
          <path d="M94 194 L91 270 L121 270 L130 202 L139 270 L169 270 L166 194Z" fill="#172554" />
          <path d="M88 260 L122 260 L122 278 L84 278Z" fill="#f4f1e8" />
          <path d="M138 260 L172 260 L176 278 L138 278Z" fill="#f4f1e8" />
          <path d="M91 126 Q130 108 169 126 L174 204 Q130 218 86 204Z" fill={colors.outfit} />
          <path d="M96 130 L72 190 Q75 201 87 197 L111 145Z" fill={colors.skin} />
          <path d="M164 130 L188 190 Q185 201 173 197 L149 145Z" fill={colors.skin} />
          <path d="M113 124 L130 158 L147 124" fill={colors.secondary} />
          <rect x="116" y="103" width="28" height="28" rx="10" fill={colors.skin} />
          <rect x="91" y="48" width="78" height="72" rx="34" fill={colors.skin} />
          <circle cx="91" cy="82" r="10" fill={colors.skin} /><circle cx="169" cy="82" r="10" fill={colors.skin} />
          <path d="M91 78 Q88 38 130 36 Q172 38 169 78 L158 62 Q130 48 102 62Z" fill={colors.hair} />
          <path d="M103 79 Q111 73 119 79 M141 79 Q149 73 157 79" stroke="#171717" strokeWidth="4" strokeLinecap="round" fill="none" />
          <circle cx="112" cy="85" r="3" fill="#171717" /><circle cx="148" cy="85" r="3" fill="#171717" />
          <path d="M130 86 L126 99 L134 99 M115 110 Q130 122 145 110" stroke="#3c2118" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M108 124 Q130 148 152 124" stroke="#f4d35e" strokeWidth="4" fill="none" />
          <circle cx="130" cy="143" r="5" fill="#f4d35e" />
        </>
      )}

      {characterId === "noah" && (
        <>
          <path d="M94 194 L91 270 L121 270 L130 202 L139 270 L169 270 L166 194Z" fill="#202a44" />
          <path d="M88 260 L122 260 L122 278 L84 278Z" fill="#f4f1e8" />
          <path d="M138 260 L172 260 L176 278 L138 278Z" fill="#f4f1e8" />
          <path d="M91 126 Q130 108 169 126 L174 204 Q130 218 86 204Z" fill={colors.outfit} />
          <path d="M96 130 L72 190 Q75 201 87 197 L111 145Z" fill={colors.skin} />
          <path d="M164 130 L188 190 Q185 201 173 197 L149 145Z" fill={colors.skin} />
          <path d="M105 122 Q130 142 155 122 L160 202 Q130 214 100 202Z" fill="#5147d9" opacity=".55" />
          <path d="M119 126 L116 158 M141 126 L144 158" stroke={colors.secondary} strokeWidth="4" strokeLinecap="round" />
          <rect x="116" y="103" width="28" height="28" rx="10" fill={colors.skin} />
          <rect x="91" y="48" width="78" height="72" rx="34" fill={colors.skin} />
          <circle cx="91" cy="82" r="10" fill={colors.skin} /><circle cx="169" cy="82" r="10" fill={colors.skin} />
          <path d="M91 76 Q88 38 130 36 Q172 38 169 76 L158 58 Q130 46 102 58Z" fill={colors.hair} />
          <path d="M103 79 Q111 73 119 79 M141 79 Q149 73 157 79" stroke="#171717" strokeWidth="4" strokeLinecap="round" fill="none" />
          <g fill="none" stroke="#172554" strokeWidth="4">
            <rect x="99" y="78" width="25" height="17" rx="7" /><rect x="136" y="78" width="25" height="17" rx="7" /><path d="M124 85 L136 85" />
          </g>
          <path d="M130 96 L126 102 L134 102 M116 111 Q130 119 144 111" stroke="#5b3526" strokeWidth="3" strokeLinecap="round" fill="none" />
        </>
      )}

      <g fill="#ffffff" opacity=".65">
        <path d="M37 116 l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" />
        <path d="M218 202 l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" />
      </g>
    </svg>
  );
}
