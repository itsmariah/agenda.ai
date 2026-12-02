import { useEffect, useRef, useState } from 'react';
import { Bot } from 'lucide-react';
import api from '../../lib/api';
import { Badge, Button, Input } from '../../components/ui';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function Assistant() {
  const [estId, setEstId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [convId, setConvId] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.get('/establishments/my').then(({ data }) => setEstId(data.id));
  }, []);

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
      const { data } = await api.post(`/ai/assistant/${estId}`, {
        message: text,
        conversationId: convId,
      });
      setConvId(data.conversationId);
      setMessages((m) => [...m, { role: 'assistant', content: data.reply }]);
    } catch {
      setMessages((m) => [...m, { role: 'assistant', content: 'Erro ao processar sua mensagem.' }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="p-6 border-b border-gray-200 dark:border-white/10 bg-white dark:bg-slate-900">
        <h1 className="text-xl font-bold text-gray-900 dark:text-slate-100">Assistente IA</h1>
        <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
          Pergunte qualquer coisa sobre o seu estabelecimento.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 && (
          <div className="text-center mt-16">
            <span className="mx-auto mb-4 w-12 h-12 rounded-2xl bg-accent-50 dark:bg-accent-400/10 text-accent-600 dark:text-accent-400 flex items-center justify-center">
              <Bot size={22} />
            </span>
            <p className="text-gray-500 dark:text-slate-400 text-sm">
              Olá! Pergunte sobre agendamentos, faturamento, funcionários ou qualquer dado do seu
              negócio.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 justify-center">
              {[
                'Quantos agendamentos tive este mês?',
                'Qual meu serviço mais popular?',
                'Alguma sugestão para aumentar os agendamentos?',
              ].map((s) => (
                <Badge key={s} tone="accent" onClick={() => setInput(s)}>
                  {s}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-2xl px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-accent-600 text-white rounded-br-sm'
                  : 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-white/10 text-gray-800 dark:text-slate-200 rounded-bl-sm'
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-white/10 px-4 py-3 rounded-2xl rounded-bl-sm">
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

      <form onSubmit={send} className="p-4 border-t border-gray-200 dark:border-white/10 bg-white dark:bg-slate-900 flex gap-3">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Pergunte sobre o seu negócio..."
          className="flex-1"
        />
        <Button type="submit" disabled={loading || !input.trim()}>
          Enviar
        </Button>
      </form>
    </div>
  );
}
