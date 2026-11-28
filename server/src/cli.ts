/**
 * Manage editor accounts and back up the database from the command line.
 *
 * On the server, run inside the container:
 *   docker exec -it engene-api node src/cli.ts add-editor <username>
 *   docker exec -it engene-api node src/cli.ts list-editors
 *   docker exec -it engene-api node src/cli.ts remove-editor <username>
 *   docker exec engene-api node src/cli.ts backup
 *
 * add-editor asks for the password without showing it. Running it for an
 * existing username changes that editor's password (and logs them out).
 */
import { createInterface } from 'node:readline';
import { MIN_PASSWORD, upsertEditor } from './auth.ts';
import { config } from './config.ts';
import { openDb } from './db.ts';

// One readline for every question; while `muted` is on, typed characters are
// not echoed, so passwords never appear on screen.
const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
let muted = false;
(rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s) => {
  if (!muted) process.stdout.write(s);
};

// Lines can arrive before the question is asked (e.g. piped input), so queue them.
const lines: string[] = [];
const waiting: ((line: string) => void)[] = [];
rl.on('line', (line) => (waiting.length ? waiting.shift()!(line) : lines.push(line)));

async function askHidden(question: string): Promise<string> {
  process.stdout.write(question);
  muted = true;
  const answer = lines.length
    ? lines.shift()!
    : await new Promise<string>((resolve) => waiting.push(resolve));
  muted = false;
  process.stdout.write('\n');
  return answer;
}

const [command, arg] = process.argv.slice(2);
const db = openDb(config.dbPath);

switch (command) {
  case 'add-editor': {
    if (!arg || !/^[a-z0-9._-]{2,40}$/i.test(arg)) {
      console.error('Usage: add-editor <username>   (letters, numbers, . _ -)');
      process.exit(1);
    }
    const password = await askHidden(`Password for ${arg}: `);
    if (password.length < MIN_PASSWORD) {
      console.error(`The password must be at least ${MIN_PASSWORD} characters.`);
      process.exit(1);
    }
    const again = await askHidden('Repeat the password: ');
    if (again !== password) {
      console.error('The passwords do not match.');
      process.exit(1);
    }
    upsertEditor(db, arg, password);
    console.log(`Editor "${arg}" saved.`);
    break;
  }
  case 'list-editors': {
    const rows = db.prepare('SELECT username, created_at FROM editors ORDER BY username').all();
    for (const r of rows as { username: string; created_at: string }[])
      console.log(`${r.username}\t(since ${r.created_at.slice(0, 10)})`);
    if (!rows.length) console.log('No editors yet. Add one with add-editor <username>.');
    break;
  }
  case 'remove-editor': {
    const info = db.prepare('DELETE FROM editors WHERE username = ?').run(arg ?? '');
    console.log(info.changes ? `Editor "${arg}" removed.` : `No editor called "${arg}".`);
    break;
  }
  case 'backup': {
    // VACUUM INTO writes a consistent copy even while the API is running.
    const file = `${config.dbPath.replace(/\.db$/, '')}-backup-${new Date()
      .toISOString()
      .slice(0, 10)}.db`;
    db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
    console.log(`Backup written to ${file}`);
    break;
  }
  default:
    console.log(
      'Commands: add-editor <username> · list-editors · remove-editor <username> · backup',
    );
}
rl.close();
db.close();
