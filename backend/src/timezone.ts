/**
 * Fuso horário do servidor.
 *
 * Os horários de expediente ("08:00", "18:00") e os dias da semana são
 * calculados no fuso local do processo. Em servidores na nuvem esse fuso
 * costuma ser UTC, o que deslocaria a agenda em 3 horas. Por isso o padrão é
 * o horário de Brasília; a variável de ambiente TZ, se definida, tem prioridade.
 *
 * Precisa ser importado antes de qualquer código que use datas (ver main.ts).
 */
export const DEFAULT_TIMEZONE = 'America/Sao_Paulo';

process.env.TZ ||= DEFAULT_TIMEZONE;
