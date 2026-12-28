import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Heart,
  History,
  Lock,
  Plus,
  Share2,
  Trash2,
  Unlock,
} from 'lucide-react';
import { AppState, DailyVerse, FaithEntry, FaithEntryType } from '../types';
import {
  BIBLE_COPYRIGHT_NOTICE,
  getCurrent2027DayOfYear,
  getVerseByDate2027,
  getVerseByDayOfYear,
  VERSES_2027,
} from '../data/verses2027';
import { formatShortDateBR } from '../utils/notifications';

interface FaithViewProps {
  state: AppState;
  onAddEntry: (entry: Omit<FaithEntry, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateEntry: (entryId: string, patch: Partial<FaithEntry>) => void;
  onDeleteEntry: (entryId: string) => void;
  onToggleFavoriteVerse: (dayOfYear: number) => void;
  onRecordVerseViewed: (dayOfYear: number) => void;
  onShareVerse: (verse: DailyVerse) => void;
}

const ENTRY_TYPE_LABELS: Record<FaithEntryType, string> = {
  oracao: 'Oração',
  agradecimento: 'Agradecimento',
  pedido: 'Pedido pessoal',
  reflexao: 'Reflexão',
};

export const FaithView: React.FC<FaithViewProps> = ({
  state,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onToggleFavoriteVerse,
  onRecordVerseViewed,
  onShareVerse,
}) => {
  const [subTab, setSubTab] = useState<'diario' | 'versiculos' | 'favoritos'>('diario');
  const [unlocked, setUnlocked] = useState(!state.profile.faithPinEnabled);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  // Journal state
  const [typeFilter, setTypeFilter] = useState<'todos' | FaithEntryType>('todos');
  const [showComposer, setShowComposer] = useState(false);
  const [editingEntry, setEditingEntry] = useState<FaithEntry | null>(null);
  const [entryType, setEntryType] = useState<FaithEntryType>('oracao');
  const [entryTitle, setEntryTitle] = useState('');
  const [entryContent, setEntryContent] = useState('');
  const [entryDate, setEntryDate] = useState('2027-01-01');

  // Bible verse browser state
  const todayDay = getCurrent2027DayOfYear();
  const [browsingDay, setBrowsingDay] = useState<number>(todayDay);
  const [showVerseHistory, setShowVerseHistory] = useState(false);

  const currentVerse = useMemo(() => getVerseByDayOfYear(browsingDay), [browsingDay]);
  const isCurrentFavorite = state.favoriteVerseDays.includes(currentVerse.dayOfYear);

  const favoriteVerses = useMemo(
    () =>
      state.favoriteVerseDays
        .map((day) => getVerseByDayOfYear(day))
        .sort((a, b) => a.dayOfYear - b.dayOfYear),
    [state.favoriteVerseDays]
  );

  const viewedVerses = useMemo(
    () =>
      state.viewedVerseDays
        .slice()
        .reverse()
        .map((day) => getVerseByDayOfYear(day)),
    [state.viewedVerseDays]
  );

  const filteredEntries = useMemo(() => {
    return state.faithEntries
      .filter((e) => (typeFilter === 'todos' ? true : e.type === typeFilter))
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [state.faithEntries, typeFilter]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === state.profile.faithPin) {
      setUnlocked(true);
      setPinError('');
      setPinInput('');
    } else {
      setPinError('Código incorreto. Tente novamente.');
    }
  };

  const openNewComposer = (presetType?: FaithEntryType) => {
    setEditingEntry(null);
    setEntryType(presetType || 'oracao');
    setEntryTitle('');
    setEntryContent('');
    setEntryDate(currentVerse.date2027);
    setShowComposer(true);
  };

  const openEditComposer = (entry: FaithEntry) => {
    setEditingEntry(entry);
    setEntryType(entry.type);
    setEntryTitle(entry.title);
    setEntryContent(entry.content);
    setEntryDate(entry.date);
    setShowComposer(true);
  };

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryContent.trim()) return;
    if (editingEntry) {
      onUpdateEntry(editingEntry.id, {
        type: entryType,
        title: entryTitle.trim() || ENTRY_TYPE_LABELS[entryType],
        content: entryContent.trim(),
        date: entryDate,
      });
    } else {
      onAddEntry({
        type: entryType,
        title: entryTitle.trim() || ENTRY_TYPE_LABELS[entryType],
        content: entryContent.trim(),
        date: entryDate,
        answered: false,
      });
    }
    setShowComposer(false);
    setEditingEntry(null);
    setEntryTitle('');
    setEntryContent('');
  };

  const goToVerseDay = (nextDay: number) => {
    const safe = Math.max(1, Math.min(365, nextDay));
    setBrowsingDay(safe);
    onRecordVerseViewed(safe);
  };

  // Private Lock Screen
  if (state.profile.faithPinEnabled && !unlocked) {
    return (
      <div className="max-w-md mx-auto pt-8 animate-settle">
        <div className="sky-glass rounded-3xl p-6 sm:p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-sky-100 text-[#0E7490] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#0F2D3E]">
              Área Privada · Minha Fé
            </h1>
            <p className="text-sm text-[#4C7083] mt-1">
              Digite seu código de 4 dígitos para acessar suas orações e reflexões.
            </p>
          </div>
          <form onSubmit={handleUnlock} className="space-y-3">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="••••"
              className="w-full text-center tracking-[0.6em] text-2xl font-bold py-3 rounded-2xl bg-white border border-sky-200 text-[#0F2D3E] focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30"
            />
            {pinError && <p className="text-xs text-rose-600">{pinError}</p>}
            <button
              type="submit"
              className="w-full min-h-[48px] rounded-2xl bg-[#0E7490] text-white text-sm font-semibold hover:bg-[#0B5F76] transition-colors"
            >
              Desbloquear Minha Fé
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-settle">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl sm:text-[42px] font-semibold text-[#0B3B52] sky-heading-light leading-tight">
            Minha Fé
          </h1>
          <p className="text-sm text-[#144B65] sky-heading-light mt-0.5">
            Espaço privado para orações, agradecimentos, pedidos e a Palavra de Deus em 2027
          </p>
        </div>

        <div className="flex items-center gap-2 self-start">
          {state.profile.faithPinEnabled && (
            <button
              type="button"
              onClick={() => setUnlocked(false)}
              aria-label="Bloquear área Minha Fé"
              className="min-h-[42px] min-w-[42px] rounded-2xl sky-glass text-[#0E7490] flex items-center justify-center hover:bg-white"
            >
              <Unlock className="w-4 h-4" />
            </button>
          )}

          <div className="inline-flex items-center p-1 rounded-2xl sky-glass">
            {(
              [
                { id: 'diario', label: 'Diário' },
                { id: 'versiculos', label: 'Versículos 2027' },
                { id: 'favoritos', label: `Favoritos (${favoriteVerses.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  subTab === tab.id
                    ? 'bg-[#0E7490] text-white shadow-sm'
                    : 'text-[#2E5266] hover:bg-sky-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* TAB 1: PRIVATE FAITH JOURNAL */}
      {subTab === 'diario' && (
        <div className="space-y-4">
          <div className="sky-glass rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'todos', label: 'Todas as anotações' },
                  { id: 'oracao', label: 'Orações' },
                  { id: 'agradecimento', label: 'Agradecimentos' },
                  { id: 'pedido', label: 'Pedidos pessoais' },
                  { id: 'reflexao', label: 'Reflexões' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTypeFilter(f.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                    typeFilter === f.id
                      ? 'bg-[#0E7490] text-white'
                      : 'bg-sky-50/80 text-[#3B6073] hover:bg-sky-100'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => openNewComposer()}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#0E7490] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#0B5F76] shrink-0"
            >
              <Plus className="w-4 h-4" />
              Nova anotação
            </button>
          </div>

          {/* Inline Composer */}
          {showComposer && (
            <form
              onSubmit={handleSaveEntry}
              className="sky-glass rounded-3xl p-5 sm:p-6 space-y-4 animate-settle"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[#0F2D3E]">
                  {editingEntry ? 'Editar anotação' : 'Escrever no meu espaço de fé'}
                </h2>
                <span className="text-xs text-[#4C7083] inline-flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" />
                  Privado neste dispositivo
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#2E5266] mb-1">Tipo</label>
                  <select
                    value={entryType}
                    onChange={(e) => setEntryType(e.target.value as FaithEntryType)}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E]"
                  >
                    <option value="oracao">Oração</option>
                    <option value="agradecimento">Agradecimento</option>
                    <option value="pedido">Pedido pessoal</option>
                    <option value="reflexao">Reflexão</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2E5266] mb-1">
                    Título breve
                  </label>
                  <input
                    type="text"
                    value={entryTitle}
                    onChange={(e) => setEntryTitle(e.target.value)}
                    placeholder="Ex.: Gratidão pela semana"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2E5266] mb-1">Data</label>
                  <input
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2D3E] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2E5266] mb-1">
                  Escreva livremente
                </label>
                <textarea
                  rows={4}
                  required
                  value={entryContent}
                  onChange={(e) => setEntryContent(e.target.value)}
                  placeholder="Suas orações, pedidos, agradecimentos e reflexões ficam guardados aqui com carinho e privacidade..."
                  className="w-full px-4 py-3 rounded-2xl bg-white border border-sky-200 text-sm text-[#0F2D3E] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0E7490]/30 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowComposer(false);
                    setEditingEntry(null);
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold text-[#4C7083] hover:bg-sky-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0E7490] text-white text-xs font-semibold hover:bg-[#0B5F76]"
                >
                  Salvar anotação
                </button>
              </div>
            </form>
          )}

          {/* Entries Feed */}
          {filteredEntries.length === 0 ? (
            <div className="sky-glass rounded-3xl p-8 text-center space-y-2">
              <BookOpen className="w-7 h-7 text-[#0E7490] mx-auto opacity-80" />
              <p className="font-display text-2xl font-semibold text-[#0F2D3E]">
                Seu diário de fé está pronto
              </p>
              <p className="text-xs text-[#4C7083]">
                Registre suas orações, agradecimentos, pedidos pessoais e reflexões do ano.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredEntries.map((entry) => (
                <article
                  key={entry.id}
                  className="sky-glass rounded-3xl p-5 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#4C7083]">
                      <span className="font-semibold text-[#0E7490]">
                        {ENTRY_TYPE_LABELS[entry.type]}
                        {entry.answered ? ' · Respondida' : ''}
                      </span>
                      <span className="tabular-nums">{formatShortDateBR(entry.date)}</span>
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[#0F2D3E] leading-snug">
                      {entry.title}
                    </h3>
                    <p className="text-sm text-[#2C4F62] leading-relaxed whitespace-pre-wrap">
                      {entry.content}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-sky-900/8 flex items-center justify-between gap-2">
                    {(entry.type === 'oracao' || entry.type === 'pedido') ? (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateEntry(entry.id, { answered: !entry.answered })
                        }
                        className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                          entry.answered
                            ? 'bg-teal-50 text-teal-800'
                            : 'bg-sky-50 text-[#3B6073] hover:bg-sky-100'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        {entry.answered ? 'Oração respondida' : 'Marcar como respondida'}
                      </button>
                    ) : (
                      <span />
                    )}

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditComposer(entry)}
                        aria-label="Editar anotação"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#4C7083] hover:bg-sky-50 hover:text-[#0E7490]"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        aria-label="Excluir anotação"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#7BA0B2] hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: 365 DAILY VERSES OF 2027 */}
      {subTab === 'versiculos' && (
        <div className="space-y-4">
          <div className="sky-glass rounded-3xl p-5 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#0E7490] tabular-nums">
                  Dia {currentVerse.dayOfYear} de 365 · {formatShortDateBR(currentVerse.date2027)}
                </p>
                <p className="text-[11px] text-[#547A8E] mt-0.5">
                  Nova Versão Internacional ({currentVerse.translation})
                </p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="date"
                  min="2027-01-01"
                  max="2027-12-31"
                  value={currentVerse.date2027}
                  onChange={(e) => {
                    const v = getVerseByDate2027(e.target.value);
                    goToVerseDay(v.dayOfYear);
                  }}
                  aria-label="Escolher data do versículo em 2027"
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-semibold text-[#0F2D3E] tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => goToVerseDay(browsingDay - 1)}
                  disabled={browsingDay <= 1}
                  aria-label="Versículo anterior"
                  className="min-h-[42px] min-w-[42px] rounded-xl bg-sky-50 text-[#0E7490] flex items-center justify-center disabled:opacity-35"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => goToVerseDay(browsingDay + 1)}
                  disabled={browsingDay >= VERSES_2027.length}
                  aria-label="Próximo versículo"
                  className="min-h-[42px] min-w-[42px] rounded-xl bg-sky-50 text-[#0E7490] flex items-center justify-center disabled:opacity-35"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            <blockquote className="font-verse text-[20px] sm:text-[24px] leading-[1.7] font-normal text-[#0F2D3E]">
              “{currentVerse.text}”
            </blockquote>

            <p className="text-xs font-medium tracking-wide text-[#547A8E]">
              {currentVerse.reference} · {currentVerse.translation}
            </p>

            <div className="p-4 rounded-2xl bg-sky-50/75 border border-sky-200/60">
              <p className="text-xs font-semibold text-[#0E7490] mb-1">Reflexão do dia</p>
              <p className="text-sm text-[#2C4F62] leading-relaxed">{currentVerse.reflection}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-sky-900/8">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleFavoriteVerse(currentVerse.dayOfYear)}
                  className={`min-h-[42px] px-4 py-2 rounded-2xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    isCurrentFavorite
                      ? 'bg-rose-50 text-rose-600'
                      : 'bg-sky-50 text-[#2E5266] hover:bg-sky-100'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isCurrentFavorite ? 'fill-current' : ''}`} />
                  {isCurrentFavorite ? 'Salvo nos favoritos' : 'Salvar favorito'}
                </button>

                <button
                  type="button"
                  onClick={() => onShareVerse(currentVerse)}
                  className="min-h-[42px] px-4 py-2 rounded-2xl bg-sky-50 text-[#2E5266] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-sky-100"
                >
                  <Share2 className="w-4 h-4" />
                  Compartilhar
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowVerseHistory((p) => !p)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-[#0E7490] inline-flex items-center gap-1.5 hover:bg-sky-50"
              >
                <History className="w-4 h-4" />
                Histórico ({viewedVerses.length})
              </button>
            </div>

            <p className="text-[11px] text-[#6A8C9E] leading-relaxed pt-1">
              {BIBLE_COPYRIGHT_NOTICE}
            </p>
          </div>

          {showVerseHistory && (
            <div className="sky-glass rounded-3xl p-5 space-y-3 animate-settle">
              <h3 className="font-display text-2xl font-semibold text-[#0F2D3E]">
                Versículos consultados recentemente
              </h3>
              <div className="divide-y divide-sky-900/8">
                {viewedVerses.slice(0, 12).map((v) => (
                  <button
                    key={v.dayOfYear}
                    type="button"
                    onClick={() => goToVerseDay(v.dayOfYear)}
                    className="w-full py-2.5 text-left flex items-center justify-between gap-3 hover:text-[#0E7490]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F2D3E]">{v.reference}</p>
                      <p className="text-xs text-[#547A8E] truncate">{v.text}</p>
                    </div>
                    <span className="text-xs text-[#547A8E] tabular-nums shrink-0">
                      {formatShortDateBR(v.date2027)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: FAVORITE VERSES */}
      {subTab === 'favoritos' && (
        <div className="space-y-4">
          {favoriteVerses.length === 0 ? (
            <div className="sky-glass rounded-3xl p-8 text-center space-y-2">
              <Heart className="w-7 h-7 text-[#0E7490] mx-auto opacity-80" />
              <p className="font-display text-2xl font-semibold text-[#0F2D3E]">
                Nenhum versículo favoritado ainda
              </p>
              <p className="text-xs text-[#4C7083]">
                Toque no coração em qualquer versículo para guardá-lo sempre por perto.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {favoriteVerses.map((v) => (
                <div
                  key={v.dayOfYear}
                  className="sky-glass rounded-3xl p-5 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2.5">
                    <p className="text-[11px] text-[#6A8C9E] tabular-nums">
                      {formatShortDateBR(v.date2027)}
                    </p>
                    <blockquote className="font-verse text-[18px] leading-[1.68] font-normal text-[#0F2D3E]">
                      “{v.text}”
                    </blockquote>
                    <p className="text-xs font-medium tracking-wide text-[#547A8E]">
                      {v.reference} · {v.translation}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-sky-900/8 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onShareVerse(v)}
                      className="min-h-[38px] px-3 py-1 rounded-xl bg-sky-50 text-xs font-semibold text-[#2E5266] inline-flex items-center gap-1.5 hover:bg-sky-100"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Compartilhar
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavoriteVerse(v.dayOfYear)}
                      className="min-h-[38px] px-3 py-1 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1"
                    >
                      <Heart className="w-3.5 h-3.5 fill-current" />
                      Remover
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
