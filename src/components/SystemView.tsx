import { useState } from 'react';
import {
  AlertTriangle,
  Cloud,
  Eye,
  EyeOff,
  Film,
  LogIn,
  LogOut,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import systemWorkbenchImg from '../assets/images/photo_system_workbench_1795941666202.jpg';
import { JobEmblemThumb } from './JobGraphic';
import { findMissingStarterQuests } from '../game/rules';
import { createStarterQuests } from '../game/seedData';
import { SECTORS, type RecoveryQuest } from '../types/recovery';

interface SystemViewProps {
  uid: string;
  displayName: string;
  isAuthenticated: boolean;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  quests: RecoveryQuest[];
  hiddenQuestIds: string[];
  pinnedQuestIds: string[];
  onToggleHideQuest: (questId: string) => void;
  onTogglePinQuest: (questId: string) => void;
  onEditQuest: (quest: RecoveryQuest) => void;
  onDeleteQuestPermanently: (questId: string) => void;
  onRestoreStarterQuest: (quest: RecoveryQuest) => void;
  onRestoreAllBaseCards: (missingQuests: RecoveryQuest[]) => void;
  onOpenNewQuest: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenTitleScreen: () => void;
  onFactoryReset: () => void;
  resetBusy?: boolean;
}

const SYSTEM_ART_SRC = systemWorkbenchImg;

export function SystemView({
  uid,
  displayName,
  isAuthenticated,
  authBusy,
  onSignIn,
  onSignOut,
  quests,
  hiddenQuestIds,
  pinnedQuestIds,
  onToggleHideQuest,
  onTogglePinQuest,
  onEditQuest,
  onDeleteQuestPermanently,
  onRestoreStarterQuest,
  onRestoreAllBaseCards,
  onOpenNewQuest,
  soundEnabled,
  onToggleSound,
  onOpenTitleScreen,
  onFactoryReset,
  resetBusy = false,
}: SystemViewProps) {
  const [deckSection, setDeckSection] = useState<'library' | 'base'>('library');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmFactoryReset, setConfirmFactoryReset] = useState(false);
  const [systemImgError, setSystemImgError] = useState(false);

  const hiddenSet = new Set(hiddenQuestIds);
  const pinnedSet = new Set(pinnedQuestIds);
  const baseCards = createStarterQuests(uid);
  const baseCardIds = new Set(baseCards.map((q) => q.id));
  const missingBaseCards = findMissingStarterQuests(quests, baseCards);
  const questsById = new Map(quests.map((q) => [q.id, q]));

  return (
    <section aria-label="System Configuration and Deck Builder" className="space-y-6">
      {/* Unified System Configuration & Cloud Sync Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 cyber-hud-panel cyber-chamfer relative overflow-hidden p-5 sm:p-6 flex flex-col justify-between gap-4">
          {!systemImgError && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
              <img
                src={SYSTEM_ART_SRC}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setSystemImgError(true)}
                className="w-full h-full object-cover opacity-45"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#06070B]/95 via-[#06070B]/85 to-[#06070B]/65" />
            </div>
          )}

          <div className="relative z-10 space-y-1">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-5 h-5 text-[#FCEE0A]" />
              <h2 className="text-xl sm:text-2xl font-bold text-slate-50">
                System & Deck Config
              </h2>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">
              Create or edit your Job Cards (with optional checklists), toggle which cards show in
              your Deck and Cycle, restore Base Deck defaults, and manage audio or cloud sync.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleSound}
              className="px-3.5 py-2 text-xs font-semibold bg-[#080B13]/90 border border-cyan-500/35 cyber-chamfer-sm text-slate-200 hover:border-[#FCEE0A]/60 transition-colors flex items-center gap-1.5 min-h-[40px]"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-[#FCEE0A]" /> : <VolumeX className="w-4 h-4" />}
              {soundEnabled ? 'Sound On' : 'Sound Muted'}
            </button>

            <button
              type="button"
              onClick={onOpenTitleScreen}
              className="px-3.5 py-2 text-xs font-semibold bg-[#080B13]/90 border border-cyan-500/35 cyber-chamfer-sm text-slate-200 hover:border-[#FCEE0A]/60 transition-colors flex items-center gap-1.5 min-h-[40px]"
            >
              <Film className="w-4 h-4 text-cyan-300" />
              Title Card
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 cyber-hud-panel cyber-chamfer p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <Cloud className={`w-5 h-5 mt-0.5 shrink-0 ${isAuthenticated ? 'text-emerald-400' : 'text-cyan-300'}`} />
            <div className="space-y-0.5">
              <h3 className="text-base font-bold text-slate-50">
                {isAuthenticated ? `Cloud Sync Active · ${displayName}` : 'Local Browser Sanctuary'}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {isAuthenticated
                  ? 'Profile, XP, and job deck sync across devices automatically.'
                  : 'Sign in with Google to save and sync your progress across devices.'}
              </p>
            </div>
          </div>

          <div className="flex justify-start lg:justify-end">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onSignOut}
                disabled={authBusy}
                aria-label={`Sign out (${displayName})`}
                className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold text-slate-100 bg-[#0D1320] border border-cyan-500/35 cyber-chamfer-sm hover:border-[#FCEE0A]/60 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap min-h-[44px] disabled:opacity-50"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={authBusy}
                className="w-full sm:w-auto px-5 py-2.5 text-xs font-bold text-slate-950 bg-[#FCEE0A] cyber-chamfer-sm hover:bg-yellow-300 active:scale-[0.97] transition-all flex items-center justify-center gap-1.5 whitespace-nowrap min-h-[44px] disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" />
                {authBusy ? 'Signing In...' : 'Sign In'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Unified Job Card Library */}
      <div className="cyber-hud-panel cyber-chamfer p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-cyan-500/20 pb-4">
          <div className="space-y-1">
            <h3 className="text-lg sm:text-xl font-bold text-slate-50">
              Job Card Library
            </h3>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              Each cycle draws up to 3 options per area so your Deck stays focused. Pin essential
              cards to lock them into every cycle, edit any card, or hide cards you want paused.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenNewQuest}
            className="w-full sm:w-auto px-4 py-2.5 text-xs sm:text-sm font-bold bg-[#FCEE0A] text-slate-950 cyber-chamfer-sm hover:bg-yellow-300 active:scale-[0.97] transition-all flex items-center justify-center gap-1.5 whitespace-nowrap min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            New Job Card
          </button>
        </div>

        {/* Sub-tabs: Your Library vs Base Deck */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Deck builder views"
            className="grid grid-cols-2 sm:flex w-full sm:w-auto items-center gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={deckSection === 'library'}
              onClick={() => setDeckSection('library')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold cyber-chamfer-sm transition-colors min-h-[40px] flex items-center justify-center ${
                deckSection === 'library'
                  ? 'bg-cyan-400/20 text-[#FCEE0A] border border-[#FCEE0A]/60'
                  : 'bg-[#080B13] text-slate-400 border border-slate-800 hover:text-slate-100'
              }`}
            >
              Your Cards ({quests.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={deckSection === 'base'}
              onClick={() => setDeckSection('base')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold cyber-chamfer-sm transition-colors min-h-[40px] flex items-center justify-center ${
                deckSection === 'base'
                  ? 'bg-cyan-400/20 text-[#FCEE0A] border border-[#FCEE0A]/60'
                  : 'bg-[#080B13] text-slate-400 border border-slate-800 hover:text-slate-100'
              }`}
            >
              Base Deck ({baseCards.length})
              {missingBaseCards.length > 0 ? ` · ${missingBaseCards.length} deleted` : ''}
            </button>
          </div>

          {missingBaseCards.length > 0 && (
            <button
              type="button"
              onClick={() => onRestoreAllBaseCards(missingBaseCards)}
              className="w-full sm:w-auto px-3.5 py-2 text-xs font-bold bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 cyber-chamfer-sm hover:bg-emerald-500/30 transition-colors flex items-center justify-center gap-1.5 min-h-[40px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore Missing Base Cards ({missingBaseCards.length})
            </button>
          )}
        </div>

        {/* Library View */}
        {deckSection === 'library' && (
          <div className="space-y-3">
            {quests.length === 0 ? (
              <div className="p-6 bg-[#070A12] border border-slate-800 cyber-chamfer-sm text-center space-y-3">
                <p className="text-sm text-slate-300">
                  Your card library is empty. Create a custom card or restore the Base Deck.
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onRestoreAllBaseCards(missingBaseCards)}
                    className="px-4 py-2 text-xs font-bold bg-[#FCEE0A] text-slate-950 cyber-chamfer-sm min-h-[40px]"
                  >
                    Restore Base Deck
                  </button>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80 border border-slate-800 bg-[#070A12] cyber-chamfer-sm">
                {quests.map((q) => {
                  const isHidden = hiddenSet.has(q.id);
                  const sectorMeta = SECTORS[q.sector];
                  const isConfirming = confirmDeleteId === q.id;
                  const isDefaultCard = baseCardIds.has(q.id);

                  return (
                    <div
                      key={q.id}
                      data-testid={`system-card-row-${q.id}`}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <JobEmblemThumb quest={q} />
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 tabular-nums">
                            <span className={`font-semibold ${sectorMeta.accentText}`}>
                              {sectorMeta.label}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>+{q.xpReward} XP</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {q.steps.length > 0 ? `${q.steps.length} steps` : 'Single-step'}
                            </span>
                            {isDefaultCard && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-slate-500">Base Card</span>
                              </>
                            )}
                          </div>
                          <p className={`text-sm font-semibold ${isHidden ? 'text-slate-400' : 'text-slate-100'}`}>
                            {q.title}
                          </p>
                          {q.notes && (
                            <p className="text-xs text-slate-400 line-clamp-2 sm:truncate">{q.notes}</p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
                        <button
                          type="button"
                          onClick={() => onTogglePinQuest(q.id)}
                          aria-pressed={pinnedSet.has(q.id)}
                          aria-label={
                            pinnedSet.has(q.id)
                              ? `Unpin '${q.title}' from always showing`
                              : `Pin '${q.title}' to always show in cycles`
                          }
                          className={`px-3 py-2 text-xs font-semibold cyber-chamfer-sm border transition-colors flex items-center justify-center gap-1.5 min-h-[40px] ${
                            pinnedSet.has(q.id)
                              ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                              : 'bg-[#0B101B] border-slate-700 text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                          {pinnedSet.has(q.id) ? 'Pinned' : 'Pin'}
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleHideQuest(q.id)}
                          aria-pressed={!isHidden}
                          aria-label={isHidden ? `Show '${q.title}' in deck` : `Hide '${q.title}' from deck`}
                          className={`px-3 py-2 text-xs font-semibold cyber-chamfer-sm border transition-colors flex items-center justify-center gap-1.5 min-h-[40px] ${
                            isHidden
                              ? 'bg-amber-500/12 border-amber-400/40 text-amber-300 hover:border-emerald-400/50 hover:text-emerald-300'
                              : 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300 hover:border-amber-400/50'
                          }`}
                        >
                          {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          {isHidden ? 'Hidden' : 'In Deck'}
                        </button>

                        <button
                          type="button"
                          onClick={() => onEditQuest(q)}
                          aria-label={`Edit '${q.title}'`}
                          className="px-3 py-2 text-xs font-semibold bg-[#0B101B] border border-slate-700 text-slate-200 hover:border-[#FCEE0A]/60 hover:text-[#FCEE0A] cyber-chamfer-sm transition-colors flex items-center justify-center gap-1.5 min-h-[40px]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>

                        {isConfirming ? (
                          <div className="col-span-2 grid grid-cols-2 sm:flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteQuestPermanently(q.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-3 py-2 text-xs font-bold bg-[#FF003C] text-white cyber-chamfer-sm hover:bg-rose-600 transition-colors min-h-[40px]"
                            >
                              Delete Permanently
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-3 py-2 text-xs font-medium bg-[#161D2E] text-slate-300 cyber-chamfer-sm hover:text-white min-h-[40px]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(q.id)}
                            aria-label={`Permanently delete '${q.title}'`}
                            className="px-3 py-2 text-xs font-semibold bg-[#0B101B] border border-slate-800 text-slate-400 hover:text-[#FF2A5F] hover:border-[#FF2A5F]/50 cyber-chamfer-sm transition-colors flex items-center justify-center gap-1.5 min-h-[40px]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Base Deck View */}
        {deckSection === 'base' && (
          <div className="divide-y divide-slate-800/80 border border-slate-800 bg-[#070A12] cyber-chamfer-sm">
            {baseCards.map((starter) => {
              const existing = questsById.get(starter.id);
              const isHidden = existing ? hiddenSet.has(existing.id) : false;
              const sectorMeta = SECTORS[starter.sector];

              return (
                <div
                  key={starter.id}
                  data-testid={`base-card-row-${starter.id}`}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <JobEmblemThumb quest={starter} />
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 tabular-nums">
                        <span className={`font-semibold ${sectorMeta.accentText}`}>
                          {sectorMeta.label}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>+{starter.xpReward} XP</span>
                        {!existing && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-rose-300">Removed from Library</span>
                          </>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-slate-100">{starter.title}</p>
                      {starter.notes && (
                        <p className="text-xs text-slate-400">{starter.notes}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                    {!existing ? (
                      <button
                        type="button"
                        onClick={() => onRestoreStarterQuest(starter)}
                        className="w-full sm:w-auto px-3.5 py-2 text-xs font-bold bg-[#FCEE0A] text-slate-950 cyber-chamfer-sm hover:bg-yellow-300 transition-colors flex items-center justify-center gap-1.5 min-h-[40px]"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restore Card
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onToggleHideQuest(existing.id)}
                        aria-pressed={!isHidden}
                        className={`w-full sm:w-auto px-3.5 py-2 text-xs font-semibold cyber-chamfer-sm border transition-colors flex items-center justify-center gap-1.5 min-h-[40px] ${
                          isHidden
                            ? 'bg-amber-500/12 border-amber-400/40 text-amber-300'
                            : 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                        }`}
                      >
                        {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {isHidden ? 'Hidden' : 'In Deck'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Factory Reset Everything Panel */}
      <div
        data-testid="factory-reset-section"
        className="cyber-hud-panel cyber-chamfer border-[#FF003C]/35 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#FF2A5F]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <h3 className="text-base font-bold text-slate-50">Factory Reset Everything</h3>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Wipes all Cred XP, streaks, Neuro XP, cycle counters, custom cards, and hidden/pinned
            lists, restoring factory settings with all {baseCards.length} original base cards active
            on Cycle #1.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full md:w-auto shrink-0">
          {confirmFactoryReset ? (
            <>
              <button
                type="button"
                data-testid="confirm-factory-reset-btn"
                disabled={resetBusy}
                onClick={() => {
                  setConfirmFactoryReset(false);
                  onFactoryReset();
                }}
                className="px-4 py-2.5 text-xs font-bold bg-[#FF003C] text-white cyber-chamfer-sm hover:bg-rose-600 transition-colors min-h-[44px] disabled:opacity-50"
              >
                {resetBusy ? 'Resetting...' : 'Confirm Reset Everything'}
              </button>
              <button
                type="button"
                disabled={resetBusy}
                onClick={() => setConfirmFactoryReset(false)}
                className="px-4 py-2.5 text-xs font-semibold bg-[#161D2E] text-slate-200 border border-slate-700 cyber-chamfer-sm hover:text-white transition-colors min-h-[44px]"
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              type="button"
              data-testid="factory-reset-btn"
              disabled={resetBusy}
              onClick={() => setConfirmFactoryReset(true)}
              className="col-span-2 sm:col-span-1 w-full sm:w-auto px-4 py-2.5 text-xs font-bold bg-[#0B101B] border border-[#FF003C]/50 text-[#FF2A5F] hover:bg-[#FF003C] hover:text-white cyber-chamfer-sm transition-colors flex items-center justify-center gap-1.5 min-h-[44px] disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Everything
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
