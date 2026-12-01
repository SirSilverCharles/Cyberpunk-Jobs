import { useState } from 'react';
import { motion } from 'motion/react';
import jobBgClean from '../assets/images/job_bg_clean_1796028008823.jpg';
import jobBgLofiPrime from '../assets/images/job_bg_lofi_prime_1796028009816.jpg';
import jobBgOrganize from '../assets/images/job_bg_organize_1796028008576.jpg';
import jobBgRecovery from '../assets/images/job_bg_recovery_1796028007878.jpg';
import jobBgRewardChocolate from '../assets/images/job_bg_reward_chocolate_1796028011746.jpg';
import jobBgSystems from '../assets/images/job_bg_systems_1796028010385.jpg';
import { CYCLE_REWARD_CARD_ID } from '../game/rules';
import type { RecoveryQuest, SectorId } from '../types/recovery';

interface JobGraphicProps {
  quest: RecoveryQuest;
  variant?: 'card' | 'focus';
}

interface Palette {
  primary: string;
  secondary: string;
  glow: string;
  surfaceTint: string;
  borderTint: string;
}

const SECTOR_PALETTES: Record<SectorId, Palette> = {
  recovery: {
    primary: '#34D399',
    secondary: '#FCEE0A',
    glow: 'rgba(52, 211, 153, 0.28)',
    surfaceTint: 'from-emerald-500/20 via-[#080C14]/80 to-[#06070B]',
    borderTint: 'border-emerald-400/35',
  },
  organize: {
    primary: '#22D3EE',
    secondary: '#FCEE0A',
    glow: 'rgba(34, 211, 238, 0.28)',
    surfaceTint: 'from-cyan-500/20 via-[#080C14]/80 to-[#06070B]',
    borderTint: 'border-cyan-400/35',
  },
  clean: {
    primary: '#FBBF24',
    secondary: '#22D3EE',
    glow: 'rgba(251, 191, 36, 0.26)',
    surfaceTint: 'from-amber-500/20 via-[#080C14]/80 to-[#06070B]',
    borderTint: 'border-amber-400/35',
  },
  systems: {
    primary: '#A78BFA',
    secondary: '#00F0FF',
    glow: 'rgba(167, 139, 250, 0.28)',
    surfaceTint: 'from-violet-500/20 via-[#080C14]/80 to-[#06070B]',
    borderTint: 'border-violet-400/35',
  },
};

const REWARD_PALETTE: Palette = {
  primary: '#FCEE0A',
  secondary: '#34D399',
  glow: 'rgba(252, 238, 10, 0.34)',
  surfaceTint: 'from-[#FCEE0A]/20 via-[#080C14]/80 to-[#06070B]',
  borderTint: 'border-[#FCEE0A]/50',
};

function selectBackdropSrc(quest: RecoveryQuest): string {
  if (quest.id === CYCLE_REWARD_CARD_ID) return jobBgRewardChocolate;
  if (
    quest.id === 'quest-org-prime' ||
    quest.id === 'quest-sys-evening' ||
    quest.id === 'quest-rec-downshift'
  ) {
    return jobBgLofiPrime;
  }
  const text = `${quest.title} ${quest.notes}`.toLowerCase();
  if (text.includes('lofi') || text.includes('evening') || text.includes('night')) {
    return jobBgLofiPrime;
  }
  if (text.includes('chocolate') || text.includes('reward')) {
    return jobBgRewardChocolate;
  }
  switch (quest.sector) {
    case 'recovery':
      return jobBgRecovery;
    case 'organize':
      return jobBgOrganize;
    case 'clean':
      return jobBgClean;
    case 'systems':
      return jobBgSystems;
  }
}

type GraphicKey =
  | 'reward-chocolate'
  | 'rec-light'
  | 'rec-chicken'
  | 'rec-bodycare'
  | 'rec-meds'
  | 'rec-equilibrium'
  | 'rec-flexibility'
  | 'rec-nature'
  | 'rec-downshift'
  | 'rec-coord'
  | 'rec-strength'
  | 'rec-reading'
  | 'org-dump'
  | 'org-anchor'
  | 'org-triage'
  | 'org-calendar'
  | 'org-grocery'
  | 'org-prime'
  | 'cln-2min'
  | 'cln-laundry'
  | 'cln-homing'
  | 'cln-desk'
  | 'cln-pots'
  | 'cln-kitchen'
  | 'sys-medanchor'
  | 'sys-frictionfix'
  | 'sys-evening'
  | 'sys-experiment'
  | 'sys-workflow'
  | 'sys-infra'
  | 'fallback-recovery'
  | 'fallback-organize'
  | 'fallback-clean'
  | 'fallback-systems';

function resolveGraphicKey(quest: RecoveryQuest): GraphicKey {
  if (quest.id === CYCLE_REWARD_CARD_ID) return 'reward-chocolate';

  const idMap: Record<string, GraphicKey> = {
    'quest-rec-light': 'rec-light',
    'quest-rec-chicken': 'rec-chicken',
    'quest-rec-bodycare': 'rec-bodycare',
    'quest-rec-meds': 'rec-meds',
    'quest-rec-equilibrium': 'rec-equilibrium',
    'quest-rec-flexibility': 'rec-flexibility',
    'quest-rec-nature': 'rec-nature',
    'quest-rec-downshift': 'rec-downshift',
    'quest-rec-coord': 'rec-coord',
    'quest-rec-strength': 'rec-strength',
    'quest-rec-reading': 'rec-reading',
    'quest-org-dump': 'org-dump',
    'quest-org-anchor': 'org-anchor',
    'quest-org-triage': 'org-triage',
    'quest-org-calendar': 'org-calendar',
    'quest-org-grocery': 'org-grocery',
    'quest-org-prime': 'org-prime',
    'quest-cln-2min': 'cln-2min',
    'quest-cln-laundry': 'cln-laundry',
    'quest-cln-homing': 'cln-homing',
    'quest-cln-desk': 'cln-desk',
    'quest-cln-pots': 'cln-pots',
    'quest-cln-kitchen': 'cln-kitchen',
    'quest-sys-medanchor': 'sys-medanchor',
    'quest-sys-frictionfix': 'sys-frictionfix',
    'quest-sys-evening': 'sys-evening',
    'quest-sys-experiment': 'sys-experiment',
    'quest-sys-workflow': 'sys-workflow',
    'quest-sys-infra': 'sys-infra',
  };

  if (idMap[quest.id]) return idMap[quest.id];

  // Keyword matching for user-created custom cards
  const text = `${quest.title} ${quest.notes}`.toLowerCase();
  if (text.includes('chicken') || text.includes('protein') || text.includes('meal')) {
    return 'rec-chicken';
  }
  if (text.includes('teeth') || text.includes('brush') || text.includes('face')) {
    return 'rec-bodycare';
  }
  if (text.includes('water') || text.includes('sun') || text.includes('daylight')) {
    return 'rec-light';
  }
  if (text.includes('balance') || text.includes('equilibrium')) return 'rec-equilibrium';
  if (text.includes('stretch') || text.includes('mobility') || text.includes('flex')) {
    return 'rec-flexibility';
  }
  if (text.includes('nature') || text.includes('tree') || text.includes('outside')) {
    return 'rec-nature';
  }
  if (text.includes('strength') || text.includes('lift') || text.includes('weight')) {
    return 'rec-strength';
  }
  if (text.includes('walk') || text.includes('cardio') || text.includes('run')) {
    return 'rec-coord';
  }
  if (text.includes('read') || text.includes('book')) return 'rec-reading';
  if (text.includes('lofi') || text.includes('music') || text.includes('intent')) {
    return 'org-prime';
  }
  if (text.includes('grocery') || text.includes('supermarket') || text.includes('shop')) {
    return 'org-grocery';
  }
  if (text.includes('calendar') || text.includes('schedule') || text.includes('week')) {
    return 'org-calendar';
  }
  if (text.includes('laundry') || text.includes('clothes')) return 'cln-laundry';
  if (text.includes('pot') || text.includes('pan') || text.includes('dish')) return 'cln-pots';
  if (text.includes('kitchen') || text.includes('counter')) return 'cln-kitchen';
  if (text.includes('desk')) return 'cln-desk';
  if (text.includes('trash') || text.includes('sweep')) return 'cln-2min';
  if (text.includes('repair') || text.includes('fix') || text.includes('maintenance')) {
    return 'sys-frictionfix';
  }
  if (text.includes('sleep') || text.includes('night') || text.includes('evening')) {
    return 'sys-evening';
  }
  if (text.includes('experiment') || text.includes('ai') || text.includes('test')) {
    return 'sys-experiment';
  }

  return `fallback-${quest.sector}`;
}

function JobVectorSvg({
  graphicKey,
  palette,
  className = 'w-16 h-12',
}: {
  graphicKey: GraphicKey;
  palette: Palette;
  className?: string;
}) {
  const c1 = palette.primary;
  const c2 = palette.secondary;

  return (
    <svg
      viewBox="0 0 96 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Subtle schematic corner marks */}
      <path d="M4 12V4H12M84 4H92V12M4 52V60H12M84 60H92V52" stroke={c1} strokeOpacity="0.35" strokeWidth="1.5" />

      {graphicKey === 'reward-chocolate' && (
        <g>
          {/* Scored artisan chocolate bar */}
          <rect x="20" y="18" width="56" height="32" rx="3" fill={c1} fillOpacity="0.16" stroke={c1} strokeWidth="2" />
          <line x1="38.5" y1="18" x2="38.5" y2="50" stroke={c1} strokeWidth="1.5" />
          <line x1="57.5" y1="18" x2="57.5" y2="50" stroke={c1} strokeWidth="1.5" />
          <line x1="20" y1="34" x2="76" y2="34" stroke={c1} strokeWidth="1.5" />
          <rect x="24" y="22" width="11" height="8" rx="1" fill={c1} fillOpacity="0.35" />
          <rect x="43" y="22" width="11" height="8" rx="1" fill={c1} fillOpacity="0.35" />
          <rect x="61" y="22" width="11" height="8" rx="1" fill={c1} fillOpacity="0.2" />
          <rect x="24" y="38" width="11" height="8" rx="1" fill={c1} fillOpacity="0.25" />
          <rect x="43" y="38" width="11" height="8" rx="1" fill={c1} fillOpacity="0.45" />
          {/* Celebration diamond sparks */}
          <path d="M48 6L50 11L55 13L50 15L48 20L46 15L41 13L46 11Z" fill={c2} />
          <circle cx="15" cy="14" r="2" fill={c2} />
          <circle cx="81" cy="16" r="2" fill={c1} />
        </g>
      )}

      {graphicKey === 'rec-light' && (
        <g>
          {/* Sun & rays + tall water glass */}
          <circle cx="30" cy="24" r="8" fill={c2} fillOpacity="0.28" stroke={c2} strokeWidth="2" />
          <path
            d="M30 10V13M30 35V38M16 24H19M41 24H44M20 14L22.5 16.5M37.5 31.5L40 34M40 14L37.5 16.5M22.5 31.5L20 34"
            stroke={c2}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path d="M54 16H74L71 50H57L54 16Z" fill={c1} fillOpacity="0.14" stroke={c1} strokeWidth="2" strokeLinejoin="round" />
          <path d="M56 32C60 29 64 35 72 31L70.8 48H57.2L56 32Z" fill={c1} fillOpacity="0.42" />
          <circle cx="62" cy="40" r="1.5" fill="#F8FAFC" />
          <circle cx="67" cy="36" r="1.2" fill="#F8FAFC" />
        </g>
      )}

      {graphicKey === 'rec-chicken' && (
        <g>
          {/* Serving platter + rotisserie roast + protein badge */}
          <ellipse cx="48" cy="48" rx="30" ry="5" fill={c1} fillOpacity="0.2" stroke={c1} strokeWidth="1.8" />
          <path
            d="M27 42C27 29 36 21 48 21C58 21 66 28 67 39C67 42 64 44 60 44H32C29 44 27 43 27 42Z"
            fill={c2}
            fillOpacity="0.22"
            stroke={c2}
            strokeWidth="2"
          />
          {/* Drumstick & bone highlight */}
          <path d="M56 35C63 32 70 33 74 37" stroke="#F8FAFC" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="75.5" cy="37.5" r="2.2" fill="#F8FAFC" />
          {/* Steam lines */}
          <path d="M38 15C38 12 41 11 41 8M48 14C48 11 51 10 51 7M58 15C58 12 61 11 61 8" stroke={c1} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}

      {graphicKey === 'rec-bodycare' && (
        <g>
          {/* Toothbrush diagonal + water drop + clean sparkle */}
          <path d="M20 45L64 21" stroke={c1} strokeWidth="4" strokeLinecap="round" />
          <rect x="55" y="14" width="16" height="8" rx="1.5" transform="rotate(-28 55 14)" fill={c2} fillOpacity="0.35" stroke={c2} strokeWidth="1.8" />
          <path d="M58 18L61 23M62 16L65 21M66 14L69 19" stroke="#F8FAFC" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M30 16C30 16 37 24 37 29A7 7 0 0 1 23 29C23 24 30 16 30 16Z" fill={c1} fillOpacity="0.28" stroke={c1} strokeWidth="1.8" />
          <path d="M74 36L75.8 40L80 41.8L75.8 43.6L74 48L72.2 43.6L68 41.8L72.2 40Z" fill={c2} />
        </g>
      )}

      {graphicKey === 'rec-meds' && (
        <g>
          {/* Pattern log card + neural signal wave + AI spark */}
          <rect x="18" y="13" width="38" height="38" rx="2" fill={c1} fillOpacity="0.12" stroke={c1} strokeWidth="1.8" />
          <path d="M24 36L31 28L38 33L49 21" stroke={c2} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="31" cy="28" r="2" fill={c2} />
          <circle cx="38" cy="33" r="2" fill={c2} />
          <circle cx="49" cy="21" r="2.2" fill="#F8FAFC" />
          {/* AI node hexagon */}
          <polygon points="71,18 81,24 81,36 71,42 61,36 61,24" fill={c2} fillOpacity="0.16" stroke={c2} strokeWidth="1.8" />
          <path d="M71 24L73 28.5L77.5 30L73 31.5L71 36L69 31.5L64.5 30L69 28.5Z" fill={c2} />
        </g>
      )}

      {graphicKey === 'rec-equilibrium' && (
        <g>
          {/* Vestibular gyroscope & level balance */}
          <circle cx="48" cy="32" r="20" stroke={c1} strokeWidth="1.8" strokeDasharray="4 3" />
          <circle cx="48" cy="32" r="12" fill={c1} fillOpacity="0.14" stroke={c1} strokeWidth="2" />
          <line x1="20" y1="32" x2="76" y2="32" stroke={c2} strokeWidth="2" strokeLinecap="round" />
          <circle cx="48" cy="32" r="3.5" fill={c2} />
          <path d="M48 8V14M48 50V56" stroke={c1} strokeWidth="2" strokeLinecap="round" />
          <polygon points="48,50 44,56 52,56" fill={c1} fillOpacity="0.4" />
        </g>
      )}

      {graphicKey === 'rec-flexibility' && (
        <g>
          {/* Mobility arc & protractor */}
          <path d="M22 48A26 26 0 0 1 74 48" stroke={c1} strokeWidth="2" strokeDasharray="3 3" />
          <path d="M28 48A20 20 0 0 1 68 48" fill={c1} fillOpacity="0.12" stroke={c1} strokeWidth="2.2" />
          <line x1="48" y1="48" x2="65" y2="23" stroke={c2} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="48" cy="48" r="4" fill={c2} />
          <circle cx="65" cy="23" r="3" fill="#F8FAFC" />
          <path d="M22 48H74" stroke={c1} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}

      {graphicKey === 'rec-nature' && (
        <g>
          {/* Pine tree + mountain horizon + sun + bird */}
          <path d="M16 50L34 32L48 44L64 26L80 50H16Z" fill={c1} fillOpacity="0.16" stroke={c1} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="32,18 22,36 42,36" fill={c1} fillOpacity="0.35" stroke={c1} strokeWidth="1.8" strokeLinejoin="round" />
          <line x1="32" y1="36" x2="32" y2="50" stroke={c1} strokeWidth="2.2" />
          <circle cx="66" cy="18" r="6" fill={c2} fillOpacity="0.3" stroke={c2} strokeWidth="1.8" />
          <path d="M46 16C48 13 51 13 53 16C55 13 58 13 60 16" stroke="#F8FAFC" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}

      {graphicKey === 'rec-downshift' && (
        <g>
          {/* Slow breathing sine wave + crescent moon */}
          <path
            d="M16 38C24 22 32 22 40 38C48 54 56 54 64 38C70 26 75 26 80 34"
            stroke={c1}
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M16 44C26 36 36 36 48 44C60 52 70 52 80 44"
            stroke={c1}
            strokeOpacity="0.38"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path d="M69 12A9 9 0 1 0 79 23A7 7 0 1 1 69 12Z" fill={c2} fillOpacity="0.35" stroke={c2} strokeWidth="1.8" />
        </g>
      )}

      {graphicKey === 'rec-coord' && (
        <g>
          {/* Cardio pulse + dynamic stride */}
          <path d="M14 34H28L35 18L44 46L53 24L60 34H82" stroke={c2} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M22 48L74 48" stroke={c1} strokeWidth="1.8" strokeDasharray="5 4" strokeLinecap="round" />
          <circle cx="74" cy="20" r="5" fill={c1} fillOpacity="0.3" stroke={c1} strokeWidth="1.8" />
          <path d="M64 16L70 20L64 24" stroke={c1} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {graphicKey === 'rec-strength' && (
        <g>
          {/* Tactical dumbbell */}
          <rect x="20" y="21" width="7" height="22" rx="1.5" fill={c1} fillOpacity="0.35" stroke={c1} strokeWidth="2" />
          <rect x="27" y="17" width="8" height="30" rx="1.5" fill={c1} fillOpacity="0.2" stroke={c1} strokeWidth="2" />
          <rect x="61" y="17" width="8" height="30" rx="1.5" fill={c1} fillOpacity="0.2" stroke={c1} strokeWidth="2" />
          <rect x="69" y="21" width="7" height="22" rx="1.5" fill={c1} fillOpacity="0.35" stroke={c1} strokeWidth="2" />
          <line x1="35" y1="32" x2="61" y2="32" stroke={c2} strokeWidth="4" strokeLinecap="round" />
          <path d="M44 12L48 8L52 12" stroke={c2} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {graphicKey === 'rec-reading' && (
        <g>
          {/* Open book + bookmark */}
          <path
            d="M18 18C28 16 39 18 48 23C57 18 68 16 78 18V47C68 45 57 47 48 51C39 47 28 45 18 47V18Z"
            fill={c1}
            fillOpacity="0.16"
            stroke={c1}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="48" y1="23" x2="48" y2="51" stroke={c1} strokeWidth="1.8" />
          <path d="M25 26H41M25 32H41M25 38H37M55 26H71M55 32H71M55 38H67" stroke="#F8FAFC" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M62 16V30L65.5 27L69 30V16" fill={c2} fillOpacity="0.85" />
        </g>
      )}

      {graphicKey === 'org-dump' && (
        <g>
          {/* Brain thoughts offloading to lined list */}
          <path
            d="M28 44C21 44 17 39 17 33C17 29 19 25 23 23C24 18 29 15 34 16C39 16 42 20 42 26V44H28Z"
            fill={c1}
            fillOpacity="0.2"
            stroke={c1}
            strokeWidth="2"
          />
          <path d="M44 26H53M50 22L54 26L50 30" stroke={c2} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="57" y="14" width="23" height="36" rx="2" fill={c1} fillOpacity="0.12" stroke={c1} strokeWidth="1.8" />
          <path d="M62 23H75M62 30H75M62 37H71" stroke="#F8FAFC" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="65" cy="43" r="3" stroke={c2} strokeWidth="1.8" />
        </g>
      )}

      {graphicKey === 'org-anchor' && (
        <g>
          {/* Heavy anchor & glowing focus target */}
          <circle cx="48" cy="17" r="4.5" stroke={c2} strokeWidth="2" />
          <line x1="48" y1="22" x2="48" y2="49" stroke={c1} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="36" y1="29" x2="60" y2="29" stroke={c1} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M27 38C29 47 38 51 48 51C58 51 67 47 69 38" stroke={c1} strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M24 41L27 36L31 40M65 40L69 36L72 41" stroke={c2} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {graphicKey === 'org-triage' && (
        <g>
          {/* Stacked tabs funneling into clean folder */}
          <rect x="18" y="14" width="22" height="14" rx="1.5" fill={c1} fillOpacity="0.15" stroke={c1} strokeWidth="1.6" transform="rotate(-6 18 14)" />
          <rect x="24" y="26" width="22" height="14" rx="1.5" fill={c1} fillOpacity="0.22" stroke={c1} strokeWidth="1.6" transform="rotate(4 24 26)" />
          <path d="M49 32H58M55 28L59 32L55 36" stroke={c2} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M62 20H70L73 24H82V46H62V20Z" fill={c2} fillOpacity="0.2" stroke={c2} strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}

      {graphicKey === 'org-calendar' && (
        <g>
          {/* 7-day sweep calendar */}
          <rect x="22" y="14" width="52" height="38" rx="2" fill={c1} fillOpacity="0.12" stroke={c1} strokeWidth="2" />
          <line x1="22" y1="24" x2="74" y2="24" stroke={c1} strokeWidth="1.8" />
          <line x1="35" y1="10" x2="35" y2="17" stroke={c2} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="61" y1="10" x2="61" y2="17" stroke={c2} strokeWidth="2.5" strokeLinecap="round" />
          <rect x="28" y="29" width="10" height="7" rx="1" fill={c2} fillOpacity="0.7" />
          <rect x="43" y="29" width="10" height="7" rx="1" fill={c1} fillOpacity="0.3" />
          <rect x="58" y="29" width="10" height="7" rx="1" fill={c1} fillOpacity="0.3" />
          <rect x="28" y="40" width="10" height="7" rx="1" fill={c1} fillOpacity="0.3" />
          <rect x="43" y="40" width="10" height="7" rx="1" fill={c2} fillOpacity="0.7" />
          <rect x="58" y="40" width="10" height="7" rx="1" fill={c1} fillOpacity="0.3" />
        </g>
      )}

      {graphicKey === 'org-grocery' && (
        <g>
          {/* Fresh grocery basket & produce */}
          <path d="M22 28H74L68 50H28L22 28Z" fill={c1} fillOpacity="0.18" stroke={c1} strokeWidth="2" strokeLinejoin="round" />
          <path d="M35 28L42 15M61 28L54 15" stroke={c2} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="38" cy="24" r="5" fill={c2} fillOpacity="0.35" stroke={c2} strokeWidth="1.6" />
          <path d="M51 27C51 20 56 16 61 18C62 23 58 28 51 27Z" fill={c1} fillOpacity="0.45" stroke={c1} strokeWidth="1.6" />
          <line x1="36" y1="35" x2="36" y2="44" stroke={c1} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="48" y1="35" x2="48" y2="44" stroke={c1} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="60" y1="35" x2="60" y2="44" stroke={c1} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}

      {graphicKey === 'org-prime' && (
        <g>
          {/* Lofi headphones + equalizer + moon + execution arrow */}
          <path d="M24 34V30A18 18 0 0 1 60 30V34" stroke={c1} strokeWidth="2.5" fill="none" />
          <rect x="19" y="31" width="7" height="14" rx="2.5" fill={c2} fillOpacity="0.35" stroke={c2} strokeWidth="1.8" />
          <rect x="58" y="31" width="7" height="14" rx="2.5" fill={c2} fillOpacity="0.35" stroke={c2} strokeWidth="1.8" />
          {/* Lofi audio waveform */}
          <line x1="35" y1="35" x2="35" y2="43" stroke={c1} strokeWidth="2" strokeLinecap="round" />
          <line x1="42" y1="31" x2="42" y2="45" stroke={c2} strokeWidth="2" strokeLinecap="round" />
          <line x1="49" y1="34" x2="49" y2="43" stroke={c1} strokeWidth="2" strokeLinecap="round" />
          {/* Crescent moon + forward execute chevron */}
          <path d="M74 14A6 6 0 1 0 81 21A4.8 4.8 0 1 1 74 14Z" fill={c2} />
          <path d="M70 36L78 41L70 46" stroke={c1} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {graphicKey === 'cln-2min' && (
        <g>
          {/* 2-minute stopwatch + clean bin */}
          <circle cx="35" cy="34" r="14" fill={c1} fillOpacity="0.14" stroke={c1} strokeWidth="2" />
          <line x1="35" y1="15" x2="35" y2="20" stroke={c2} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M35 34L35 25M35 34L42 38" stroke={c2} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M58 24H76L74 49H60L58 24Z" fill={c1} fillOpacity="0.18" stroke={c1} strokeWidth="2" strokeLinejoin="round" />
          <line x1="55" y1="24" x2="79" y2="24" stroke={c2} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="64" y1="30" x2="64" y2="43" stroke={c1} strokeWidth="1.6" strokeLinecap="round" />
          <line x1="70" y1="30" x2="70" y2="43" stroke={c1} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}

      {graphicKey === 'cln-laundry' && (
        <g>
          {/* Hamper basket + folded shirt */}
          <path d="M22 28H54L50 50H26L22 28Z" fill={c1} fillOpacity="0.16" stroke={c1} strokeWidth="2" strokeLinejoin="round" />
          <line x1="20" y1="28" x2="56" y2="28" stroke={c2} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M31 34L33 44M38 34V44M45 34L43 44" stroke={c1} strokeWidth="1.6" strokeLinecap="round" />
          {/* Folded garment */}
          <rect x="60" y="23" width="20" height="14" rx="2" fill={c2} fillOpacity="0.22" stroke={c2} strokeWidth="1.8" />
          <rect x="60" y="39" width="20" height="10" rx="2" fill={c1} fillOpacity="0.22" stroke={c1} strokeWidth="1.8" />
        </g>
      )}

      {graphicKey === 'cln-homing' && (
        <g>
          {/* 10-slot organized homing grid */}
          <rect x="18" y="16" width="60" height="32" rx="2" fill={c1} fillOpacity="0.1" stroke={c1} strokeWidth="1.8" />
          {[0, 1, 2, 3, 4].map((col) => (
            <g key={col}>
              <rect
                x={22 + col * 11}
                y={20}
                width="8"
                height="9"
                rx="1"
                fill={col < 4 ? c1 : c2}
                fillOpacity={col < 4 ? 0.35 : 0.7}
              />
              <rect
                x={22 + col * 11}
                y={33}
                width="8"
                height="9"
                rx="1"
                fill={col % 2 === 0 ? c2 : c1}
                fillOpacity={0.4}
              />
            </g>
          ))}
        </g>
      )}

      {graphicKey === 'cln-desk' && (
        <g>
          {/* Clean desk horizon + laptop + mug */}
          <line x1="14" y1="47" x2="82" y2="47" stroke={c1} strokeWidth="2.4" strokeLinecap="round" />
          <rect x="28" y="20" width="32" height="21" rx="2" fill={c1} fillOpacity="0.16" stroke={c1} strokeWidth="2" />
          <path d="M24 44H64" stroke={c2} strokeWidth="2.5" strokeLinecap="round" />
          <rect x="68" y="34" width="9" height="11" rx="1.5" fill={c2} fillOpacity="0.25" stroke={c2} strokeWidth="1.6" />
          <path d="M77 37H79.5A1.5 1.5 0 0 1 79.5 42H77" stroke={c2} strokeWidth="1.5" />
        </g>
      )}

      {graphicKey === 'cln-pots' && (
        <g>
          {/* Soaking pot + soap bubbles + dish */}
          <path d="M22 30H58V44A5 5 0 0 1 53 49H27A5 5 0 0 1 22 44V30Z" fill={c1} fillOpacity="0.2" stroke={c1} strokeWidth="2" />
          <line x1="16" y1="32" x2="22" y2="32" stroke={c2} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="58" y1="32" x2="64" y2="32" stroke={c2} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="33" cy="21" r="3.5" stroke={c2} strokeWidth="1.6" />
          <circle cx="44" cy="17" r="4.5" fill={c2} fillOpacity="0.2" stroke={c2} strokeWidth="1.6" />
          <circle cx="53" cy="23" r="2.5" stroke={c1} strokeWidth="1.6" />
          <circle cx="72" cy="39" r="9" fill={c1} fillOpacity="0.15" stroke={c1} strokeWidth="1.8" />
          <circle cx="72" cy="39" r="4.5" stroke={c2} strokeWidth="1.4" />
        </g>
      )}

      {graphicKey === 'cln-kitchen' && (
        <g>
          {/* Kitchen counter + bowl + knife + sparkle */}
          <line x1="16" y1="47" x2="80" y2="47" stroke={c1} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M24 33H52A14 14 0 0 1 24 33Z" fill={c1} fillOpacity="0.26" stroke={c1} strokeWidth="2" />
          <path d="M58 28L76 28L72 34H58V28Z" fill={c2} fillOpacity="0.3" stroke={c2} strokeWidth="1.8" />
          <line x1="52" y1="31" x2="58" y2="31" stroke="#F8FAFC" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M38 14L39.8 18L44 19.8L39.8 21.6L38 26L36.2 21.6L32 19.8L36.2 18Z" fill={c2} />
        </g>
      )}

      {graphicKey === 'sys-medanchor' && (
        <g>
          {/* Launch pad organizer tray + key */}
          <rect x="18" y="20" width="38" height="26" rx="2" fill={c1} fillOpacity="0.16" stroke={c1} strokeWidth="2" />
          <line x1="31" y1="20" x2="31" y2="46" stroke={c1} strokeWidth="1.5" />
          <line x1="44" y1="20" x2="44" y2="46" stroke={c1} strokeWidth="1.5" />
          <circle cx="24.5" cy="33" r="3" fill={c2} />
          <circle cx="37.5" cy="33" r="3" fill={c2} fillOpacity="0.55" />
          <circle cx="50.5" cy="33" r="3" fill={c1} />
          {/* Launch key */}
          <circle cx="71" cy="24" r="5" stroke={c2} strokeWidth="2" />
          <path d="M71 29V47M71 40H76M71 45H75" stroke={c2} strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {graphicKey === 'sys-frictionfix' && (
        <g>
          {/* Precision wrench + gear */}
          <circle cx="62" cy="35" r="11" fill={c1} fillOpacity="0.16" stroke={c1} strokeWidth="2" />
          <circle cx="62" cy="35" r="4" stroke={c2} strokeWidth="1.8" />
          <path d="M62 21V24M62 46V49M48 35H51M73 35H76" stroke={c1} strokeWidth="2" strokeLinecap="round" />
          <path
            d="M23 44L41 26C40 22 42 17 46 16C48 15.5 49 16 47 18L44 21L47 24L50 21C52 19 52.5 20 52 22C51 26 46 28 42 27L24 45"
            stroke={c2}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}

      {graphicKey === 'sys-evening' && (
        <g>
          {/* Bedside warm lamp + away phone + crescent */}
          <path d="M24 22H42L46 34H20L24 22Z" fill={c2} fillOpacity="0.28" stroke={c2} strokeWidth="2" strokeLinejoin="round" />
          <line x1="33" y1="34" x2="33" y2="49" stroke={c1} strokeWidth="2.2" />
          <line x1="25" y1="49" x2="41" y2="49" stroke={c1} strokeWidth="2.2" strokeLinecap="round" />
          <rect x="61" y="25" width="14" height="24" rx="2" fill={c1} fillOpacity="0.15" stroke={c1} strokeWidth="1.8" />
          <line x1="66" y1="45" x2="70" y2="45" stroke={c2} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M67 11A5.5 5.5 0 1 0 74 18A4.2 4.2 0 1 1 67 11Z" fill={c2} />
        </g>
      )}

      {graphicKey === 'sys-experiment' && (
        <g>
          {/* Lab flask + N=1 waveform */}
          <path d="M32 14H44M35 14V25L24 47A2 2 0 0 0 26 50H50A2 2 0 0 0 52 47L41 25V14" fill={c1} fillOpacity="0.18" stroke={c1} strokeWidth="2" strokeLinejoin="round" />
          <path d="M28 40H48L50 48H26L28 40Z" fill={c2} fillOpacity="0.35" />
          <circle cx="36" cy="34" r="1.8" fill={c2} />
          <circle cx="40" cy="29" r="1.4" fill="#F8FAFC" />
          <path d="M56 34H62L66 23L71 42L76 31H82" stroke={c2} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {graphicKey === 'sys-workflow' && (
        <g>
          {/* Modular workflow nodes & smooth pipeline arrow */}
          <rect x="17" y="18" width="16" height="14" rx="2" fill={c1} fillOpacity="0.2" stroke={c1} strokeWidth="1.8" />
          <rect x="40" y="32" width="16" height="14" rx="2" fill={c2} fillOpacity="0.25" stroke={c2} strokeWidth="1.8" />
          <rect x="63" y="18" width="16" height="14" rx="2" fill={c1} fillOpacity="0.2" stroke={c1} strokeWidth="1.8" />
          <path d="M33 25H40V32M56 39H63V32" stroke={c2} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M77 25L82 25M79 22L82 25L79 28" stroke="#F8FAFC" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {graphicKey === 'sys-infra' && (
        <g>
          {/* Isometric architectural foundation blocks */}
          <polygon points="48,14 64,22 48,30 32,22" fill={c2} fillOpacity="0.32" stroke={c2} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="32,22 48,30 48,46 32,38" fill={c1} fillOpacity="0.26" stroke={c1} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="64,22 48,30 48,46 64,38" fill={c1} fillOpacity="0.14" stroke={c1} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M22 44L48 56L74 44" stroke={c1} strokeOpacity="0.55" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}

      {graphicKey === 'fallback-recovery' && (
        <g>
          <path d="M48 14L66 22V34C66 44 58 50 48 54C38 50 30 44 30 34V22L48 14Z" fill={c1} fillOpacity="0.18" stroke={c1} strokeWidth="2" />
          <path d="M36 34H42L46 27L50 40L54 34H60" stroke={c2} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {graphicKey === 'fallback-organize' && (
        <g>
          <circle cx="48" cy="32" r="17" fill={c1} fillOpacity="0.15" stroke={c1} strokeWidth="2" />
          <polygon points="48,20 53,32 48,44 43,32" fill={c2} fillOpacity="0.45" stroke={c2} strokeWidth="1.6" />
          <circle cx="48" cy="32" r="2.2" fill="#F8FAFC" />
        </g>
      )}

      {graphicKey === 'fallback-clean' && (
        <g>
          <polygon points="48,14 66,32 48,50 30,32" fill={c1} fillOpacity="0.2" stroke={c1} strokeWidth="2" />
          <path d="M48 22L50.5 29.5L58 32L50.5 34.5L48 42L45.5 34.5L38 32L45.5 29.5Z" fill={c2} />
        </g>
      )}

      {graphicKey === 'fallback-systems' && (
        <g>
          <polygon points="48,14 64,23 64,41 48,50 32,41 32,23" fill={c1} fillOpacity="0.18" stroke={c1} strokeWidth="2" />
          <circle cx="48" cy="32" r="6" stroke={c2} strokeWidth="2" />
          <path d="M48 20V26M48 38V44M37 26L43 29M53 35L59 38M59 26L53 29M43 35L37 38" stroke={c2} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

export function JobCardGraphic({ quest }: JobGraphicProps) {
  const [imgError, setImgError] = useState(false);
  const isReward = quest.id === CYCLE_REWARD_CARD_ID;
  const palette = isReward ? REWARD_PALETTE : SECTOR_PALETTES[quest.sector];
  const backdropSrc = selectBackdropSrc(quest);
  const graphicKey = resolveGraphicKey(quest);

  return (
    <div
      data-testid="focus-job-scene"
      className={`relative w-full h-44 sm:h-56 overflow-hidden border-b ${palette.borderTint} bg-gradient-to-br ${palette.surfaceTint} select-none`}
    >
      {/* Vivid photographic scene revealed on entering the job */}
      {!imgError && (
        <motion.img
          initial={{ opacity: 0.35, scale: 1.06 }}
          animate={{ opacity: 0.96, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          src={backdropSrc}
          alt={`${quest.title} scene`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
      )}

      {/* Subtle bottom vignette so card body and corner emblem stay legible */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#06070B]/90 via-[#06070B]/15 to-[#06070B]/25"
      />

      {/* Task icon anchored cleanly in bottom-left */}
      <div className="relative z-10 h-full p-4 flex items-end justify-between">
        <div
          className={`flex items-center justify-center cyber-chamfer-sm border ${palette.borderTint} bg-[#06070B]/85 backdrop-blur-sm w-20 h-14 sm:w-24 sm:h-16`}
          style={{ boxShadow: `0 0 22px ${palette.glow}` }}
        >
          <JobVectorSvg
            graphicKey={graphicKey}
            palette={palette}
            className="w-16 h-11 sm:w-20 sm:h-14"
          />
        </div>
      </div>
    </div>
  );
}

export function JobEmblemThumb({
  quest,
  size = 'sm',
}: {
  quest: RecoveryQuest;
  size?: 'sm' | 'md';
}) {
  const isReward = quest.id === CYCLE_REWARD_CARD_ID;
  const palette = isReward ? REWARD_PALETTE : SECTOR_PALETTES[quest.sector];
  const graphicKey = resolveGraphicKey(quest);

  const boxSize = size === 'md' ? 'w-16 h-12 sm:w-18 sm:h-13' : 'w-14 h-10';
  const svgSize = size === 'md' ? 'w-14 h-10' : 'w-12 h-8';

  return (
    <div
      aria-hidden="true"
      className={`${boxSize} cyber-chamfer-sm border ${palette.borderTint} bg-[#080C16] flex items-center justify-center shrink-0`}
      style={{ boxShadow: `0 0 14px ${palette.glow}` }}
    >
      <JobVectorSvg graphicKey={graphicKey} palette={palette} className={svgSize} />
    </div>
  );
}
