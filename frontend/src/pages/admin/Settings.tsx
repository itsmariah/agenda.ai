import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import api, { apiErrorMessage } from '../../lib/api';
import { ESTABLISHMENT_UPDATED_EVENT } from '../../lib/events';
import { Button, Card, ConfirmDialog, Field, Input, PageHeader } from '../../components/ui';

const empty = { name: '', phone: '', address: '', description: '' };


export default function Settings() {
  const navigate = useNavigate();
  const [estId, setEstId] = useState<string | null>(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api.get('/establishments/my').then(({ data }) => {
      setEstId(data.id);
      setForm({
        name: data.name ?? '',
        phone: data.phone ?? '',
        address: data.address ?? '',
        description: data.description ?? '',
      });
    });
  }, []);

  function set(field: keyof typeof empty, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
    setSaved(false);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!estId) return;
    setError('');
    setSaving(true);
    try {
      const { data } = await api.put(`/establishments/${estId}`, form);
      window.dispatchEvent(new CustomEvent(ESTABLISHMENT_UPDATED_EVENT, { detail: data }));
      setSaved(true);
    } catch (err) {
      setError(apiErrorMessage(err, 'Não foi possível salvar as alterações.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!estId) return;
    setDeleting(true);
    try {
      await api.delete(`/establishments/${estId}`);
      navigate('/admin/onboarding', { replace: true });
    } finally {
      setDeleting(false);
      setShowConfirm(false);
    }
  }

  return (
    <div className="p-8 max-w-3xl mx-auto w-full space-y-6">
      <PageHeader title="Configurações" subtitle="Dados do seu negócio exibidos para os clientes." className="mb-0" />

      <Card>
        <h2 className="font-semibold text-gray-900 dark:text-slate-100">Dados do estabelecimento</h2>
        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <Field label="Nome do estabelecimento">
            <Input value={form.name} onChange={(e) => set('name', e.target.value)} required />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Telefone">
              <Input type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="(11) 99999-9999" />
            </Field>
            <Field label="Endereço">
              <Input value={form.address} onChange={(e) => set('address', e.target.value)} placeholder="Rua, número, bairro" />
            </Field>
          </div>
          <Field label="Descrição">
            <textarea
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              rows={3}
              placeholder="Conte em uma frase o que o seu negócio oferece."
              className="w-full px-3 py-2 border border-gray-300 dark:border-white/15 bg-white dark:bg-white/5 text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent-500 resize-y"
            />
          </Field>

          {error && <p className="text-red-500 dark:text-red-400 text-sm">{error}</p>}

          <div className="flex items-center gap-3">
            <Button type="submit" loading={saving} loadingText="Salvando...">
              Salvar alterações
            </Button>
            {saved && (
              <span className="flex items-center gap-1.5 text-sm text-green-600 dark:text-green-400">
                <CheckCircle2 size={16} />
                Alterações salvas
              </span>
            )}
          </div>
        </form>
      </Card>

      <Card className="border-red-200 dark:border-red-400/20">
        <h2 className="font-semibold text-gray-900 dark:text-slate-100">Zona de risco</h2>
        <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
          Excluir o estabelecimento apaga permanentemente serviços, funcionários, agendamentos e
          conversas relacionados. Essa ação não pode ser desfeita.
        </p>
        <Button variant="danger" size="sm" className="mt-4" onClick={() => setShowConfirm(true)}>
          Excluir estabelecimento
        </Button>
      </Card>

      <ConfirmDialog
        open={showConfirm}
        title="Excluir estabelecimento"
        message="Tem certeza que deseja excluir esse negócio? Essa ação é permanente e vai apagar todos os serviços, funcionários, agendamentos e conversas relacionados."
        onConfirm={handleDelete}
        onCancel={() => setShowConfirm(false)}
        loading={deleting}
      />
    </div>
  );
}
