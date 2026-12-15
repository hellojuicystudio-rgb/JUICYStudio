import { useState } from 'react';

// Casca dos conectores: seletores e campos para configurar OTP e consultar dados da Castro.
// Nenhuma conexão é feita ainda, e nenhuma chave aparece no front.
export const CASTRO_TABLES = [
  'menus',
  'products',
  'categories',
  'castro_site_content',
  'castro_quote_requests',
  'castro_team_members',
];

export default function ConnectorsPanel() {
  const [source, setSource] = useState('castro');
  const [table, setTable] = useState(CASTRO_TABLES[0]);
  const [endpoint, setEndpoint] = useState('');
  const [otpEnabled, setOtpEnabled] = useState(false);
  const [otpTtl, setOtpTtl] = useState('60');

  return (
    <section aria-labelledby="connectorsTitle" className="rounded-2xl border border-[#29292F] bg-[#111114] p-6 space-y-5">
      <header className="space-y-1">
        <h2 id="connectorsTitle" className="text-base font-semibold text-[#E6EAE3]">Conectores</h2>
        <p className="text-sm text-[#858B86]">Configure a origem dos dados e o OTP. A conexão ainda não está ativa.</p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="space-y-2">
          <span className="text-xs uppercase tracking-wider text-[#858B86]">Origem</span>
          <select
            id="connectorSource"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="w-full rounded-lg border border-[#29292F] bg-[#0B0B0D] px-3 py-2 text-sm text-[#E6EAE3]"
          >
            <option value="castro">Castro (Supabase)</option>
            <option value="juice">JUICYStudio (Supabase)</option>
          </select>
        </label>

        <label className="space-y-2">
          <span className="text-xs uppercase tracking-wider text-[#858B86]">Tabela</span>
          <select
            id="connectorTable"
            value={table}
            onChange={(e) => setTable(e.target.value)}
            disabled={source !== 'castro'}
            className="w-full rounded-lg border border-[#29292F] bg-[#0B0B0D] px-3 py-2 text-sm text-[#E6EAE3] disabled:opacity-50"
          >
            {CASTRO_TABLES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>

        <label className="space-y-2 md:col-span-2">
          <span className="text-xs uppercase tracking-wider text-[#858B86]">Endereço do gateway</span>
          <input
            id="connectorEndpoint"
            type="url"
            placeholder="https://castro-api.exemplo.workers.dev"
            value={endpoint}
            onChange={(e) => setEndpoint(e.target.value)}
            className="w-full rounded-lg border border-[#29292F] bg-[#0B0B0D] px-3 py-2 text-sm text-[#E6EAE3] placeholder:text-[#5E665F]"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-[#29292F] pt-4">
        <label className="flex items-center gap-2 text-sm text-[#E6EAE3]">
          <input
            id="otpToggle"
            type="checkbox"
            checked={otpEnabled}
            onChange={(e) => setOtpEnabled(e.target.checked)}
            className="accent-[#BED2C3]"
          />
          OTP de convite ativo
        </label>
        <label className="flex items-center gap-2 text-sm text-[#858B86]">
          Validade (segundos)
          <input
            id="otpTtl"
            type="number"
            min="30"
            max="600"
            value={otpTtl}
            onChange={(e) => setOtpTtl(e.target.value)}
            disabled={!otpEnabled}
            className="w-24 rounded-lg border border-[#29292F] bg-[#0B0B0D] px-3 py-1.5 text-sm text-[#E6EAE3] disabled:opacity-50"
          />
        </label>
      </div>

      <div className="flex items-center justify-between gap-4">
        <p className="text-xs text-[#5E665F]">Nada é salvo nem enviado nesta versão de teste.</p>
        <button
          id="connectBtn"
          type="button"
          disabled
          className="rounded-full border border-[#29292F] px-4 py-2 text-sm text-[#858B86] disabled:opacity-60"
        >
          Conectar (em breve)
        </button>
      </div>
    </section>
  );
}
