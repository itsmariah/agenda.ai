import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import api from '../../lib/api';
import { Badge, Button, Input } from '../../components/ui';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface Establishment {
  id: string;
  name: string;
  description?: string;
}

export default function BookingChat() {
  const { estId } = useParams<{ estId: string }>();
  const [establishment, setEstablishment] = useState<Establishment | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [convId, setConvId] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (estId) {
      api.get(`/establishments/${estId}`).then(({ data }) => setEstablishment(data));
    }
  }, [estId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || !estId || loading) return;

    const text = input.trim();
    setInput('');
    setMessages((m) => [...m, { role: 'user', content: text }]);
    setLoading(true);

    try {
      const { data } = await api.post(`/ai/chat/${estId}`, {
        message: text,
        conversationId: convId,
      });
      setConvId(data.conversationId);
      setMessages((m) => [...m, { role: 'assistant', content: data.reply }]);
    } catch {
      setMessages((m) => [
        ...m,
        { role: 'assistant', content: 'Desculpe, ocorreu um erro. Tente novamente.' },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">
          {establishment?.name ?? 'Agendar horário'}
        </h1>
        {establishment?.description && (
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">{establishment.description}</p>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-white/10 rounded-2xl shadow-sm overflow-hidden flex flex-col" style={{ height: '70vh' }}>
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 && (
            <div className="text-center mt-12">
              <span className="mx-auto mb-4 w-12 h-12 rounded-2xl bg-accent-50 dark:bg-accent-400/10 text-accent-600 dark:text-accent-400 flex items-center justify-center">
                <MessageCircle size={22} />
              </span>
              <p className="text-gray-600 dark:text-slate-400 font-medium">Olá! Como posso te ajudar?</p>
              <p className="text-gray-400 dark:text-slate-500 text-sm mt-1">
                Diga o que você gostaria de agendar e vou te guiar pelo processo.
              </p>
              <div className="mt-4 flex flex-wrap gap-2 justify-center">
                {['Quero agendar um horário', 'Quais serviços vocês oferecem?', 'Tem horário disponível amanhã?'].map(
                  (s) => (
                    <Badge key={s} tone="accent" onClick={() => setInput(s)}>
                      {s}
                    </Badge>
                  ),
                )}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 bg-accent-600 rounded-full flex items-center justify-center text-white text-xs mr-2 shrink-0 mt-1">
                  AI
                </div>
              )}
              <div
                className={`max-w-md px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-accent-600 text-white rounded-br-sm'
                    : 'bg-gray-100 dark:bg-white/10 text-gray-800 dark:text-slate-200 rounded-bl-sm'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-start gap-2">
              <div className="w-8 h-8 bg-accent-600 rounded-full flex items-center justify-center text-white text-xs shrink-0">
                AI
              </div>
              <div className="bg-gray-100 dark:bg-white/10 px-4 py-3 rounded-2xl rounded-bl-sm">
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="w-2 h-2 bg-gray-400 dark:bg-slate-500 rounded-full animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={send} className="p-4 border-t border-gray-200 dark:border-white/10 flex gap-3">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Escreva sua mensagem..."
            className="flex-1"
          />
          <Button type="submit" disabled={loading || !input.trim()}>
            Enviar
          </Button>
        </form>
      </div>
    </div>
  );
}
