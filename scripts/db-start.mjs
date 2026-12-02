// Sobe o PostgreSQL local do projeto (pasta de dados própria, porta 5433).
// Inicia o postgres.exe direto, sem o pg_ctl, porque o pg_ctl.exe é bloqueado
// pelo Controle Inteligente de Aplicativos do Windows nesta máquina.
//
// Caminhos podem ser sobrescritos por variáveis de ambiente:
//   PG_BIN  — pasta dos binários do Postgres
//   PG_DATA — pasta de dados do banco do projeto
//   PG_PORT — porta configurada no postgresql.conf dessa pasta
import { spawn } from 'node:child_process';
import { existsSync, openSync } from 'node:fs';
import { connect } from 'node:net';
import { homedir } from 'node:os';
import { join } from 'node:path';

const PG_BIN = process.env.PG_BIN ?? 'C:\\Program Files\\PostgreSQL\\17\\bin';
const PG_DATA = process.env.PG_DATA ?? join(homedir(), 'pgdata-agendaai');
const PG_PORT = Number(process.env.PG_PORT ?? 5433);
const postgresExe = join(PG_BIN, process.platform === 'win32' ? 'postgres.exe' : 'postgres');

function isListening(port) {
  return new Promise((resolve) => {
    const socket = connect({ host: '127.0.0.1', port });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => resolve(false));
  });
}

async function main() {
  if (await isListening(PG_PORT)) {
    console.log(`✔ Banco já está rodando na porta ${PG_PORT}.`);
    return;
  }

  if (!existsSync(postgresExe)) {
    console.error(`✖ postgres não encontrado em: ${postgresExe}\n  Ajuste a variável PG_BIN.`);
    process.exit(1);
  }
  if (!existsSync(join(PG_DATA, 'PG_VERSION'))) {
    console.error(`✖ Pasta de dados não encontrada em: ${PG_DATA}\n  Ajuste a variável PG_DATA.`);
    process.exit(1);
  }

  const logFile = join(PG_DATA, 'server.log');
  const log = openSync(logFile, 'a');
  const child = spawn(postgresExe, ['-D', PG_DATA], {
    detached: true,
    stdio: ['ignore', log, log],
    windowsHide: true,
  });
  child.unref();

  // Espera até 20s o banco começar a aceitar conexões.
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 500));
    if (await isListening(PG_PORT)) {
      console.log(`✔ Banco iniciado na porta ${PG_PORT}.`);
      return;
    }
    if (child.exitCode !== null) break;
  }

  console.error(`✖ O banco não subiu. Veja o log em: ${logFile}`);
  process.exit(1);
}

main();
