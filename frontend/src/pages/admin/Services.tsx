import { useEffect, useState } from 'react';
import api, { apiErrorMessage } from '../../lib/api';
import { formatBRL } from '../../lib/format';
import { Button, Card, Field, Input, PageHeader } from '../../components/ui';

interface Service {
  id: string;
  name: string;
  description?: string;
  durationMinutes: number;
  price: number;
  active: boolean;
}

const empty = { name: '', description: '', durationMinutes: 30, price: 0 };

export default function Services() {
  const [estId, setEstId] = useState<string | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [form, setForm] = useState(empty);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [toggleError, setToggleError] = useState('');

  useEffect(() => {
    api.get('/establishments/my').then(({ data }) => {
      setEstId(data.id);
      return api.get(`/establishments/${data.id}/services/all`);
    }).then(({ data }) => setServices(data));
  }, []);

  function set(field: string, value: string | number) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!estId) return;
    setSaving(true);
    try {
      const { data } = await api.post(`/establishments/${estId}/services`, form);
      setServices((s) => [...s, data]);
      setForm(empty);
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(svc: Service) {
    setTogglingId(svc.id);
    setToggleError('');
    try {
      const { data } = await api.patch(`/establishments/${estId}/services/${svc.id}`, {
        active: !svc.active,
      });
      setServices((s) => s.map((x) => (x.id === svc.id ? data : x)));
    } catch (err) {
      setToggleError(apiErrorMessage(err, `Não foi possível ${svc.active ? 'desativar' : 'ativar'} o serviço.`));
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="p-8">
      <PageHeader
        title="Serviços"
        action={<Button onClick={() => setShowForm((v) => !v)}>+ Novo serviço</Button>}
      />

      {showForm && (
        <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-6 mb-6 space-y-4">
          <h2 className="font-semibold text-gray-800 dark:text-slate-200">Novo serviço</h2>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Nome">
              <Input value={form.name} onChange={(e) => set('name', e.target.value)} required />
            </Field>
            <Field label="Duração (minutos)">
              <Input
                type="number"
                min={5}
                value={form.durationMinutes}
                onChange={(e) => set('durationMinutes', Number(e.target.value))}
                required
              />
            </Field>
            <Field label="Preço (R$)">
              <Input
                type="number"
                min={0}
                step={0.01}
                value={form.price}
                onChange={(e) => set('price', Number(e.target.value))}
                required
              />
            </Field>
            <Field label="Descrição (opcional)">
              <Input value={form.description} onChange={(e) => set('description', e.target.value)} />
            </Field>
          </div>
          <div className="flex gap-2">
            <Button type="submit" loading={saving} loadingText="Salvando...">
              Salvar
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowForm(false)}
              className="text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white"
            >
              Cancelar
            </Button>
          </div>
        </form>
      )}

      {toggleError && <p className="mb-3 text-sm text-red-500 dark:text-red-400">{toggleError}</p>}

      <div className="space-y-3">
        {services.map((s) => (
          <Card key={s.id} padding="sm" active={s.active} className="flex items-center gap-4">
            <div className="flex-1">
              <p className="font-medium text-gray-900 dark:text-slate-100">{s.name}</p>
              {s.description && <p className="text-sm text-gray-500 dark:text-slate-400">{s.description}</p>}
              <p className="text-xs text-gray-400 dark:text-slate-500 mt-1">
                {s.durationMinutes} min · {formatBRL(s.price)}
              </p>
            </div>
            {/* Inativos continuam aqui, mas não aparecem para os clientes */}
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <span className={`text-sm ${s.active ? 'text-green-700 dark:text-green-400' : 'text-gray-500 dark:text-slate-400'}`}>
                {s.active ? 'Ativo' : 'Inativo'}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={s.active}
                aria-label={`${s.active ? 'Desativar' : 'Ativar'} ${s.name}`}
                title={s.active ? 'Desativar: o serviço deixa de aparecer para os clientes' : 'Ativar: o serviço volta a aparecer para os clientes'}
                disabled={togglingId === s.id}
                onClick={() => toggleActive(s)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
                  s.active ? 'bg-green-500 dark:bg-green-500' : 'bg-gray-300 dark:bg-white/15'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${s.active ? 'translate-x-[22px]' : 'translate-x-0.5'}`}
                />
              </button>
            </label>
          </Card>
        ))}
        {services.length === 0 && (
          <p className="text-center text-gray-400 dark:text-slate-500 mt-12">Nenhum serviço cadastrado ainda.</p>
        )}
      </div>
    </div>
  );
}
