import { useEffect, useState } from 'react';
import { getConnector } from '../connectors/catalog.js';
import { listConnections } from '../connectors/store.js';

// Mostra um módulo conectado. Dados do Supabase são lidos com a chave pública (RLS).
export function SupabaseTable({ connector, module }) {
  const [state, setState] = useState({ status: 'loading', rows: [], error: '' });
  const conn = listConnections().find((c) => c.id === connector.id);

  useEffect(() => {
    if (!conn) return;
    const { url, publicKey } = conn.values;
    const controller = new AbortController();
    setState({ status: 'loading', rows: [], error: '' });
    fetch(`${url}/rest/v1/${module.table}?select=*&limit=50`, {
      headers: { apikey: publicKey, Authorization: `Bearer ${publicKey}` },
      signal: controller.signal,
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP_${r.status}`);
        const rows = await r.json();
        setState({ status: 'ready', rows, error: '' });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setState({ status: 'error', rows: [], error: err.message });
      });
    return () => controller.abort();
  }, [connector.id, module.table, conn?.connectedAt]);

  if (state.status === 'loading') return <p className="text-sm text-[#8F968F]">Carregando {module.label.toLowerCase()}…</p>;
  if (state.status === 'error') {
    return (
      <div role="alert" className="rounded-xl border border-[#29292F] bg-[#111113] p-5 text-sm">
        <p className="text-[#E58A8A]">Não foi possível ler esta tabela.</p>
        <p className="text-[#8F968F]">Confira o endereço, a chave pública e as regras de acesso do projeto. ({state.error})</p>
      </div>
    );
  }
  if (!state.rows.length) return <p className="text-sm text-[#8F968F]">Nenhum registro nesta tabela ainda.</p>;

  const columns = Object.keys(state.rows[0]).slice(0, 6);
  return (
    <div className="overflow-x-auto rounded-xl border border-[#29292F]">
      <table className="w-full text-left text-sm">
        <thead className="bg-[#111113] text-xs uppercase tracking-wider text-[#858B86]">
          <tr>{columns.map((c) => <th key={c} className="px-4 py-3 font-medium">{c}</th>)}</tr>
        </thead>
        <tbody>
          {state.rows.map((row, i) => (
            <tr key={row.id ?? i} className="border-t border-[#29292F]">
              {columns.map((c) => <td key={c} className="max-w-[16rem] truncate px-4 py-3 text-[#E6EAE3]">{formatCell(row[c])}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function formatCell(value) {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

// Mensagens do WhatsApp. Modo simulado: nada é enviado de verdade.
export function WhatsAppModule() {
  const [text, setText] = useState('');
  const [sent, setSent] = useState([]);

  function send(event) {
    event.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    setSent((list) => [{ id: crypto.randomUUID?.() ?? String(Date.now()), text: clean, status: 'simulado' }, ...list]);
    setText('');
  }

  return (
    <div className="space-y-5">
      <p className="rounded-xl border border-[#29292F] bg-[#111113] px-4 py-3 text-sm text-[#8F968F]">
        Modo de teste. As mensagens ficam aqui e não saem do painel.
      </p>
      <form onSubmit={send} className="flex gap-2">
        <input
          aria-label="Mensagem"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Escreva uma mensagem…"
          className="min-w-0 flex-1 rounded-full border border-[#29292F] bg-[#0B0B0D] px-4 py-2.5 text-sm text-[#E6EAE3] placeholder:text-[#5E665F]"
        />
        <button type="submit" className="rounded-full bg-[#BED2C3] px-4 py-2.5 text-sm font-semibold text-[#0B0B0D]">Enviar</button>
      </form>
      <ul className="space-y-2">
        {sent.map((m) => (
          <li key={m.id} className="flex items-center justify-between gap-4 rounded-xl border border-[#29292F] px-4 py-3 text-sm">
            <span className="text-[#E6EAE3]">{m.text}</span>
            <span className="shrink-0 text-xs text-[#858B86]">{m.status}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ModuleView({ connectorId, moduleId }) {
  const connector = getConnector(connectorId);
  const module = connector?.modules.find((m) => m.id === moduleId);
  if (!connector || !module) return <p className="text-sm text-[#8F968F]">Módulo não encontrado.</p>;
  const connected = listConnections().some((c) => c.id === connectorId);
  if (!connected) return <p className="text-sm text-[#8F968F]">Conecte {connector.name} na aba Conexões para ver este módulo.</p>;
  return connector.kind === 'simulado' ? <WhatsAppModule /> : <SupabaseTable connector={connector} module={module} />;
}
