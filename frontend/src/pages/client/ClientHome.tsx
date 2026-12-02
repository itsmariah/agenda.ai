import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Store } from 'lucide-react';
import api from '../../lib/api';
import { EmptyState, PageHeader } from '../../components/ui';

interface Establishment {
  id: string;
  name: string;
  description?: string;
  address?: string;
  phone?: string;
}

export default function ClientHome() {
  const [establishments, setEstablishments] = useState<Establishment[]>([]);

  useEffect(() => {
    api.get('/establishments').then(({ data }) => setEstablishments(data));
  }, []);

  return (
    <div>
      <PageHeader
        align="start"
        title="Agendar horário"
        subtitle="Escolha o estabelecimento para iniciar o agendamento."
        className="mb-8"
      />

      {establishments.length === 0 ? (
        <EmptyState icon={Store} title="Nenhum estabelecimento disponível" className="mt-8" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {establishments.map((est) => (
            <Link
              key={est.id}
              to={`/client/book/${est.id}`}
              className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-white/10 rounded-xl shadow-sm p-6 hover:border-accent-300 dark:hover:border-accent-400/40 hover:shadow-md transition-all group"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-accent-100 dark:bg-accent-400/15 rounded-xl flex items-center justify-center text-accent-600 dark:text-accent-400 text-xl font-bold group-hover:bg-accent-200 dark:group-hover:bg-accent-400/25 transition-colors">
                  {est.name.charAt(0)}
                </div>
                <div>
                  <h2 className="font-semibold text-gray-900 dark:text-slate-100">{est.name}</h2>
                  {est.description && <p className="text-sm text-gray-500 dark:text-slate-400 mt-0.5">{est.description}</p>}
                  {est.address && <p className="flex items-center gap-1 text-xs text-gray-400 dark:text-slate-500 mt-1"><MapPin size={12} /> {est.address}</p>}
                </div>
              </div>
              <div className="mt-4 flex items-center text-accent-600 dark:text-accent-400 text-sm font-medium">
                Agendar horário →
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
