import { useState } from 'react';
import { motion } from 'motion/react';
import { Activity, ShieldCheck, Users } from 'lucide-react';

// Grade "bento" adaptada do bento-01 (layout e hover), com conteúdo real do projeto.
// Não usa imagens externas nem afirmações de compliance que o sistema não tem.
const cardClass =
  'relative flex flex-col justify-between overflow-hidden rounded-xl p-5 field-blur border border-white/10';

export default function BentoGrid({ project, members = [] }) {
  const [hovered, setHovered] = useState(null);
  const active = project?.active ?? false;
  const initials = members.slice(0, 4).map((m) => (m.display_name || '?').trim().charAt(0).toUpperCase());

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      <div
        className={`${cardClass} md:col-span-2 min-h-[200px]`}
        onMouseEnter={() => setHovered('status')}
        onMouseLeave={() => setHovered(null)}
      >
        <div className="flex items-center gap-2 text-[#8F968F]">
          <Activity className="size-4" />
          <span className="text-xs">Status do projeto</span>
        </div>
        <div className="mt-6 flex flex-col gap-2">
          <p className="text-2xl font-semibold text-[#E6EAE3]">{active ? 'Ativo' : 'Pausado'}</p>
          <p className="text-sm text-[#8F968F]">{project?.name ?? 'Projeto'}</p>
        </div>
        <motion.div
          className="mt-4 h-px w-full origin-left bg-[#BED2C3]/40"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: hovered === 'status' ? 1 : 0.35 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </div>

      <div
        className={`${cardClass} min-h-[200px]`}
        onMouseEnter={() => setHovered('security')}
        onMouseLeave={() => setHovered(null)}
      >
        <div className="flex items-center gap-2 text-[#8F968F]">
          <ShieldCheck className="size-4" />
          <span className="text-xs">Acesso</span>
        </div>
        <ul className="mt-6 flex flex-col gap-2 text-sm text-[#E6EAE3]/80">
          <li>Convites de uso único, válidos por 60 segundos</li>
          <li>Senhas com no mínimo 12 caracteres</li>
          <li>Dados protegidos por regras de acesso no banco</li>
        </ul>
      </div>

      <div
        className={`${cardClass} md:col-span-3 min-h-[160px] flex-row items-center justify-between gap-4`}
        onMouseEnter={() => setHovered('team')}
        onMouseLeave={() => setHovered(null)}
      >
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-[#8F968F]">
            <Users className="size-4" />
            <span className="text-xs">Equipe</span>
          </div>
          <p className="text-lg font-medium text-[#E6EAE3]">
            {members.length} {members.length === 1 ? 'membro' : 'membros'}
          </p>
        </div>
        <div className="flex -space-x-2">
          {initials.map((letter, i) => (
            <motion.div
              key={i}
              className="flex size-10 items-center justify-center rounded-full border-2 border-[#0B0B0D] bg-[#1d1d20] text-sm font-semibold text-[#BED2C3]"
              animate={{ y: hovered === 'team' ? -4 : 0 }}
              transition={{ delay: i * 0.05, duration: 0.25 }}
            >
              {letter}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
