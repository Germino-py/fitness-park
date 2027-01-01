// La fonction « avis », hébergée par Supabase : elle envoie les notifications que la base a rangées (hmg.avertir).
// La base la réveille et lui donne un mot de passe, qu'elle lui rend à chaque appel. Le site ne peut pas l'appeler.
import { envoyer, nouvellesCles } from './envoi.mjs';

type Tel = { t: string; endpoint: string; p256dh: string; auth: string };
type Avis = { id: number; genre: string; de: string | null; nombre: number; tels: Tel[] };
type Cles = { publique: string; privee: string };

const env = (k: string) => Deno.env.get(k) || '';
const cleBase = () => { try { return JSON.parse(env('SUPABASE_SECRET_KEYS')).default as string; } catch { return env('SUPABASE_SERVICE_ROLE_KEY'); } };
const repondre = (statut: number, x: unknown) => new Response(JSON.stringify(x), { status: statut, headers: { 'content-type': 'application/json' } });

async function base(op: string, mot: string, a: unknown = {}) {
  const r = await fetch(env('SUPABASE_URL') + '/rest/v1/rpc/hmg_avis', { method: 'POST', headers: { apikey: cleBase(), 'content-type': 'application/json' }, body: JSON.stringify({ op, mot, a }) });
  if (!r.ok) throw new Error('base ' + r.status);
  return await r.json();
}

Deno.serve(async (q: Request) => {
  const mot = q.headers.get('x-hmg-mot') || '';
  if (q.method !== 'POST' || !mot) return repondre(403, { err: 'interdit' });
  try {
    const x = await base('prendre', mot); if (x.err) return repondre(403, x);
    // les deux clés du site sont créées ici, une seule fois, et rangées dans la base : personne ne les copie
    const cles: Cles = x.cles || await base('cles', mot, await nouvellesCles());
    const partis: number[] = [], morts: string[] = [], rates = new Set<string>();
    await Promise.all((x.avis as Avis[]).map(async a => {
      const r = await Promise.all(a.tels.map(async t => { try { return await envoyer(cles, t, a); } catch { return 'raté réseau'; } }));
      r.forEach((y, i) => { if (y === 'mort') morts.push(a.tels[i].t); else if (y !== 'parti') rates.add(y); });
      if (r.includes('parti') || r.every(y => y === 'mort')) partis.push(a.id);   // sinon la base le redonne dans quelques minutes
    }));
    if (x.avis.length) await base('rendre', mot, { partis, morts, panne: rates.size ? 'Notifications : ' + [...rates].join(', ') : null });
    return repondre(200, { partis: partis.length, morts: morts.length, rates: rates.size });
  } catch (e) { console.error(e); return repondre(500, { err: 'erreur' }); }
});
