import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Award, X } from 'lucide-react';

interface CelebrationModalProps {
  userName: string;
  onClose: () => void;
}

export const CelebrationModal: React.FC<CelebrationModalProps> = ({ userName, onClose }) => {
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const colors = ['#5AB2CA', '#0E7490', '#E0F7FA', '#FFFFFF', '#BAE6FD'];
    const fire = () => {
      confetti({
        particleCount: 70,
        spread: 85,
        origin: { y: 0.55 },
        colors,
      });
    };
    fire();
    const t1 = window.setTimeout(fire, 650);
    const t2 = window.setTimeout(fire, 1400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#082636]/55 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="sky-glass max-w-md w-full rounded-3xl p-7 text-center space-y-5 relative animate-settle">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar comemoração"
          className="absolute top-4 right-4 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-2xl text-[#4C7083] hover:bg-sky-50"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-[#38A8C8] to-[#0E7490] text-white flex items-center justify-center mx-auto shadow-lg shadow-sky-900/20">
          <Award className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#0E7490]">27 de 27 metas concluídas</p>
          <h2 className="font-display text-4xl font-semibold text-[#0F2D3E] leading-tight">
            Parabéns, {userName || 'Jhessica'}! 🩵
          </h2>
          <p className="text-sm text-[#3B6073] leading-relaxed">
            Você completou todas as 27 metas de 2027 com fé, constância e propósito. Celebre cada
            passo vencido e agradeça por tudo o que Deus construiu ao longo deste ano.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[48px] rounded-2xl bg-[#0E7490] text-white text-sm font-semibold hover:bg-[#0B5F76] transition-colors"
        >
          Continuar minha jornada
        </button>
      </div>
    </div>
  );
};
