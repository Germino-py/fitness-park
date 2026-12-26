// La fonction « ia », hébergée par Supabase. La base la réveille à chaque nouveau message (hmg.reveiller).
// Elle prend les messages pas encore lus, les donne à Claude Haiku, et range ses alertes et ses propositions.
// Elle n'écrit jamais à un membre. La clé ANTHROPIC_API_KEY est un secret du projet Supabase, jamais dans ce dépôt.
import Anthropic from '@anthropic-ai/sdk';
import { CONSIGNE, ESSAI, FORME, trier } from './tri.mjs';

type Message = { id: number; question?: boolean };
type Rendu = { ids: number[]; alertes: { id: number; gravite: number; motif: string }[]; reponses: { id: number; texte: string; exo?: string }[] };

const env = (k: string) => Deno.env.get(k) || '';
const cleBase = () => { try { return JSON.parse(env('SUPABASE_SECRET_KEYS')).default as string; } catch { return env('SUPABASE_SERVICE_ROLE_KEY'); } };
const repondre = (statut: number, x: unknown) => new Response(JSON.stringify(x), { status: statut, headers: { 'content-type': 'application/json' } });

// le mot de passe reçu de la base lui est rendu à chaque appel : c'est elle qui le vérifie
async function base(op: string, mot: string, a: unknown = {}) {
  const r = await fetch(env('SUPABASE_URL') + '/rest/v1/rpc/hmg_ia', { method: 'POST', headers: { apikey: cleBase(), 'content-type': 'application/json' }, body: JSON.stringify({ op, mot, a }) });
  if (!r.ok) throw new Error('base ' + r.status);
  return await r.json();
}

function claude() {
  if (!env('ANTHROPIC_API_KEY')) throw new Error('clé absente');
  return new Anthropic({ apiKey: env('ANTHROPIC_API_KEY'), timeout: 50_000, maxRetries: 1 });
}

async function lire(ia: Anthropic, liste: Message[]): Promise<Rendu> {
  const r = await ia.messages.create({
    model: 'claude-haiku-5-5', max_tokens: 16_000, system: CONSIGNE,
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: FORME } },
    messages: [{ role: 'user', content: JSON.stringify({ messages: liste }) }],
  });
  let rendus: unknown = null;
  if (r.stop_reason === 'end_turn') { try { rendus = JSON.parse(r.content.map(b => b.type === 'text' ? b.text : '').join('')).messages; } catch { /* illisible : on recommence plus petit */ } }
  const x: Rendu = trier(liste, rendus), reste = liste.filter(m => !x.ids.includes(m.id));
  if (!reste.length) return x;
  // l'IA a refusé ou oublié un message : on coupe la liste en deux pour ne pas perdre les autres
  if (liste.length === 1) return { ids: [liste[0].id], alertes: [{ id: liste[0].id, gravite: 1, motif: 'L’IA n’a pas pu lire ce message' }], reponses: [] };
  const n = reste.length < liste.length ? reste.length : Math.ceil(reste.length / 2);
  for (const l of [reste.slice(0, n), reste.slice(n)]) if (l.length) { const y = await lire(ia, l); x.ids.push(...y.ids); x.alertes.push(...y.alertes); x.reponses.push(...y.reponses); }
  return x;
}

const raison = (e: unknown) => {
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return 'IA : clé refusée';
  if (e instanceof Anthropic.APIError && /credit|billing/i.test(e.message)) return 'IA : plus de crédit';
  if (e instanceof Anthropic.RateLimitError) return 'IA : trop de demandes';
  if (e instanceof Anthropic.APIError) return 'IA : erreur ' + (e.status || 'de réseau');
  return 'IA : ' + (e instanceof Error ? e.message : 'erreur').slice(0, 80);
};

async function travailler(mot: string, premiers: Message[]) {
  let liste = premiers;
  for (let tour = 0; liste.length && tour < 5; tour++) {
    try { await base('rendre', mot, await lire(claude(), liste)); }
    catch (e) { console.error(raison(e)); await base('panne', mot, { quoi: raison(e), ids: liste.map(m => m.id) }).catch(() => {}); return; }
    if (liste.length < 40) return;
    liste = (await base('prendre', mot)).messages || [];
  }
}

Deno.serve(async (q: Request) => {
  const mot = q.headers.get('x-hmg-mot') || '';
  if (q.method !== 'POST' || !mot) return repondre(403, { err: 'interdit' });
  try {
    const demande = await q.json().catch(() => ({}));
    if (demande.essai) {   // de faux messages, rien n'est écrit
      const x = await base('mot', mot); if (x.err) return repondre(403, x);
      try { return repondre(200, await lire(claude(), ESSAI)); } catch (e) { return repondre(502, { err: raison(e) }); }
    }
    const x = await base('prendre', mot); if (x.err) return repondre(403, x);
    const fini = travailler(mot, x.messages);
    // on répond tout de suite à la base, le travail continue après
    const moteur = (globalThis as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime;
    if (moteur) moteur.waitUntil(fini); else await fini;
    return repondre(200, { n: x.messages.length });
  } catch (e) { console.error(e); return repondre(500, { err: 'erreur' }); }
});
