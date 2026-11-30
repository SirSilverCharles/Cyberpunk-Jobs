import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { motion } from 'motion/react';
import { validateQuestInput } from '../game/rules';
import {
  BLUEPRINT_LIMITS,
  type EnergyCost,
  type RecoveryQuest,
  type SectorId,
} from '../types/recovery';

interface NewQuestModalProps {
  open: boolean;
  editingQuest?: RecoveryQuest | null;
  onClose: () => void;
  onSaveQuest: (
    data: {
      title: string;
      sector: SectorId;
      energyCost: EnergyCost;
      estimatedMinutes: number;
      steps: string[];
      isDaily: boolean;
      notes: string;
      xpReward: number;
    },
    editQuestId?: string
  ) => void;
}

export function NewQuestModal({
  open,
  editingQuest = null,
  onClose,
  onSaveQuest,
}: NewQuestModalProps) {
  const [title, setTitle] = useState('');
  const [sector, setSector] = useState<SectorId>('recovery');
  const [energyCost, setEnergyCost] = useState<EnergyCost>('low');
  const [estimatedMinutes, setEstimatedMinutes] = useState(5);
  const [stepsText, setStepsText] = useState('');
  const [isDaily, setIsDaily] = useState(false);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingQuest) {
      setTitle(editingQuest.title);
      setSector(editingQuest.sector);
      setEnergyCost(editingQuest.energyCost);
      setEstimatedMinutes(editingQuest.estimatedMinutes);
      setStepsText(editingQuest.steps.join('\n'));
      setIsDaily(editingQuest.isDaily);
      setNotes(editingQuest.notes);
      setError('');
    } else {
      setTitle('');
      setSector('recovery');
      setEnergyCost('low');
      setEstimatedMinutes(5);
      setStepsText('');
      setIsDaily(false);
      setNotes('');
      setError('');
    }
  }, [open, editingQuest]);

  if (!open || typeof document === 'undefined') return null;

  const isEditing = Boolean(editingQuest);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const steps = stepsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const check = validateQuestInput({
      title,
      sector,
      energyCost,
      estimatedMinutes,
      steps,
      isDaily,
      notes,
    });

    if (!check.valid || !check.sanitized) {
      setError(check.error || 'Please check the job fields.');
      return;
    }

    onSaveQuest(check.sanitized, editingQuest?.id);
    setError('');
    onClose();
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-quest-heading"
      className="fixed inset-0 z-50 bg-[#05070D]/88 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="w-full sm:max-w-lg bg-[#0F1420] border border-cyan-500/35 rounded-t-2xl sm:rounded-xl p-4 pb-6 sm:p-6 space-y-3 sm:space-y-4 max-h-[92dvh] overflow-y-auto"
      >
        <div className="sm:hidden w-10 h-1 bg-slate-700 rounded-full mx-auto" />

        <div className="flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h2 id="new-quest-heading" className="text-lg sm:text-xl font-bold text-[#FCEE0A]">
              {isEditing ? 'Edit Job Card' : 'New Job Card'}
            </h2>
            <p className="text-xs text-slate-400">
              {isEditing
                ? 'Update this job card across your Library, Deck, and Cycle.'
                : 'Added directly to your Deck and Cycle. Checklist steps are optional.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close job card dialog"
            className="p-2 text-slate-400 hover:text-slate-100 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
          <div className="space-y-1">
            <label htmlFor="quest-title" className="block text-xs font-medium text-slate-300">
              Job Title
            </label>
            <input
              id="quest-title"
              type="text"
              maxLength={BLUEPRINT_LIMITS.QUEST_TITLE_MAX}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder={
                sector === 'systems'
                  ? 'e.g., Fix loose kitchen handle, order sharper knife, or prep cooking station'
                  : 'e.g., Clear bedside table for 2 minutes'
              }
              className="w-full px-3.5 py-2 text-sm bg-[#07090F] border border-slate-700 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#FCEE0A] min-h-[44px]"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
            <div className="col-span-2 sm:col-span-1 space-y-1">
              <label htmlFor="quest-sector" className="block text-xs font-medium text-slate-300">
                Sector
              </label>
              <select
                id="quest-sector"
                value={sector}
                onChange={(e) => setSector(e.target.value as SectorId)}
                className="w-full px-3 py-2 text-sm bg-[#07090F] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-[#FCEE0A] min-h-[44px]"
              >
                <option value="recovery">Recovery</option>
                <option value="organize">Organize</option>
                <option value="clean">Clean</option>
                <option value="systems">Build Systems</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="quest-energy" className="block text-xs font-medium text-slate-300">
                Energy Cost
              </label>
              <select
                id="quest-energy"
                value={energyCost}
                onChange={(e) => setEnergyCost(e.target.value as EnergyCost)}
                className="w-full px-3 py-2 text-sm bg-[#07090F] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-[#FCEE0A] min-h-[44px]"
              >
                <option value="low">Low (Heavy Fog)</option>
                <option value="medium">Medium (Steady)</option>
                <option value="high">High (Clear)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="quest-minutes" className="block text-xs font-medium text-slate-300">
                Minutes
              </label>
              <input
                id="quest-minutes"
                type="number"
                min={1}
                max={120}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-[#07090F] border border-slate-700 rounded-lg text-slate-100 tabular-nums focus:outline-none focus:border-[#FCEE0A] min-h-[44px]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="quest-steps" className="block text-xs font-medium text-slate-300">
              Optional Checklist Steps (one per line, max 8 — leave blank for single-step job)
            </label>
            <textarea
              id="quest-steps"
              rows={2}
              value={stepsText}
              onChange={(e) => setStepsText(e.target.value)}
              placeholder={
                sector === 'systems'
                  ? 'Pick one friction point at home\nFix, order tool, or reorder steps\nTest once to confirm it saves effort'
                  : 'Optional: break into tiny steps (or leave blank)'
              }
              className="w-full px-3.5 py-2 text-sm bg-[#07090F] border border-slate-700 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#FCEE0A]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="quest-notes" className="block text-xs font-medium text-slate-300">
              Helpful Cue or Context (optional)
            </label>
            <input
              id="quest-notes"
              type="text"
              maxLength={BLUEPRINT_LIMITS.QUEST_NOTES_MAX}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Fix broken item, buy missing tool, or reorder workflow to cut friction"
              className="w-full px-3.5 py-2.5 text-sm bg-[#07090F] border border-slate-700 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#FCEE0A] min-h-[44px]"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer min-h-[44px]">
            <input
              type="checkbox"
              checked={isDaily}
              onChange={(e) => setIsDaily(e.target.checked)}
              className="w-5 h-5 rounded border-slate-600 bg-[#07090F] accent-[#FCEE0A]"
            />
            Reset this job automatically every day
          </label>

          {error && (
            <p role="alert" className="text-xs text-rose-400 font-medium">
              {error}
            </p>
          )}

          <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-medium text-slate-300 bg-[#161D2E] rounded-lg hover:bg-slate-800 transition-colors min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-bold text-slate-950 bg-[#FCEE0A] cyber-chamfer-sm hover:bg-yellow-300 transition-colors min-h-[44px]"
            >
              {isEditing ? 'Update Job Card' : 'Save Job Card'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>,
    document.body
  );
}
