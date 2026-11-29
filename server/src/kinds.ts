/**
 * The forms readers can send, and how each one is checked.
 *
 * To add a new form (quotes, spotlight answers, gallery pieces…):
 *   1. add an entry here, with its fields and limits;
 *   2. build the form on the site and POST it to /api/submissions/<kind>.
 * The admin panel lists the new kind automatically (it reads GET /api/admin/kinds).
 */

export type Field =
  | {
      name: string;
      label: string;
      type: 'text';
      max: number;
      required?: boolean;
      multiline?: boolean;
    }
  | { name: string; label: string; type: 'choice'; options: string[]; required?: boolean }
  | { name: string; label: string; type: 'consent' }
  /** An https:// link (e.g. a Google Drive folder). */
  | { name: string; label: string; type: 'url'; required?: boolean };

export interface Kind {
  /** Name shown in the admin panel. */
  label: string;
  /** Short explanation for editors. */
  help: string;
  fields: Field[];
  /** The field shown as the title of each card in the admin panel. */
  titleField: string;
  /** Files readers can attach. Leave out to accept none. */
  attachments?: { maxFiles: number; maxFileMb: number; maxTotalMb: number };
}

export const KINDS: Record<string, Kind> = {
  letter: {
    label: 'Letters',
    help: 'Letters for the wall. Approved letters appear on the issue page for everyone.',
    titleField: 'from',
    fields: [
      { name: 'from', label: 'From', type: 'text', max: 40, required: true },
      { name: 'text', label: 'Message', type: 'text', max: 280, required: true, multiline: true },
      // The paper the reader chose for the washing line (LettersWall). Optional:
      // older letters have none and hang as postcards.
      {
        name: 'paper',
        label: 'Paper',
        type: 'choice',
        options: ['postcard', 'note', 'airmail', 'folded', 'telegram'],
      },
    ],
  },
  pitch: {
    label: 'Pitches',
    help: 'Ideas sent from the Contribute page for the next issues. Never shown publicly.',
    titleField: 'name',
    attachments: { maxFiles: 5, maxFileMb: 20, maxTotalMb: 40 },
    fields: [
      { name: 'name', label: 'Name or handle', type: 'text', max: 60, required: true },
      { name: 'contact', label: 'Contact', type: 'text', max: 120, required: true },
      {
        name: 'role',
        label: 'Role',
        type: 'choice',
        required: true,
        options: [
          'Writer',
          'Artist',
          'Designer',
          'Motion',
          'Developer',
          'Translator / copy editor',
        ],
      },
      { name: 'idea', label: 'Idea', type: 'text', max: 1000, required: true, multiline: true },
      { name: 'link', label: 'Link to samples', type: 'url' },
      { name: 'consent', label: 'Owns the work / has permission', type: 'consent' },
    ],
  },
};

/** Issue slugs look like "01-ily-enhypen" or "02". */
const ISSUE = /^[a-z0-9][a-z0-9-]{0,59}$/;

/** Trim, normalise Unicode and drop control characters (newlines and tabs are kept). */
function clean(value: string): string {
  return value
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
}

export type Validated =
  | { ok: true; payload: Record<string, string | boolean>; issue: string | null }
  | { ok: false; error: string };

/** Check a submission body against its kind. Unknown fields are dropped. */
export function validate(kind: Kind, body: Record<string, unknown>): Validated {
  const payload: Record<string, string | boolean> = {};
  for (const f of kind.fields) {
    const raw = body[f.name];
    if (f.type === 'consent') {
      // JSON sends true; an HTML form sends "on".
      if (raw !== true && raw !== 'on')
        return { ok: false, error: `${f.label}: please tick the box.` };
      payload[f.name] = true;
      continue;
    }
    const value = typeof raw === 'string' ? clean(raw) : '';
    if (!value) {
      if (f.required) return { ok: false, error: `${f.label} is required.` };
      continue;
    }
    if (f.type === 'text' && [...value].length > f.max)
      return { ok: false, error: `${f.label} can be at most ${f.max} characters.` };
    if (f.type === 'choice' && !f.options.includes(value))
      return { ok: false, error: `${f.label}: unknown option.` };
    if (f.type === 'url') {
      let url: URL | null = null;
      try {
        url = new URL(value);
      } catch {
        /* not a URL */
      }
      if (!url || url.protocol !== 'https:' || value.length > 500)
        return { ok: false, error: `${f.label}: paste a full link starting with https://` };
    }
    payload[f.name] = value;
  }
  const issue = typeof body.issue === 'string' && ISSUE.test(body.issue) ? body.issue : null;
  return { ok: true, payload, issue };
}
