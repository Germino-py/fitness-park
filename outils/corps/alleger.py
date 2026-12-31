# le corps de Talktofit 3D, allégé pour un téléphone : python alleger.py <triangles>
import json, sys, gzip, struct, numpy as np, fast_simplification as fs
from scipy.spatial import cKDTree
veut = int(sys.argv[1]) if len(sys.argv) > 1 else 18000
for s in 'hf':
    d = json.load(open(f'corps-{s}.json')); P = np.array(d['points']).reshape(-1, 3); T = np.array(d['triangles']).reshape(-1, 3); W = np.array(d['poids'] + [d['bras']]).T
    T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
    def normales(P, T):
        n = np.zeros_like(P); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
        for i in range(3): np.add.at(n, T[:, i], f)
        return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    N = normales(P, T)
    # le creux entre les muscles, vu par la courbure
    e = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); e = np.vstack([e, e[:, ::-1]]); nb = np.bincount(e[:, 0], minlength=len(P)).clip(1)
    def moyenne(a):
        r = np.zeros_like(a); np.add.at(r, e[:, 0], a[e[:, 1]]); return r / (nb if a.ndim == 1 else nb[:, None])
    lisse = P.copy()
    for _ in range(14): lisse = moyenne(lisse)
    creux = np.einsum('ij,ij->i', lisse - P, N)
    for _ in range(2): creux = moyenne(creux)
    a, z = np.percentile(creux, [8, 96]); creux = np.clip((creux - a) / (z - a), 0, 1)
    # sous la tenue, la lumière glisse sur le tissu : on lisse les normales là où le modèle a des plis
    h = (P[:, 1] - P[:, 1].min()) / (P[:, 1].max() - P[:, 1].min()); b = np.array(d['bras']); douce = np.clip((h - .40) / .02, 0, 1) * np.clip((.60 - h) / .02, 0, 1) * (b < .3)
    if s == 'f': douce = np.maximum(douce, np.clip((h - .67) / .015, 0, 1) * np.clip((.775 - h) / .015, 0, 1) * (b < .15) * .8)
    ou = np.flatnonzero(douce > .01); arbre = cKDTree(P); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); S = np.zeros(len(P)); [np.add.at(S, T[:, i], np.linalg.norm(f, axis=1)) for i in range(3)]
    neuf = N.copy()
    for k, l in zip(ou, arbre.query_ball_point(P[ou], .042)):
        l = np.array(l); l = l[(b[l] < .3) & (N[l] @ N[k] > -.2)]; g = S[l] * np.exp(-((P[l] - P[k]) ** 2).sum(1) / (2 * .017 ** 2)); m = (N[l] * g[:, None]).sum(0); neuf[k] = N[k] * (1 - douce[k]) + douce[k] * m / max(np.linalg.norm(m), 1e-9)
    N = neuf / np.maximum(np.linalg.norm(neuf, axis=1, keepdims=True), 1e-9)
    # le dos, partie par partie : les zones de Talktofit débordent les unes sur les autres, on suit donc le relief du corps, vu de dos (hauteurs et largeurs en part de la taille)
    H = P[:, 1].max() - P[:, 1].min(); ax, l = np.abs(P[:, 0]) / H, 1. if s == 'h' else .80; suit = lambda *q: np.interp(h, [a for a, _ in q], [b for _, b in q]); bord = lambda v, e=.007: np.clip(v / e + .5, 0, 1)
    trapeze = suit((.665, 0), (.71, .021), (.76, .046), (.80, .066), (.822, .104), (.845, .088), (.862, .050), (.90, .032)) * (1 if s == 'h' else .84); colonne = suit((.60, .044), (.63, .040), (.655, .026), (.68, .004)) * l
    dedans = (1 - np.clip((b - .35) / .3, 0, 1)) * np.clip((.35 - N[:, 2]) / .25, 0, 1); aile = suit((.74, .112), (.765, .102), (.805, .070)) * (1 if s == 'h' else .86); bas = np.interp(ax / l, [.03, .05, .085, .10], [.612, .618, .655, .675])
    dans, sous = bord(trapeze - ax) * bord(h - .682, .02), bord(.741 - h)
    W[:, 15] = dedans * dans * bord(h - .797, .012) * bord(.90 - h, .02)                                             # trapèzes : du cou aux épaules
    W[:, 14] = dedans * np.maximum(dans * bord(.797 - h, .012), bord(ax - trapeze) * bord(aile - ax) * bord(h - .741) * bord(.812 - h, .012))   # haut du dos : entre et sur les omoplates
    W[:, 13] = np.maximum(dedans * bord(ax - np.maximum(trapeze * (h > .66), colonne)) * sous * bord(h - bas, .010), W[:, 13] * (b < .5) * sous * bord(h - .67, .015))   # dorsaux : sous les omoplates, jusqu'aux côtés
    W[:, 16] = dedans * bord(colonne - ax, .010) * bord(h - .582, .012) * bord(.672 - h, .02)                         # lombaires : de chaque côté de la colonne
    for _ in range(2): W[:, 13:17] = moyenne(W[:, 13:17])
    for g in range(13, 17): W[:, g] /= W[:, g].max()
    W[:, 2] = np.maximum(W[:, 2], W[:, 13:17].max(1))
    p, t = fs.simplify(P.astype(np.float32), T.astype(np.int32), target_count=veut, agg=4)
    # sommets inutiles, puis un ordre qui se compresse bien
    u, t = np.unique(t, return_inverse=True); t = t.reshape(-1, 3); p = p[u]
    o = np.argsort(np.round(p[:, 1] * 200) * 1000 + p[:, 0]); r = np.empty_like(o); r[o] = np.arange(len(o)); p = p[o]; t = r[t]; t = t[np.argsort(t.min(1))]
    q, i = cKDTree(P).query(p, k=3); g = 1 / np.maximum(q, 1e-5); g /= g.sum(1, keepdims=True)
    n = (N[i] * g[..., None]).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True); w = (W[i] * g[..., None]).sum(1); c = (creux[i] * g).sum(1)
    haut = P[:, 1].max(); bas = P[:, 1].min(); k = 1 / (haut - bas); p = (p - [0, bas, 0]) * k   # une taille : de 0 (pieds) à 1 (tête)
    if s == 'f':   # une queue de cheval, comme le mannequin des exercices : un tube qui s'affine, posé derrière la tête
        A, B = 14, 12; u = np.linspace(0, 1, A); axe = np.stack([.006 * np.sin(u * 3), .945 - .02 * u - .125 * u ** 1.5, -.062 - .050 * np.sin(np.pi * np.minimum(1, u * .9)) ** .8], 1); ray = .0185 * np.sin(np.pi * (.10 + .88 * u) ** .8) ** .7
        dz = np.gradient(axe, axis=0); dz /= np.linalg.norm(dz, axis=1, keepdims=True); cx = np.tile([1., 0, 0], (A, 1)); cy = np.cross(dz, cx); cy /= np.linalg.norm(cy, axis=1, keepdims=True); th = np.linspace(0, 2 * np.pi, B, endpoint=False)
        hn = np.stack([np.cos(a) * cx + np.sin(a) * cy for a in th], 1); hp = axe[:, None] + hn * ray[:, None, None]; m = np.vstack([hp.reshape(-1, 3), axe[:1], axe[-1:]]); mn = np.vstack([hn.reshape(-1, 3), -dz[:1], dz[-1:]]); z0 = len(p)
        tt = [[z0 + i * B + j, z0 + i * B + (j + 1) % B, z0 + (i + 1) * B + j] for i in range(A - 1) for j in range(B)] + [[z0 + i * B + (j + 1) % B, z0 + (i + 1) * B + (j + 1) % B, z0 + (i + 1) * B + j] for i in range(A - 1) for j in range(B)] + [[z0 + A * B, z0 + (j + 1) % B, z0 + j] for j in range(B)] + [[z0 + A * B + 1, z0 + (A - 1) * B + j, z0 + (A - 1) * B + (j + 1) % B] for j in range(B)]
        p = np.vstack([p, m]); n = np.vstack([n, mn]); c = np.concatenate([c, np.full(len(m), .5)]); w = np.vstack([w, np.tile([0] * 17 + [.3], (len(m), 1))]); t = np.vstack([t, np.array(tt)])
    w[:, 7] *= np.clip((p[:, 1] - .50) / .045, 0, 1)   # les abdos s'arrêtent à la ceinture : de près, la lumière ne descend pas plus bas
    b = struct.pack('<4sHH', b'HMG1', len(p), len(t))
    b += (np.round(p * 30000).astype('<i2')).T.tobytes() + (np.round(n * 127).astype('i1')).T.tobytes() + np.round(c * 255).astype('u1').tobytes() + (np.round(w[:, [0, 1, 2, 3, 4, 5, 7, 17]].clip(0, 1) * 255).astype('u1')).T.tobytes() + t.astype('<u2').tobytes() + (np.round(w[:, [6, 8, 9, 10, 11, 12, 13, 14, 15, 16]].clip(0, 1) * 255).astype('u1')).T.tobytes()   # les triceps, puis quadriceps, ischios, adducteurs, mollets, avant-bras et les quatre parties du dos, ajoutés après, sont à la fin : une appli restée sur l'ancienne version lit le même fichier
    z = gzip.compress(b, 9, mtime=0); open(f'corps-{s}.bin', 'wb').write(z); print(s, len(P), len(T), '->', len(p), len(t), 'brut', len(b), 'gz', len(z), 'creux', np.percentile(creux, [2, 25, 50, 75, 98]).round(2), 'poids', w.max(0).round(2))
