"""Les médailles des Mentors HMG, en vraie 3D : le tracé de icons/marque.svg, mis en volume et éclairé dans Blender.
   pip install bpy==5.3.1 shapely fonttools brotli pillow numpy   (Python 3.13)
   python3 outils/medailles/medaille.py <nom> <sortie.png> [taille] [échantillons] [angle]
   Noms : eclair1, eclair10, eclair50, eclair100, fondateur1 à fondateur20, merci.
   FILM=25 devant la commande : la médaille se penche, une image par position (<sortie>-00.png…). images.py prépare ensuite les fichiers de l'appli."""
import warnings; warnings.filterwarnings('ignore')
import bpy, sys, os, math, numpy as np
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from shapely.geometry import Polygon, Point, box, MultiPolygon
from shapely.ops import unary_union
from shapely import affinity as af

nom, sortie = sys.argv[1], sys.argv[2]
taille = int(sys.argv[3]) if len(sys.argv) > 3 else 420
ech = int(sys.argv[4]) if len(sys.argv) > 4 else 48
angle = float(sys.argv[5]) if len(sys.argv) > 5 else -20
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---------- formes plates
arrondi = lambda p, r: p.buffer(r, quad_segs=24).buffer(-2 * r, quad_segs=24).buffer(r, quad_segs=24)
doux = lambda p, r: p.buffer(-r, quad_segs=24).buffer(r, quad_segs=24)          # n'arrondit que les pointes
disque = lambda r: Point(0, 0).buffer(r, quad_segs=96)
def eclair(h):   # les mêmes pentes que l'éclair du logo, et la même symétrie
    p = [(.30, 1), (-.62, -.13), (-.07, -.13), (-.30, -1), (.62, .13), (.07, .13)]
    return af.scale(doux(Polygon(p), .035), h, h, origin=(0, 0))
def moitie():
    def q(a, b, c, n=8): return [((1-t)**2*a[0]+2*t*(1-t)*b[0]+t*t*c[0], (1-t)**2*a[1]+2*t*(1-t)*b[1]+t*t*c[1]) for t in np.linspace(0, 1, n)]
    def arc(cx, cy, d, f): return [(cx+66*math.cos(math.radians(x)), cy+66*math.sin(math.radians(x))) for x in np.linspace(d, f, 14)]
    return Polygon(arc(423, 348, -90, 0) + [(489, 550), (658, 550)] + q((658, 550), (674, 550), (661, 560)) + [(489, 682)] + arc(423, 906, 0, 90) + arc(288, 906, 90, 180) + arc(288, 348, 180, 270))
def logo(h):
    a = moitie(); b = af.rotate(a, 180, origin=(627, 627))
    return af.scale(af.translate(unary_union([a, b]), -627, -627), h / 345, -h / 345, origin=(0, 0))
def coeur(h):
    t = np.linspace(0, 2 * math.pi, 240, endpoint=False)
    return af.scale(Polygon([(16 * math.sin(x) ** 3, 13 * math.cos(x) - 5 * math.cos(2*x) - 2 * math.cos(3*x) - math.cos(4*x) + 2.5) for x in t]).buffer(0).buffer(-1.1, quad_segs=24).buffer(2.4, quad_segs=24).buffer(-1.3, quad_segs=24), h / 15.5, h / 15.5, origin=(0, 0))
hexa = lambda r, a=0: Polygon([(r * math.cos(math.radians(60 * k + a)), r * math.sin(math.radians(60 * k + a))) for k in range(6)])

F = instantiateVariableFont(TTFont(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../fonts/host-grotesk-latin-wght-normal.woff2')), {'wght': 800}); GS = F.getGlyphSet(); CM = F.getBestCmap(); UPM = F['head'].unitsPerEm
def glyphe(c):
    pen = DecomposingRecordingPen(GS); GS[CM[ord(c)]].draw(pen); an, cur = [], []
    for o, a in pen.value:
        if o == 'moveTo': cur = [a[0]]
        elif o == 'lineTo': cur.append(a[0])
        elif o == 'qCurveTo':
            pts = list(a); p0 = cur[-1]
            for i in range(len(pts) - 1):
                c1 = pts[i]; p2 = pts[i+1] if i == len(pts) - 2 else ((pts[i][0]+pts[i+1][0])/2, (pts[i][1]+pts[i+1][1])/2)
                cur += [((1-t)**2*p0[0]+2*t*(1-t)*c1[0]+t*t*p2[0], (1-t)**2*p0[1]+2*t*(1-t)*c1[1]+t*t*p2[1]) for t in (.17, .33, .5, .67, .83, 1)]; p0 = p2
        elif o == 'curveTo':
            p0, (c1, c2, p3) = cur[-1], a
            cur += [tuple((1-t)**3*p0[k]+3*t*(1-t)**2*c1[k]+3*t*t*(1-t)*c2[k]+t**3*p3[k] for k in (0, 1)) for t in np.linspace(.1, 1, 10)]
        elif o in ('closePath', 'endPath'):
            if len(cur) > 2: an.append(Polygon(cur).buffer(0))
    g = Polygon()
    for p in sorted(an, key=lambda p: -p.area): g = g.symmetric_difference(p)
    return g, GS[CM[ord(c)]].width
def ligne(s, h, ecart=0):   # texte droit, centré
    x, l = 0, []
    for c in s:
        g, w = glyphe(c); l.append(af.translate(g, x, 0)); x += w + ecart * UPM
    k = h / F['OS/2'].sCapHeight; return af.scale(af.translate(unary_union(l), -(x - ecart * UPM) / 2, -F['OS/2'].sCapHeight / 2), k, k, origin=(0, 0))
def courbe(s, r, h, haut=True, ecart=.05):   # texte sur un cercle
    k = h / F['OS/2'].sCapHeight; ws = [glyphe(c) for c in s]; tot = sum((w + ecart * UPM) * k for _, w in ws) - ecart * UPM * k; x, l = -tot / 2, []
    for g, w in ws:
        m = x + w * k / 2; g = af.scale(af.translate(g, -w / 2, -F['OS/2'].sCapHeight / 2), k, k, origin=(0, 0))
        l.append(af.rotate(af.translate(g, 0, r), -math.degrees(m / r), origin=(0, 0)) if haut else af.rotate(af.translate(g, 0, -r), math.degrees(m / r), origin=(0, 0))); x += (w + ecart * UPM) * k
    return unary_union(l)

# ---------- matières
def mat(n, base, metal=1., rug=.3, coat=0., em=None, force=0., bosse=0., brosse=0.):
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*base, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rug
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .06
    if brosse: b.inputs['Anisotropic'].default_value = brosse
    if em: b.inputs['Emission Color'].default_value = (*em, 1); b.inputs['Emission Strength'].default_value = force
    if bosse:
        n1 = t.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 180; n1.inputs['Detail'].default_value = 3
        bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = bosse; bu.inputs['Distance'].default_value = .004
        t.links.new(n1.outputs[0], bu.inputs['Height']); t.links.new(bu.outputs[0], b.inputs['Normal'])
    return m
lin = lambda h: tuple(((int(h[i:i+2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i+2], 16) > 10 else int(h[i:i+2], 16) / 255 / 12.92 for i in (0, 2, 4))
def verre(n, bas, haut, force, y0, y1):   # l'orange chargé : plus clair vers le haut
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']
    g = t.nodes.new('ShaderNodeNewGeometry'); o = t.nodes.new('ShaderNodeTexCoord'); s = t.nodes.new('ShaderNodeSeparateXYZ'); r = t.nodes.new('ShaderNodeMapRange'); c = t.nodes.new('ShaderNodeValToRGB')
    t.links.new(o.outputs['Object'], s.inputs[0]); t.links.new(s.outputs['Y'], r.inputs['Value']); r.inputs['From Min'].default_value = y0; r.inputs['From Max'].default_value = y1; t.links.new(r.outputs[0], c.inputs[0])
    c.color_ramp.elements[0].color = (*lin(bas), 1); c.color_ramp.elements[1].color = (*lin(haut), 1)
    b.inputs['Base Color'].default_value = (.25, .03, .0, 1) if force > .9 else (.75, .11, .0, 1); t.links.new(c.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = force
    b.inputs['Roughness'].default_value = .16; b.inputs['Coat Weight'].default_value = .55; b.inputs['Coat Roughness'].default_value = .12
    return m
NOIR = mat('noir', (.010, .008, .007), 0, .5, .12, bosse=.25)
NOIRMAT = mat('noirmat', (.006, .005, .0045), 0, .6, 0)
FONTE = mat('fonte', (.17, .15, .135), 1, .34, 0, bosse=.35)
ACIER = mat('acier', (.56, .53, .50), 1, .24, 0, bosse=.12)
CUIVRE = mat('cuivre', (.80, .30, .115), 1, .23, 0, bosse=.1)
BRUN = mat('brun', (.022, .007, .001), .2, .28, .5)
OR = mat('or', (1., .58, .20), 1, .19, 0, bosse=.08)

# ---------- volumes : une forme plate, une épaisseur, un bord adouci
racine = bpy.data.objects.new('medaille', None); sc.collection.objects.link(racine)
def volume(g, z0, z1, m, bord=.012, seg=4):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    bord = min(bord, (z1 - z0) / 2 * .98); g = g.buffer(-bord, quad_segs=12).simplify(.0004)   # le bord adouci regagne ce qu'on enlève ici
    ps = [g] if isinstance(g, Polygon) else list(g.geoms)
    for p in ps:
        if p.is_empty: continue
        for an in [p.exterior, *p.interiors]:
            pts = list(an.coords)[:-1]; s = cu.splines.new('POLY'); s.points.add(len(pts) - 1)
            for q, (x, y) in zip(s.points, pts): q.co = (x, y, 0, 1)
            s.use_cyclic_u = True
    cu.extrude = (z1 - z0) / 2 - bord; cu.bevel_depth = bord; cu.bevel_resolution = seg
    o = bpy.data.objects.new('v', cu); o.location.z = (z0 + z1) / 2; cu.materials.append(m); o.parent = racine; sc.collection.objects.link(o); return o
def crante(forme, n, prof, r):   # la tranche moletée, comme une barre
    d = [af.rotate(Point(0, r).buffer(prof, quad_segs=6), 360 * k / n, origin=(0, 0)) for k in range(n)]
    return forme.difference(unary_union(d))

if nom.startswith('eclair'):
    n = int(nom[6:]); bord, plein, texte = {1: (FONTE, .27, ACIER), 10: (ACIER, .5, ACIER), 50: (CUIVRE, .74, CUIVRE), 100: (OR, 1, OR)}[n]
    volume(crante(disque(1), 90, .016, 1.004), -.13, .05, bord, .018)
    volume(disque(1).difference(disque(.905)), .03, .105, bord, .022, 6)
    volume(disque(.915), .0, .058, NOIR, .004)
    volume(courbe('Mentor HMG', .80, .102), .05, .083, texte, .006)
    volume(courbe('1 personne aidée' if n == 1 else f'{n} personnes aidées', .80, .088, haut=False, ecart=.085), .05, .08, texte, .003)
    e = eclair(.60); volume(disque(.69).difference(disque(.655)), .05, .10, bord, .014, 5)
    volume(disque(.66).difference(e.buffer(.028, quad_segs=16)), .05, .098, NOIR, .008)
    volume(e.buffer(.030, quad_segs=16).difference(e.buffer(-.004)), .05, .112, bord, .010, 5)
    fond = disque(.655).difference(e.buffer(.115, quad_segs=16))
    if n == 100: fond = fond.difference(disque(.40)); volume(unary_union([Polygon([(0, 0), (math.cos(a - .032) * .8, math.sin(a - .032) * .8), (math.cos(a + .032) * .8, math.sin(a + .032) * .8)]) for a in np.arange(48) * math.pi / 24]).intersection(fond), .09, .112, OR, .008, 3)
    if n == 50: volume(unary_union([disque(r).difference(disque(r - .012)) for r in (.60, .545, .49, .435, .38)]).intersection(fond), .09, .104, CUIVRE, .004, 3)
    y = -.60 + 1.2 * plein
    if plein < 1: volume(e.intersection(box(-1, y, 1, 1)), .02, .062, NOIRMAT, .003)
    vv = verre('charge', 'ff4d00' if n < 100 else 'ff6a00', 'ff8a1c' if n < 100 else 'ffd84a', .95 if n < 100 else 1.0, -.6, .6)
    volume(e.intersection(box(-1, -1, 1, y)), .02, .092, vv, .012, 5)
elif nom.startswith('fondateur'):
    n = nom[9:] or '7'
    h1 = doux(hexa(1.04), .12)
    volume(h1, -.15, .05, OR, .03, 6)
    volume(h1.difference(h1.buffer(-.085)), .03, .115, OR, .024, 6)
    volume(h1.buffer(-.075), .0, .060, NOIR, .004)
    volume(af.translate(ligne('Fondateur', .128, .075), 0, .56), .05, .095, OR, .005)
    volume(af.translate(logo(.27), 0, .10), .05, .125, verre('h', 'ff5200', 'ff8420', .5, -.3, .4), .016, 5)
    volume(af.translate(ligne('N° ' + n, .235, .01), 0, -.46), .05, .115, OR, .012, 5)
elif nom == 'merci':
    c = coeur(1)
    volume(c, -.15, .05, OR, .04, 7)
    volume(c.difference(c.buffer(-.085)), .03, .125, OR, .03, 7)
    volume(c.buffer(-.078), .0, .085, verre('email', 'f04400', 'ff8420', .38, -.8, .7), .02, 6)
    volume(af.translate(ligne('Merci', .30, .0), 0, .13), .075, .125, BRUN, .012, 5)
    volume(af.translate(eclair(.19), 0, -.36), .075, .125, BRUN, .01, 5)

racine.rotation_euler = (math.radians(-7), math.radians(angle), math.radians(0))

# ---------- studio : grands panneaux de lumière, comme pour photographier un bijou
def panneau(pos, l, h, force, coul=(1, 1, 1)):
    d = bpy.data.lights.new('p', 'AREA'); d.shape = 'RECTANGLE'; d.size = l; d.size_y = h; d.energy = force; d.color = coul
    o = bpy.data.objects.new('p', d); o.location = pos; sc.collection.objects.link(o)
    from mathutils import Vector
    o.rotation_euler = (-Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); return o
panneau((-2.6, 2.8, 3.2), 2.6, 2.2, 190, (1, .97, .93))
panneau((3.4, .6, 1.6), .7, 4, 90, (1, .93, .86))
panneau((0, 4.2, .6), 5, .8, 120)
panneau((-3.6, -1.6, 1.4), .5, 3.4, 45, (1, .62, .32))
panneau((.6, -3.4, 2.6), 3.6, .7, 40, (1, .72, .45))
w = bpy.data.worlds.new('m'); sc.world = w; w.use_nodes = True; t = w.node_tree; bg = t.nodes['Background']
tc = t.nodes.new('ShaderNodeTexCoord'); sp = t.nodes.new('ShaderNodeSeparateXYZ'); cr = t.nodes.new('ShaderNodeValToRGB'); mr = t.nodes.new('ShaderNodeMapRange')
t.links.new(tc.outputs['Generated'], sp.inputs[0]); t.links.new(sp.outputs['Y'], mr.inputs[0]); mr.inputs['From Min'].default_value = -1; t.links.new(mr.outputs[0], cr.inputs[0]); t.links.new(cr.outputs[0], bg.inputs[0])
cr.color_ramp.elements[0].color = (.02, .012, .008, 1); cr.color_ramp.elements[1].color = (.55, .5, .46, 1); cr.color_ramp.elements[1].position = .85
e = cr.color_ramp.elements.new(.5); e.color = (.07, .055, .045, 1)
bg.inputs[1].default_value = .75

ca = bpy.data.cameras.new('c'); ca.lens = 110; ca.sensor_width = 36; co = bpy.data.objects.new('c', ca); co.location = (0, 0, 7.15); sc.collection.objects.link(co); sc.camera = co
r = sc.render; r.engine = 'CYCLES'; r.resolution_x = r.resolution_y = taille; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
sc.cycles.samples = ech; sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'; sc.cycles.device = 'CPU'; sc.cycles.max_bounces = 8
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
film = int(os.environ.get('FILM', 0))   # n images entre -34 et +34 degrés : la médaille se penche et la lumière glisse dessus
if film:
    for i in range(film):
        racine.rotation_euler = (math.radians(-6), math.radians(-34 * math.cos(math.pi * i / (film - 1))), 0)
        r.filepath = f'{sortie}-{i:02d}.png'; bpy.ops.render.render(write_still=True)
else:
    r.filepath = sortie; bpy.ops.render.render(write_still=True)
