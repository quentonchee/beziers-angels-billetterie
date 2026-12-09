"""Construit le Palais des Sports dans Blender d'après le plan officiel.

- Positions des sections, escaliers et couloirs sous les tribunes : relevées sur l'image officielle (plan-officiel-1456x981.jpg),
  calibrée par la caméra de arena_geo.py.
- Sièges : vue sièges officielle de chaque bloc (plan-officiel.json), rangée par rangée, siège par siège.
- Sortie : site/assets/3d/palais-des-sports.glb, site/js/seats-data.js, palais des sports.blend.
À lancer dans Blender : exec(open(".../plan-officiel/arena_build.py").read())
"""
import bpy, bmesh, math, json, os
from mathutils import Vector, Matrix

# Dossier du projet : variable d'environnement BA_ROOT, sinon ~/Desktop/billetrie béziers angels/
ROOT = os.path.join(os.environ.get("BA_ROOT") or os.path.expanduser("~/Desktop/billetrie béziers angels"), "")
HERE = ROOT + "plan-officiel/"
SITE = ROOT + "site/"
G = {"HERE": HERE}
exec(open(HERE + "arena_geo.py").read(), G)
DATA = G["DATA"]
XL, XR, ZF, ZN = G["XL"], G["XR"], G["ZF"], G["ZN"]

# ---------------------------------------------------------------- dimensions (u = unité de l'image, terrain rose 18 x 9 u)
K = 2.0          # mètres par u
NR = 8           # rangées par tribune (vue sièges officielle)
DELTA = 0.32     # profondeur d'une rangée (u)
RHO = 0.14       # hauteur d'une marche (u)
D0 = 0.06        # recul de la première rangée
WALK = 0.50      # coursive derrière la dernière rangée
D_BACK = D0 + NR * DELTA
D_OUT = D_BACK + WALK
TOP = NR * RHO
STAIR_END = 0.42  # escalier au bout des côtés longs, contre les coins


def row_d(y):          # y : rangée officielle (0 = fond, 7 = devant)
    return D0 + (NR - 1 - y + 0.5) * DELTA


def row_top(y):
    return (NR - y) * RHO


SEATMAP = {b: [tuple(map(int, t.split(","))) for t in s.split()] for b, s in DATA["seats"].items()}

# ---------------------------------------------------------------- sections droites (bord avant, paramètre le long du côté)
# côté -> point (t, d), normale vers le terrain, sens de numérotation (x croît vers la droite vue du terrain)
SIDES = {
    "loin":   dict(pt=lambda t, d: (t, ZF - d), n_in=(0.0, 1.0), sens=+1),
    "proche": dict(pt=lambda t, d: (t, ZN + d), n_in=(0.0, -1.0), sens=-1),
    "gauche": dict(pt=lambda t, d: (XL - d, t), n_in=(1.0, 0.0), sens=-1),
    "droite": dict(pt=lambda t, d: (XR + d, t), n_in=(-1.0, 0.0), sens=+1),
}
STRAIGHT = [  # bloc, côté, t0, t1 (bord avant relevé sur l'image)
    ("H", "loin", -10.73, -7.60), ("I", "loin", -7.03, -2.78), ("J", "loin", -2.25, 2.01),
    ("K", "loin", 2.57, 6.77), ("L", "loin", 7.28, 10.49),
    ("F", "gauche", -4.04, 0.16), ("E", "gauche", 0.39, 4.47),
    ("N", "droite", -3.92, -0.02), ("O", "droite", 0.51, 4.34),
    ("C", "proche", -10.78, -7.40), ("Q", "proche", 7.25, 10.45),
]
# Côté proche : sections sans vue sièges en ligne (B et R en gris, places partenaires en bleu)
NEAR_PITCH = 0.293
DECO_SECTIONS = [  # nom, t0, t1, [(t_limite, couleur)] : couleur jusqu'à t_limite (sens des t croissants)
    ("S2", -6.95, -2.60, [(-4.45, "gris"), (99, "bleu")]),     # bloc B (gris) + places bleues
    ("S3", -2.25, 2.15, [(99, "bleu")]),
    ("S4", 2.60, 6.80, [(4.22, "bleu"), (99, "gris")]),       # places bleues + bloc R (gris)
]
GAPS = {  # escaliers (st) et vomitoires (vo) le long de chaque côté
    "loin": [(XL, XL + STAIR_END, "st"), (XL + STAIR_END, -10.73, "vo"), (-7.60, -7.03, "st"), (-2.78, -2.25, "st"),
             (2.01, 2.57, "st"), (6.77, 7.28, "st"), (10.49, XR - STAIR_END, "vo"), (XR - STAIR_END, XR, "st")],
    "proche": [(XL, -10.78, "st"), (-7.40, -6.95, "st"), (-2.60, -2.25, "st"), (2.15, 2.60, "st"),
               (6.80, 7.25, "st"), (10.45, XR, "st")],
    "gauche": [(-4.37, -4.04, "st"), (0.16, 0.39, "st"), (4.47, 4.83, "st")],
    "droite": [(-4.39, -3.92, "st"), (-0.02, 0.51, "st"), (4.34, 4.90, "st")],
}

# ---------------------------------------------------------------- coins (rangées qui s'enroulent autour de l'angle)
CORNERS = {  # bloc : (départ le long du petit côté, coin, normale sortante petit côté, normale sortante côté long)
    "G": (-4.37, (XL, ZF), (-1.0, 0.0), (0.0, -1.0)),
    "D": (4.83, (XL, ZN), (-1.0, 0.0), (0.0, 1.0)),
    "M": (-4.39, (XR, ZF), (1.0, 0.0), (0.0, -1.0)),
    "P": (4.90, (XR, ZN), (1.0, 0.0), (0.0, 1.0)),
}


def corner_frame(cid):
    zs, (cx, cz), n1, n2 = CORNERS[cid]
    a1 = math.atan2(n1[1], n1[0]); a2 = math.atan2(n2[1], n2[0])
    da = (a2 - a1 + math.pi) % (2 * math.pi) - math.pi
    return zs, cx, cz, n1, n2, a1, da


def corner_pt(cid, d, s):
    zs, cx, cz, n1, n2, a1, da = corner_frame(cid)
    S = abs(cz - zs); u1z = 1.0 if cz > zs else -1.0
    if s <= S:
        return (cx + n1[0] * d, zs + u1z * s), (-n1[0], -n1[1])
    arc = abs(da) * d
    if s <= S + arc and arc > 0:
        th = a1 + da * (s - S) / arc
        return (cx + d * math.cos(th), cz + d * math.sin(th)), (-math.cos(th), -math.sin(th))
    e = s - S - arc
    return (cx + n2[0] * d - n1[0] * e, cz + n2[1] * d - n1[1] * e), (-n2[0], -n2[1])


def corner_pitch(cid):
    zs, cx, cz, n1, n2, a1, da = corner_frame(cid)
    S = abs(cz - zs)
    rows = {}
    for x, y, _ in SEATMAP[cid]:
        rows[y] = max(rows.get(y, -1), x)
    return min((S + abs(da) * row_d(y)) / (xm + 1) for y, xm in rows.items())


# ---------------------------------------------------------------- scène
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
for c in list(bpy.data.curves): bpy.data.curves.remove(c)
for m in list(bpy.data.materials): bpy.data.materials.remove(m)
for c in list(bpy.data.cameras): bpy.data.cameras.remove(c)
for l in list(bpy.data.lights): bpy.data.lights.remove(l)
coll = bpy.context.collection


def hx(h):
    return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))


def mat(name, col, rough=0.7):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*hx(col), 1.0)
    b.inputs["Roughness"].default_value = rough
    return m


MAT = {
    "beton": mat("beton", "#d9dcdf", 0.9), "escalier": mat("escalier", "#e9ebed", 0.9),
    "ombre": mat("vomitoire-ombre", "#3a3f47", 0.9), "sol": mat("sol-bleu", "#1d3a86", 0.45),
    "terrain": mat("terrain-rose", "#ff0a96", 0.5), "ligne": mat("ligne-blanche", "#ffffff", 0.5),
    "gris": mat("siege-gris", "#8f9196", 0.55), "bleu": mat("siege-bleu", "#2f56b0", 0.5),
    "court": mat("siege-courtside", "#ff0273", 0.5), "pmr": mat("pmr", "#1f6fd1", 0.6),
    "navy": mat("marquage-navy", "#1d3f8f", 0.6), "couloir": mat("couloir-sol", "#9aa1aa", 0.9),
}


def W(x, y, z):          # monde (u) -> Blender (m)
    return Vector((x * K, -z * K, y * K))


def add_box(bm, c, ax, ay, sx, sy, sz):
    """Boîte centrée en c (Blender, m), axes horizontaux ax/ay, tailles en m."""
    res = bmesh.ops.create_cube(bm, size=1.0)
    up = Vector((0, 0, 1))
    for v in res["verts"]:
        v.co = c + ax * (v.co.x * sx) + ay * (v.co.y * sy) + up * (v.co.z * sz)


def box_plan(bm, x0, x1, z0, z1, y0, y1):
    add_box(bm, W((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Vector((1, 0, 0)), Vector((0, 1, 0)),
            abs(x1 - x0) * K, abs(z1 - z0) * K, max(1e-4, (y1 - y0) * K))


def sector(bm, cx, cz, r0, r1, a0, da, y1, seg=14):
    r0 = max(r0, 1e-3)
    pts = [a0 + da * i / seg for i in range(seg + 1)]
    ib = [bm.verts.new(W(cx + r0 * math.cos(a), 0, cz + r0 * math.sin(a))) for a in pts]
    ob = [bm.verts.new(W(cx + r1 * math.cos(a), 0, cz + r1 * math.sin(a))) for a in pts]
    it = [bm.verts.new(W(cx + r0 * math.cos(a), y1, cz + r0 * math.sin(a))) for a in pts]
    ot = [bm.verts.new(W(cx + r1 * math.cos(a), y1, cz + r1 * math.sin(a))) for a in pts]
    for i in range(seg):
        bm.faces.new([it[i], ot[i], ot[i + 1], it[i + 1]])
        bm.faces.new([ob[i], ob[i + 1], ot[i + 1], ot[i]])
        bm.faces.new([ib[i + 1], ib[i], it[i], it[i + 1]])
    bm.faces.new([ib[0], ob[0], ot[0], it[0]])
    bm.faces.new([ob[seg], ib[seg], it[seg], ot[seg]])


def finish(name, bm, m):
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(m)
    ob = bpy.data.objects.new(name, me); coll.objects.link(ob)
    return ob


def side_rect(side, t0, t1, d0, d1):
    if side == "loin":   return (t0, t1, ZF - d1, ZF - d0)
    if side == "proche": return (t0, t1, ZN + d0, ZN + d1)
    if side == "gauche": return (XL - d1, XL - d0, t0, t1)
    return (XR + d0, XR + d1, t0, t1)


# ---------------------------------------------------------------- gradins en béton (marches, escaliers, vomitoires)
bm_beton = bmesh.new(); bm_esc = bmesh.new(); bm_ombre = bmesh.new(); bm_couloir = bmesh.new()
SIDE_RANGE = {"loin": (XL, XR), "proche": (XL, XR), "gauche": (ZF, ZN), "droite": (ZF, ZN)}
for side, (a, b) in SIDE_RANGE.items():
    gaps = sorted(GAPS[side])
    cuts = [a]
    spans = []
    t = a
    for g0, g1, kind in gaps:
        if g0 > t + 1e-6: spans.append((t, g0, "seats"))
        spans.append((g0, g1, kind)); t = g1
    if t < b - 1e-6: spans.append((t, b, "seats"))
    for t0, t1, kind in spans:
        for k in range(NR):            # k = 0 devant
            d0 = 0.0 if k == 0 else D0 + k * DELTA
            d1 = D0 + (k + 1) * DELTA
            top = (k + 1) * RHO
            if kind == "seats":
                x0, x1, z0, z1 = side_rect(side, t0, t1, d0, d1)
                box_plan(bm_beton, x0, x1, z0, z1, 0, top)
            elif kind == "st":         # deux demi-marches par rangée
                dm = (d0 + d1) / 2
                x0, x1, z0, z1 = side_rect(side, t0, t1, d0, dm); box_plan(bm_esc, x0, x1, z0, z1, 0, top - RHO / 2)
                x0, x1, z0, z1 = side_rect(side, t0, t1, dm, d1); box_plan(bm_esc, x0, x1, z0, z1, 0, top)
        if kind == "vo":               # couloir au sol qui passe sous la tribune (la coursive fait pont au-dessus)
            x0, x1, z0, z1 = side_rect(side, t0, t1, 0.0, D_OUT)
            box_plan(bm_couloir, x0, x1, z0, z1, 0, 0.012)                       # sol du couloir
            roof0 = D_BACK - 2 * DELTA                                            # bord avant du pont
            x0, x1, z0, z1 = side_rect(side, t0, t1, roof0, D_OUT)
            box_plan(bm_beton, x0, x1, z0, z1, TOP - 0.10, TOP)                   # pont (coursive)
            x0, x1, z0, z1 = side_rect(side, t0 + 0.02, t1 - 0.02, roof0 + 0.05, D_OUT + 0.01)
            box_plan(bm_ombre, x0, x1, z0, z1, 0.012, TOP - 0.10)                # intérieur sombre du passage
        if kind == "st":               # palier sur le parquet au pied de l'escalier
            x0, x1, z0, z1 = side_rect(side, t0, t1, -0.18, 0.0)
            box_plan(bm_esc, x0, x1, z0, z1, 0, RHO / 2)
# secteurs d'angle
for cid in CORNERS:
    zs, cx, cz, n1, n2, a1, da = corner_frame(cid)
    for k in range(NR):
        d0 = 0.0 if k == 0 else D0 + k * DELTA
        sector(bm_beton, cx, cz, d0, D0 + (k + 1) * DELTA, a1, da, (k + 1) * RHO)
    sector(bm_beton, cx, cz, D_BACK, D_OUT, a1, da, TOP)
# coursive et façade (interrompues par les couloirs, que la coursive enjambe)
for side, (a, b) in SIDE_RANGE.items():
    t = a
    for g0, g1, kind in sorted(GAPS[side]) + [(b, b, "fin")]:
        if kind not in ("vo", "fin"): continue
        if g0 > t + 1e-6:
            x0, x1, z0, z1 = side_rect(side, t, g0, D_BACK, D_OUT)
            box_plan(bm_beton, x0, x1, z0, z1, 0, TOP)
        t = g1
finish("gradins-beton", bm_beton, MAT["beton"])
finish("escaliers", bm_esc, MAT["escalier"])
finish("couloirs-ombre", bm_ombre, MAT["ombre"])
finish("couloirs-sol", bm_couloir, MAT["couloir"])

# ---------------------------------------------------------------- parquet, terrain, marquages
bm = bmesh.new(); box_plan(bm, XL, XR, ZF, ZN, -0.03, 0.0); finish("sol-jeu", bm, MAT["sol"])
bm = bmesh.new(); box_plan(bm, -9, 9, -4.5, 4.5, 0.0, 0.004); finish("terrain", bm, MAT["terrain"])
bm = bmesh.new()
lw = 0.05
for x0, x1, z0, z1 in [(-9, 9, -4.5, -4.5 + lw), (-9, 9, 4.5 - lw, 4.5), (-9, -9 + lw, -4.5, 4.5), (9 - lw, 9, -4.5, 4.5),
                       (-3 - lw / 2, -3 + lw / 2, -4.5, 4.5), (3 - lw / 2, 3 + lw / 2, -4.5, 4.5),
                       (-9.75, -9.35, -4.5 - lw / 2 - 0.5, -4.5 + lw / 2 - 0.5), (9.35, 9.75, 4.5 - lw / 2 + 0.5, 4.5 + lw / 2 + 0.5)]:
    box_plan(bm, x0, x1, z0, z1, 0.004, 0.008)
finish("lignes", bm, MAT["ligne"])

# logo du club au centre du terrain (assets/logo.png)
logo_path = SITE + "assets/logo.png"
if os.path.exists(logo_path):
    img = bpy.data.images.load(logo_path, check_existing=True)
    lm = bpy.data.materials.new("logo-terrain"); lm.use_nodes = True
    nt = lm.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tex = nt.nodes.new("ShaderNodeTexImage"); tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
    try:
        lm.surface_render_method = "BLENDED"
    except Exception:
        try: lm.blend_method = "BLEND"
        except Exception: pass
    iw, ih = img.size
    s = 4.4 / 2; sx, sz = (s, s * ih / iw) if iw >= ih else (s * iw / ih, s)
    me = bpy.data.meshes.new("logo-terrain")
    vs = [W(-sx, 0.01, sz), W(sx, 0.01, sz), W(sx, 0.01, -sz), W(-sx, 0.01, -sz)]
    me.from_pydata([tuple(v) for v in vs], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new(name="UVMap")
    for li, (u, v) in zip(range(4), [(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[li].uv = (u, v)
    me.materials.append(lm)
    coll.objects.link(bpy.data.objects.new("logo-terrain", me))

# ---------------------------------------------------------------- sièges
SEATS_JS, BLOCKS_JS = [], []


def chair(bm, x, z, n_in, y_top):
    """Siège (assise, dossier, pied) posé sur la marche y_top (u), tourné vers n_in."""
    f = Vector((n_in[0], -n_in[1], 0)).normalized()          # vers le terrain (Blender)
    l = Vector((-f.y, f.x, 0))
    base = W(x, y_top, z)
    add_box(bm, base + f * 0.02 + Vector((0, 0, 0.44)), l, f, 0.44, 0.40, 0.06)        # assise
    add_box(bm, base - f * 0.19 + Vector((0, 0, 0.66)), l, f, 0.44, 0.06, 0.40)        # dossier
    add_box(bm, base - f * 0.04 + Vector((0, 0, 0.21)), l, f, 0.08, 0.22, 0.42)        # pied


def empty(name, x, z, y_top):
    e = bpy.data.objects.new(name, None)
    e.empty_display_type = "PLAIN_AXES"; e.empty_display_size = 0.1
    e.location = W(x, y_top, z) + Vector((0, 0, 0.3)); coll.objects.link(e)


def place(bid, x, y, n_in, px, pz, y_top, bm, sellable, rows=NR):
    chair(bm, px, pz, n_in, y_top)
    if sellable:
        empty(f"seat-{bid}-{y}-{x}", px, pz, y_top)
        SEATS_JS.append({"id": f"{bid}-{y}-{x}", "block": bid, "row": rows - y, "num": x + 1})


OVERLAY = []   # (u, v, couleur) pour la vérification sur l'image
PMR_SPOTS = []  # (x, z, n_in, pas) : places manquantes de la dernière rangée = emplacements fauteuil


def row0_gaps(bid, cols=None):
    """Places vides de la dernière rangée (y = 0) : sur toute la largeur du bloc (cols),
    ou seulement entre le premier et le dernier siège (coins, dont les rangées n'ont pas la même longueur)."""
    xs = set(x for x, y, _ in SEATMAP[bid] if y == 0)
    rng = range(cols) if cols else range(min(xs) + 1, max(xs))
    return [x for x in rng if x not in xs]


for bid, side, t0, t1 in STRAIGHT:
    S = SIDES[side]
    seats = SEATMAP[bid]
    cols = max(x for x, _, _ in seats) + 1
    bm = bmesh.new()
    for x, y, busy in seats:
        frac = (x + 0.5) / cols
        t = t0 + frac * (t1 - t0) if S["sens"] > 0 else t1 - frac * (t1 - t0)
        px, pz = S["pt"](t, row_d(y))
        place(bid, x, y, S["n_in"], px, pz, row_top(y), bm, True)
        OVERLAY.append((px, row_top(y) + 0.12, pz, "#ffcc00"))
    for x in row0_gaps(bid, cols):
        frac = (x + 0.5) / cols
        t = t0 + frac * (t1 - t0) if S["sens"] > 0 else t1 - frac * (t1 - t0)
        PMR_SPOTS.append((*S["pt"](t, row_d(0)), S["n_in"], (t1 - t0) / cols))
    finish(f"seats-{bid}", bm, MAT["gris"])
    BLOCKS_JS.append({"id": bid, "label": f"Bloc {bid}", "zone": "gradins-gris", "seats": len(seats), "rows": NR})

for cid in CORNERS:
    p = corner_pitch(cid)
    bm = bmesh.new()
    for x, y, busy in SEATMAP[cid]:
        (px, pz), n_in = corner_pt(cid, row_d(y), (x + 0.5) * p)
        place(cid, x, y, n_in, px, pz, row_top(y), bm, True)
        OVERLAY.append((px, row_top(y) + 0.12, pz, "#ffcc00"))
    for x in row0_gaps(cid):
        (px, pz), n_in = corner_pt(cid, row_d(0), (x + 0.5) * p)
        PMR_SPOTS.append((px, pz, n_in, p))
    finish(f"seats-{cid}", bm, MAT["gris"])
    BLOCKS_JS.append({"id": cid, "label": f"Bloc {cid}", "zone": "gradins-gris", "seats": len(SEATMAP[cid]), "rows": NR})

# côté proche : sections sans vente en ligne (décor, non cliquables)
bm_g, bm_b = bmesh.new(), bmesh.new()
deco_count = 0
for name, t0, t1, colors in DECO_SECTIONS:
    cols = round((t1 - t0) / NEAR_PITCH)
    for y in range(NR):
        for x in range(cols):
            t = t0 + (x + 0.5) / cols * (t1 - t0)
            col = next(c for lim, c in colors if t < lim)
            px, pz = SIDES["proche"]["pt"](t, row_d(y))
            chair(bm_g if col == "gris" else bm_b, px, pz, SIDES["proche"]["n_in"], row_top(y))
            OVERLAY.append((px, row_top(y) + 0.12, pz, "#00e5ff"))
            deco_count += 1
finish("deco-seats-proche-gris", bm_g, MAT["gris"])
finish("deco-seats-proche-bleu", bm_b, MAT["bleu"])

# court-side 01 à 04 : chaises sur le parquet, 2 rangs x 4, face au terrain (-X)
for bid in ["01", "02", "03", "04"]:
    pts = [G["ground"](*p) for p in DATA["polygons"][bid]]
    cxb = sum(p[0] for p in pts) / 4; czb = sum(p[2] for p in pts) / 4
    sellable = bid in SEATMAP
    grid = SEATMAP.get(bid) or [(x, y, 0) for y in range(2) for x in range(4)]
    bm = bmesh.new()
    for x, y, busy in grid:
        px = cxb + (0.5 - y) * 0.40
        pz = czb + (x - 1.5) * 0.30
        if sellable:
            place(bid, x, y, (-1.0, 0.0), px, pz, 0.0, bm, True, rows=2)
        else:
            chair(bm, px, pz, (-1.0, 0.0), 0.0)
        OVERLAY.append((px, 0.1, pz, "#ff4fd8"))
    finish(("seats-" if sellable else "deco-seats-") + bid, bm, MAT["court"])
    if sellable:
        BLOCKS_JS.append({"id": bid, "label": f"Court-side {bid}", "zone": "courtside", "seats": len(grid), "rows": 2})

# emplacements PMR (fauteuils) : la place laissée vide dans la dernière rangée, près de chaque bout de bloc
bm = bmesh.new()
for i, (px, pz, n_in, pitch) in enumerate(PMR_SPOTS):
    f = Vector((n_in[0], -n_in[1], 0)).normalized(); l = Vector((-f.y, f.x, 0))
    add_box(bm, W(px, row_top(0) + 0.012, pz), l, f, pitch * 0.92 * K, DELTA * 0.9 * K, 0.024 * K)
    empty(f"seat-pmr-0-{i}", px, pz, row_top(0))
    SEATS_JS.append({"id": f"pmr-0-{i}", "block": "pmr", "row": 1, "num": i + 1})
    OVERLAY.append((px, row_top(0) + 0.02, pz, "#00ff88"))
finish("seats-pmr", bm, MAT["pmr"])
BLOCKS_JS.append({"id": "pmr", "label": "Emplacements PMR", "zone": "pmr", "seats": len(PMR_SPOTS), "rows": 1})

# ---------------------------------------------------------------- marquages « ENTREE PUBLIC » au sol
def label(name, text, a, b, size):
    pa = G["ground"](*a); pb = G["ground"](*b)
    cu = bpy.data.curves.new("txt-" + name, "FONT"); cu.body = text; cu.size = size * K
    cu.align_x = "CENTER"; cu.align_y = "CENTER"
    tmp = bpy.data.objects.new("tmp-" + name, cu); coll.objects.link(tmp)
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp, do_unlink=True); bpy.data.curves.remove(cu)
    me.materials.clear(); me.materials.append(MAT["navy"])
    ob = bpy.data.objects.new(name, me); coll.objects.link(ob)
    mid = (pa + pb) / 2
    ob.location = W(mid[0], 0.01, mid[2])
    ob.rotation_euler = (0, 0, math.atan2(-(pb[2] - pa[2]), pb[0] - pa[0]))


label("entree-public-ouest", "ENTREE PUBLIC", (117, 553), (287, 621), 0.62)
label("entree-public-est", "ENTREE PUBLIC", (681, 764), (853, 829), 0.62)


def strip_path(name, pts, w=0.07):
    bm = bmesh.new()
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        dx, dz = x1 - x0, z1 - z0; L = math.hypot(dx, dz)
        if L < 1e-6: continue
        add_box(bm, W((x0 + x1) / 2, 0.006, (z0 + z1) / 2), Vector((dx / L, -dz / L, 0)), Vector((dz / L, dx / L, 0)),
                L * K, w * K, 0.01)
    finish(name, bm, MAT["navy"])


def outer_path(start, end, d):
    """Chemin au pied de la façade : start/end = (côté, t)."""
    pts = []
    order = [("gauche", (XL, ZN), math.pi, -math.pi / 2), ("proche", (XR, ZN), math.pi / 2, -math.pi / 2)]
    return pts


dd = D_OUT + 0.35
west = [(XL - dd, z) for z in [x / 10 for x in range(int(-5.8 * 10), int(ZN * 10) + 1)]]
west += [(XL + dd * math.cos(a), ZN + dd * math.sin(a)) for a in [math.pi - i * math.pi / 2 / 16 for i in range(17)]]
west += [(x / 10, ZN + dd) for x in range(int(XL * 10), int(-8.6 * 10) + 1)]
strip_path("ligne-entree-ouest", west)
east = [(x / 10, ZN + dd) for x in range(int(3.8 * 10), int(XR * 10) + 1)]
east += [(XR + dd * math.cos(a), ZN + dd * math.sin(a)) for a in [math.pi / 2 - i * math.pi / 2 / 16 for i in range(17)]]
east += [(XR + dd, z / 10) for z in range(int(ZN * 10), int(0.6 * 10) - 1, -1)]
strip_path("ligne-entree-est", east)

# ---------------------------------------------------------------- caméra du plan officiel (pour comparer les rendus)
cam = bpy.data.cameras.new("camera-plan-officiel")
cam.sensor_fit = "HORIZONTAL"; cam.sensor_width = 36.0
cam.lens = G["F"] / 1456 * 36.0
cam.shift_x = (1456 / 2 - G["CX"]) / 1456
cam.shift_y = (G["CY"] - 981 / 2) / 1456
cam.clip_end = 1000
co = bpy.data.objects.new("camera-plan-officiel", cam); coll.objects.link(co)
Rm = G["R"]; Cc = G["C"]


def wv(v):  # vecteur monde (u) -> Blender
    return Vector((v[0], -v[2], v[1]))


ax_x = wv(Rm[0]); ax_y = -wv(Rm[1]); ax_z = -wv(Rm[2])
rot = Matrix((ax_x, ax_y, ax_z)).transposed()
co.matrix_world = Matrix.Translation(W(*Cc)) @ rot.to_4x4()
bpy.context.scene.camera = co
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y = 1456, 981

# ---------------------------------------------------------------- exports
with open(SITE + "js/seats-data.js", "w", encoding="utf-8") as f:
    f.write("/* Places du Palais des Sports, d'après la vue sièges officielle (plan-officiel/plan-officiel.json).\n"
            "   Bloc-rangée-siège : rangée officielle 0 = fond ; row = rang affiché (1 = devant). Généré par plan-officiel/arena_build.py. */\n")
    f.write("window.SEAT_BLOCKS = " + json.dumps(BLOCKS_JS, ensure_ascii=False) + ";\n")
    f.write("window.SEAT_LIST = " + json.dumps(SEATS_JS, ensure_ascii=False) + ";\n")

ov = ['<svg xmlns="http://www.w3.org/2000/svg" width="1456" height="981" viewBox="0 0 1456 981">',
      '<image href="plan-officiel-1456x981.jpg" width="1456" height="981"/>']
for x, y, z, col in OVERLAY:
    u, v = G["proj"]((x, y, z))
    ov.append(f'<circle cx="{u:.1f}" cy="{v:.1f}" r="1.6" fill="{col}"/>')
ov.append("</svg>")
open(HERE + "overlay.svg", "w").write("\n".join(ov))

glb = SITE + "assets/3d/palais-des-sports.glb"
bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", use_selection=False, export_apply=True,
                          export_cameras=False, export_lights=False)
bpy.ops.wm.save_as_mainfile(filepath=ROOT + "palais des sports.blend")
RESULT = {"sellable": len(SEATS_JS), "deco": deco_count, "blocks": len(BLOCKS_JS),
          "glb_kb": os.path.getsize(glb) // 1024, "corner_pitch": {c: round(corner_pitch(c), 3) for c in CORNERS}}
print(RESULT)
