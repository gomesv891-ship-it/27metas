import React, { useRef, useState } from 'react';
import { Bell, Image as ImageIcon, Trash2, Upload, X } from 'lucide-react';
import {
  Goal,
  GOAL_CATEGORIES,
  GoalCategory,
  PriorityLevel,
  ReminderFrequency,
} from '../types';
import { INSPIRATION_PRESETS, WEEKDAYS_SHORT_PT } from '../data/initialData';
import { resizeUploadedImageToDataUrl } from '../utils/storage';

interface GoalEditorModalProps {
  slotNumber: number;
  existingGoal?: Goal | null;
  customCategories: string[];
  onSave: (goalData: Omit<Goal, 'id' | 'createdAt'>, existingId?: string) => void;
  onDelete?: (goalId: string) => void;
  onClose: () => void;
}

export const GoalEditorModal: React.FC<GoalEditorModalProps> = ({
  slotNumber,
  existingGoal,
  customCategories,
  onSave,
  onDelete,
  onClose,
}) => {
  const availableCategories = Array.from(
    new Set([...GOAL_CATEGORIES, ...customCategories, ...(existingGoal?.category ? [existingGoal.category] : [])])
  );
  const [title, setTitle] = useState(existingGoal?.title || '');
  const [description, setDescription] = useState(existingGoal?.description || '');
  const [category, setCategory] = useState<GoalCategory>(
    existingGoal?.category || availableCategories[0] || 'Espiritualidade'
  );
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [startDate, setStartDate] = useState(existingGoal?.startDate || '2027-01-01');
  const [deadline, setDeadline] = useState(existingGoal?.deadline || '2027-12-31');
  const [priority, setPriority] = useState<PriorityLevel>(existingGoal?.priority || 'Média');
  const [inspirationImage, setInspirationImage] = useState(
    existingGoal?.inspirationImage || INSPIRATION_PRESETS[0].url
  );
  const [reminderEnabled, setReminderEnabled] = useState(
    existingGoal?.reminder.enabled ?? true
  );
  const [reminderFrequency, setReminderFrequency] = useState<ReminderFrequency>(
    existingGoal?.reminder.frequency || 'semanal'
  );
  const [reminderTime, setReminderTime] = useState(existingGoal?.reminder.time || '08:30');
  const [reminderDayOfWeek, setReminderDayOfWeek] = useState(
    existingGoal?.reminder.dayOfWeek ?? 1
  );
  const [reminderDayOfMonth, setReminderDayOfMonth] = useState(
    existingGoal?.reminder.dayOfMonth ?? 1
  );
  const [reminderNote, setReminderNote] = useState(existingGoal?.reminder.customNote || '');
  const [uploadError, setUploadError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    try {
      const dataUrl = await resizeUploadedImageToDataUrl(file, 720);
      setInspirationImage(dataUrl);
    } catch {
      setUploadError('Não foi possível carregar esta imagem. Tente outro arquivo.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const finalCategory = isCustomCategory
      ? customCategoryInput.trim() || 'Pessoal'
      : category.trim() || 'Pessoal';
    onSave(
      {
        slotNumber: existingGoal?.slotNumber ?? slotNumber,
        title: title.trim(),
        description: description.trim(),
        category: finalCategory,
        startDate,
        deadline,
        priority,
        inspirationImage,
        reminder: {
          enabled: reminderEnabled,
          frequency: reminderFrequency,
          time: reminderTime,
          dayOfWeek: reminderFrequency === 'semanal' ? reminderDayOfWeek : undefined,
          dayOfMonth: reminderFrequency === 'mensal' ? reminderDayOfMonth : undefined,
          customNote: reminderNote.trim() || undefined,
        },
        manualCompleted: existingGoal?.manualCompleted ?? false,
        completedAt: existingGoal?.completedAt,
      },
      existingGoal?.id
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#092332]/45 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-editor-title"
    >
      <div className="w-full sm:max-w-xl max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white/95 backdrop-blur-xl shadow-2xl border border-white animate-settle overflow-hidden">
        {/* Drag handle on mobile */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-sky-200" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-sky-900/8">
          <div>
            <p className="text-xs font-medium text-[#4C7083] tabular-nums">
              Meta {String(existingGoal?.slotNumber ?? slotNumber).padStart(2, '0')} de 27
            </p>
            <h2
              id="goal-editor-title"
              className="font-display text-2xl font-semibold text-[#0F2D3E] leading-tight"
            >
              {existingGoal ? 'Editar meta' : 'Nova meta para 2027'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl text-[#4C7083] hover:bg-sky-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-5 flex-1">
          <div>
            <label className="block text-xs font-semibold text-[#2E5266] mb-1.5">
              Título da meta
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Digite o título da sua meta"
              className="w-full px-4 py-3 rounded-2xl bg-sky-50/60 border border-sky-200/80 text-sm text-[#0F2D3E] focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2E5266] mb-1.5">
              Descrição
            </label>
            <textarea
              rows={3}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva os detalhes e o propósito desta meta"
              className="w-full px-4 py-3 rounded-2xl bg-sky-50/60 border border-sky-200/80 text-sm text-[#0F2D3E] focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30 resize-none"
            />
          </div>

          {/* Category (Customizable) & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-[#2E5266]">
                  Categoria
                </label>
                <button
                  type="button"
                  onClick={() => setIsCustomCategory((prev) => !prev)}
                  className="text-[11px] font-semibold text-[#0E7490] hover:underline"
                >
                  {isCustomCategory ? 'Escolher da lista' : '+ Personalizar'}
                </button>
              </div>
              {isCustomCategory ? (
                <input
                  type="text"
                  maxLength={40}
                  value={customCategoryInput}
                  onChange={(e) => setCustomCategoryInput(e.target.value)}
                  placeholder="Digite o nome da categoria"
                  required
                  className="w-full px-3.5 py-3 rounded-2xl bg-sky-50/60 border border-sky-200/80 text-sm text-[#0F2D3E] focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30"
                />
              ) : (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-2xl bg-sky-50/60 border border-sky-200/80 text-sm text-[#0F2D3E] focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30"
                >
                  {availableCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2E5266] mb-1.5">
                Nível de prioridade
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-sky-50/80 rounded-2xl border border-sky-200/60">
                {(['Baixa', 'Média', 'Alta'] as PriorityLevel[]).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setPriority(level)}
                    className={`min-h-[38px] rounded-xl text-xs font-semibold transition-colors ${
                      priority === level
                        ? 'bg-[#0E7490] text-white shadow-sm'
                        : 'text-[#3B6073] hover:bg-white/70'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2E5266] mb-1.5">
                Data de início
              </label>
              <input
                type="date"
                min="2027-01-01"
                max="2027-12-31"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-3 rounded-2xl bg-sky-50/60 border border-sky-200/80 text-sm text-[#0F2D3E] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2E5266] mb-1.5">
                Prazo final
              </label>
              <input
                type="date"
                min="2027-01-01"
                max="2027-12-31"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3.5 py-3 rounded-2xl bg-sky-50/60 border border-sky-200/80 text-sm text-[#0F2D3E] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30"
              />
            </div>
          </div>

          {/* Inspiration Image */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-[#2E5266] flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-[#0E7490]" />
                Imagem de inspiração
              </label>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs font-semibold text-[#0E7490] hover:underline flex items-center gap-1 min-h-[36px]"
              >
                <Upload className="w-3.5 h-3.5" />
                Enviar foto do iPhone
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </div>

            {uploadError && <p className="text-xs text-rose-600 mb-2">{uploadError}</p>}

            <div className="grid grid-cols-4 gap-2">
              {INSPIRATION_PRESETS.map((preset) => {
                const selected = inspirationImage === preset.url;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setInspirationImage(preset.url)}
                    className={`relative aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all ${
                      selected
                        ? 'border-[#0E7490] ring-2 ring-[#0E7490]/30'
                        : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt={preset.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>

            {inspirationImage &&
              !INSPIRATION_PRESETS.some((p) => p.url === inspirationImage) && (
                <div className="mt-2.5 flex items-center gap-3 p-2 rounded-2xl bg-sky-50/70">
                  <img
                    src={inspirationImage}
                    alt="Foto personalizada da meta"
                    referrerPolicy="no-referrer"
                    className="w-16 h-12 rounded-xl object-cover"
                  />
                  <span className="text-xs text-[#2E5266] font-medium">
                    Foto pessoal selecionada
                  </span>
                </div>
              )}
          </div>

          {/* Personalized Reminder */}
          <div className="p-4 rounded-2xl bg-sky-50/60 border border-sky-200/70 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#0E7490]" />
                <span className="text-sm font-semibold text-[#0F2D3E]">
                  Lembrete personalizado
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={reminderEnabled}
                onClick={() => setReminderEnabled((prev) => !prev)}
                className={`w-12 h-7 rounded-full transition-colors relative ${
                  reminderEnabled ? 'bg-[#0E7490]' : 'bg-sky-200'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    reminderEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {reminderEnabled && (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#4C7083] mb-1">
                      Frequência
                    </label>
                    <select
                      value={reminderFrequency}
                      onChange={(e) =>
                        setReminderFrequency(e.target.value as ReminderFrequency)
                      }
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E]"
                    >
                      <option value="diario">Diário</option>
                      <option value="semanal">Semanal</option>
                      <option value="mensal">Mensal</option>
                      <option value="unico">No prazo</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4C7083] mb-1">
                      Horário
                    </label>
                    <input
                      type="time"
                      value={reminderTime}
                      onChange={(e) => setReminderTime(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E] tabular-nums"
                    />
                  </div>
                </div>

                {reminderFrequency === 'semanal' && (
                  <div className="flex items-center gap-1 justify-between">
                    {WEEKDAYS_SHORT_PT.map((wd, idx) => (
                      <button
                        key={wd}
                        type="button"
                        onClick={() => setReminderDayOfWeek(idx)}
                        className={`min-h-[36px] flex-1 rounded-xl text-[11px] font-semibold transition-colors ${
                          reminderDayOfWeek === idx
                            ? 'bg-[#0E7490] text-white'
                            : 'bg-white text-[#4C7083] hover:bg-sky-100/70'
                        }`}
                      >
                        {wd}
                      </button>
                    ))}
                  </div>
                )}

                {reminderFrequency === 'mensal' && (
                  <div>
                    <label className="block text-xs font-medium text-[#4C7083] mb-1">
                      Dia do mês (1 a 28)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={28}
                      value={reminderDayOfMonth}
                      onChange={(e) =>
                        setReminderDayOfMonth(
                          Math.max(1, Math.min(28, Number(e.target.value) || 1))
                        )
                      }
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E] tabular-nums"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#4C7083] mb-1">
                    Mensagem do lembrete
                  </label>
                  <input
                    type="text"
                    value={reminderNote}
                    onChange={(e) => setReminderNote(e.target.value)}
                    placeholder="Ex.: Um passo de fé hoje aproxima você desta meta."
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Delete option if editing */}
          {existingGoal && onDelete && (
            <div className="pt-2 border-t border-sky-900/8">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1.5 min-h-[40px]"
                >
                  <Trash2 className="w-4 h-4" />
                  Excluir esta meta e liberar o espaço #{String(existingGoal.slotNumber).padStart(2, '0')}
                </button>
              ) : (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-rose-800">
                    Confirmar exclusão desta meta?
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-3 py-1.5 rounded-xl bg-white text-xs font-medium text-slate-700"
                    >
                      Não
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(existingGoal.id)}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                    >
                      Sim, excluir
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Footer Buttons */}
          <div className="sticky bottom-0 bg-white/95 pt-3 pb-safe flex items-center gap-3 border-t border-sky-900/8">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[48px] rounded-2xl bg-sky-50 text-[#2E5266] text-sm font-semibold hover:bg-sky-100 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-[1.6] min-h-[48px] rounded-2xl bg-[#0E7490] text-white text-sm font-semibold hover:bg-[#0B5F76] shadow-md shadow-sky-900/15 transition-colors"
            >
              {existingGoal ? 'Salvar alterações' : 'Cadastrar meta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
