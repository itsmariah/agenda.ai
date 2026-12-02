export interface AdminAppointment {
  id: string;
  startTime: string;
  endTime: string;
  status: string;
  notes?: string | null;
  client: { name: string; email?: string; phone?: string | null };
  employee: { id: string; name: string };
  service: { name: string; price: string | number };
}

/** Cores de status nos blocos da agenda (mesmos tons do Badge). */
export const STATUS_BLOCK_CLASSES: Record<string, string> = {
  PENDING: 'bg-amber-50 border-amber-400 text-amber-900 dark:bg-amber-400/10 dark:border-amber-400 dark:text-amber-100',
  CONFIRMED: 'bg-blue-50 border-blue-500 text-blue-900 dark:bg-blue-400/10 dark:border-blue-400 dark:text-blue-100',
  COMPLETED: 'bg-green-50 border-green-500 text-green-900 dark:bg-green-400/10 dark:border-green-400 dark:text-green-100',
  NO_SHOW: 'bg-gray-100 border-gray-400 text-gray-700 dark:bg-white/5 dark:border-slate-500 dark:text-slate-300',
  CANCELLED: 'bg-red-50 border-red-400 text-red-900 line-through opacity-70 dark:bg-red-400/10 dark:border-red-400 dark:text-red-100',
};
