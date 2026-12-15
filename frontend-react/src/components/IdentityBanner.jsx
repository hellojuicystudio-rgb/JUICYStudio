import { useEffect, useState } from 'react';
import { identityView } from '../auth/identityView.js';

const TONE = {
  muted: 'text-[#8F968F]',
  accent: 'font-medium text-[#BED2C3]',
  dim: 'text-[#6B706B]',
  strong: 'text-[#E6EAE3]',
};

// Troca o conteúdo com o mesmo ritmo do legado (200 ms de saída, depois entrada).
// Todo o texto vem do React como nó de texto, então nada é interpretado como HTML.
export default function IdentityBanner({ user = null, view = null }) {
  const target = view ?? identityView(user);
  const [shown, setShown] = useState(target);
  const [phase, setPhase] = useState('active');

  useEffect(() => {
    if (shown.key === target.key) return undefined;
    setPhase('exit');
    const t = setTimeout(() => {
      setShown(target);
      setPhase('active');
    }, 200);
    return () => clearTimeout(t);
  }, [target.key, shown.key]);

  return (
    <span id="identityLine" className={`identity-line identity-${phase}${shown.error ? ' text-[#E58A8A]' : ''}`}>
      {shown.parts
        ? shown.parts.map((p, i) => (
            <span key={i} className={TONE[p.tone]}>{p.text}</span>
          ))
        : shown.text}
    </span>
  );
}
