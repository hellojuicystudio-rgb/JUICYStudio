import { useState } from 'react';
import { CONNECTORS, UPCOMING_MODULES } from '../connectors/catalog.js';
import { connect, disconnect, validateFields } from '../connectors/store.js';

// Tela de conexões: cada conector é um cartão. Conectar = preencher o manifesto.
export default function ConnectionsPage({ connections, role, onChanged }) {
  const [openId, setOpenId] = useState(null);
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});

  const isConnected = (id) => connections.some((c) => c.id === id);

  function start(connector) {
    setOpenId(connector.id);
    setValues({});
    setErrors({});
  }

  function submit(event, connector) {
    event.preventDefault();
    const result = connect(connector.id, values);
    if (!result.ok) return setErrors(result.errors);
    setOpenId(null);
    onChanged?.();
  }

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Conexões</h1>
        <p className="max-w-prose text-sm text-[#8F968F]">
          Conecte um projeto e o painel monta as telas dele sozinho.
        </p>
      </header>

      <ul className="grid gap-4 md:grid-cols-2">
        {CONNECTORS.map((connector) => {
          const on = isConnected(connector.id);
          const open = openId === connector.id;
          return (
            <li key={connector.id} className="flex flex-col gap-4 rounded-2xl border border-[#29292F] bg-[#111113] p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-base font-semibold">{connector.name}</h2>
                  <p className="text-sm text-[#8F968F]">{connector.description}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${on ? 'bg-[#BED2C3]/15 text-[#BED2C3]' : 'bg-[#1d1d20] text-[#858B86]'}`}>
                  {on ? 'Conectado' : connector.preconfigured ? 'Pronto para conectar' : 'Não conectado'}
                </span>
              </div>

              <ul className="flex flex-wrap gap-2 text-xs text-[#858B86]">
                {connector.modules.map((m) => <li key={m.id} className="rounded-full border border-[#29292F] px-2.5 py-1">{m.label}</li>)}
              </ul>

              {on ? (
                <button type="button" onClick={() => { disconnect(connector.id); onChanged?.(); }} className="self-start rounded-full border border-[#29292F] px-4 py-2 text-sm text-[#E58A8A] hover:border-[#E58A8A]">
                  Desconectar
                </button>
              ) : open ? (
                <form noValidate onSubmit={(e) => submit(e, connector)} className="space-y-3">
                  {connector.fields.map((field) => (
                    <label key={field.key} className="block space-y-1">
                      <span className="text-xs uppercase tracking-wider text-[#858B86]">{field.label}</span>
                      <input
                        type={field.type}
                        placeholder={field.placeholder}
                        value={values[field.key] ?? ''}
                        onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
                        className="w-full rounded-lg border border-[#29292F] bg-[#0B0B0D] px-3 py-2 text-sm text-[#E6EAE3] placeholder:text-[#5E665F]"
                      />
                      {errors[field.key] && <span role="alert" className="text-xs text-[#E58A8A]">{errors[field.key]}</span>}
                    </label>
                  ))}
                  {connector.kind === 'supabase' && (
                    <p className="text-xs text-[#5E665F]">Use a chave pública. Nunca cole a chave de serviço aqui.</p>
                  )}
                  <div className="flex gap-2">
                    <button type="submit" className="rounded-full bg-[#BED2C3] px-4 py-2 text-sm font-semibold text-[#0B0B0D]">Conectar</button>
                    <button type="button" onClick={() => setOpenId(null)} className="rounded-full px-4 py-2 text-sm text-[#858B86]">Cancelar</button>
                  </div>
                </form>
              ) : (
                <button type="button" onClick={() => start(connector)} className="self-start rounded-full border border-[#29292F] px-4 py-2 text-sm hover:border-[#BED2C3]">
                  {connector.preconfigured ? 'Conectar meu número' : 'Conectar'}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {role === 'owner' && (
        <section className="space-y-3">
          <h2 className="text-sm font-medium text-[#858B86]">Em breve</h2>
          <ul className="grid gap-3 md:grid-cols-3">
            {UPCOMING_MODULES.map((m) => (
              <li key={m.id} className="rounded-xl border border-dashed border-[#29292F] p-4">
                <p className="text-sm text-[#E6EAE3]">{m.label}</p>
                <p className="text-xs text-[#5E665F]">{m.note}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
