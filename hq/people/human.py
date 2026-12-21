# Stage 1 of the soldiers (1.2.217): a real human body from the MakeHuman base mesh (assets are CC0 1.0), shaped with its
# morph targets, then posed and scaled bone by bone onto the game's skeleton (rest pose: arms and legs straight down).
# MH=<makehuman checkout>/makehuman/data. body(key) -> dict(verts, faces per group, uv, W (nv x bones), bones, joints)
import os, json, math, numpy as np
MH = os.environ.get('MH', '/home/user/makehumancommunity/makehuman/makehuman/data')
_c = {}
def base():
    if 'b' in _c: return _c['b']
    v, vt, groups, cur = [], [], {}, None
    for l in open(MH + '/3dobjs/base.obj'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': v.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': vt.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': cur = p[1]; groups.setdefault(cur, [])
        elif p[0] == 'f': groups[cur].append([tuple(int(a) - 1 for a in q.split('/')[:2]) for q in p[1:]])
    _c['b'] = (np.array(v), np.array(vt), groups); return _c['b']
def target(name, k, V):
    if abs(k) < 1e-6: return
    for l in open(MH + '/targets/' + name + '.target'):
        p = l.split()
        if len(p) == 4 and p[0][0] != '#': V[int(p[0])] += np.array([float(x) for x in p[1:]]) * k
# who they are: ethnic mix, muscle, weight, plus a few face and body targets
WHO = {
  'rifleman': dict(eth=dict(caucasian=0.75, african=0.15, asian=0.1), m=0.35, w=0.0, old=0.15, face={}),
  'scout':    dict(eth=dict(caucasian=0.35, african=0.15, asian=0.5), m=0.05, w=-0.25, old=0.0, face={}),
  'heavy':    dict(eth=dict(caucasian=0.45, african=0.5, asian=0.05), m=0.9, w=0.45, old=0.25, face={}),
}
JOFF = {'rifleman': 1.0, 'scout': 1.0, 'heavy': 1.12}
def shape(key):
    V, _, _ = base(); V = V.copy(); q = WHO[key]
    for e, k in q['eth'].items():
        target(f'macrodetails/{e}-male-young', k * (1 - q['old']), V); target(f'macrodetails/{e}-male-old', k * q['old'], V)
    def bl(x): return {'average': 1 - abs(x), 'max': max(0, x), 'min': max(0, -x)}
    for mn, mk in bl(q['m']).items():
        for wn, wk in bl(q['w']).items():
            for age, ak in (('young', 1 - q['old']), ('old', q['old'])): target(f'macrodetails/universal-male-{age}-{mn}muscle-{wn}weight', mk * wk * ak, V)
    for t, k in q['face'].items(): target(t, k, V)
    return V * 0.1   # metres
def rig():
    if 'r' in _c: return _c['r']
    s = json.load(open(MH + '/rigs/default.mhskel')); w = json.load(open(MH + '/rigs/default_weights.mhw'))['weights']; _c['r'] = (s, w); return _c['r']
def joint(V, n):
    s, _ = rig(); return V[s['joints'][n]].mean(0)
def norm(a): return a / np.linalg.norm(a)
def rot_between(a, b):
    a, b = norm(a), norm(b); v = np.cross(a, b); c = a @ b
    if c < -0.9999: return -np.eye(3)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def axrot(ax, a):
    ax = norm(np.array(ax, float)); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K
BONES = ['hips', 'torso', 'head', 'armL', 'elbowL', 'armR', 'elbowR', 'legL', 'kneeL', 'legR', 'kneeR', 'handL', 'handR', 'footL', 'footR']
def side_of(b): return '.L' if b.endswith('.L') else '.R'
def gbone(b, hand='grip'):
    """MakeHuman bone -> game bone; .L is at +x, which the game calls R (see 'sides' in solhq.js)"""
    S = 'R' if b.endswith('.L') else 'L'
    if b in ('root',) or b.startswith('pelvis'): return 'hips'
    if b.startswith('spine05'): return 'hips'
    if b.startswith(('spine', 'breast', 'clavicle', 'shoulder01', 'neck01', 'neck02')): return 'torso'
    if b.startswith('upperarm'): return 'arm' + S
    if b.startswith('lowerarm'): return 'elbow' + S
    if b.startswith(('wrist', 'metacarpal', 'finger')): return 'hand' + S
    if b.startswith('upperleg'): return 'leg' + S
    if b.startswith('lowerleg'): return 'knee' + S
    if b.startswith(('foot', 'toe')): return 'foot' + S
    return 'head'
def body(key):
    V = shape(key); s, wts = rig(); nv = len(V); J = lambda n: joint(V, n)
    tw = JOFF[key]
    # game joints (metres, root space)
    G = {'hips': [0, 1.0, 0], 'torso': [0, 1.08, 0], 'neck': [0, 1.655, -0.012], 'head': [0, 1.78, 0]}
    k0 = 1.0
    # overall scale: hip joint to ankle
    leg = np.linalg.norm(J('upperleg01.L____head') - J('foot.L____head')); sc = 0.90 / leg
    V = V * sc; J = lambda n: joint(V, n)
    # per-bone affine: x' = R S (x - a) + b
    names = list(s['bones'].keys()); T = {}
    def seg(a, b, A, B, rad=1.0, twist=0.0):
        a, b, A, B = map(np.array, (a, b, A, B)); d, D = b - a, B - A; L, M = np.linalg.norm(d), np.linalg.norm(D); u = d / L
        St = np.eye(3) * rad + np.outer(u, u) * (M / L - rad); R = rot_between(d, D)
        if twist: R = axrot(D, twist) @ R
        return (R @ St, a, A)
    root0 = (J('upperleg01.L____head') + J('upperleg01.R____head')) / 2
    # torso: vertical scale from hip joints to the shoulder height, x scale to the shoulder width
    sh = (J('upperarm01.L____head') + J('upperarm01.R____head')) / 2; shw = abs(J('upperarm01.L____head')[0])
    A0 = np.array([0, 0.975, 0.0]); nk = J('head____head')[1]; eye_y = J('eye.L____head')[1]
    ysc = (1.768 - 0.975 - (eye_y - nk) * 1.05) / (nk - root0[1]); xsc = zsc = 1.03   # natural: the neck joint lands where the head's frame needs it
    SY = 0.975 + ysc * (sh[1] - root0[1]); SX = shw * xsc; SZ = zsc * (sh[2] - root0[2])
    EY = SY - 0.275; WY = EY - 0.24; HX = SX + 0.012   # elbow, wrist, how far out the arms hang
    if os.environ.get('V'): print(key, 'ysc', ysc, 'shoulder', SX, SY, SZ, 'upper arm', np.linalg.norm(J('upperarm01.L____head') - J('lowerarm01.L____head')), 'fore', np.linalg.norm(J('lowerarm01.L____head') - J('wrist.L____head')))
    tors = (np.diag([xsc, ysc, zsc]), root0, A0)
    eye = (J('eye.L____head') + J('eye.R____head')) / 2; hs = 1.05
    hd = (np.eye(3) * hs, eye, np.array([0, 1.768, 0.072]))
    out = {}
    for b in names:
        g = gbone(b); sd = '.L' if b.endswith('.L') else '.R'; sx = 1 if sd == '.L' else -1
        if g in ('hips', 'torso'): T[b] = tors
        elif g == 'head': T[b] = hd
        elif g.startswith('arm'): T[b] = seg(J('upperarm01' + sd + '____head'), J('lowerarm01' + sd + '____head'), [sx * SX, SY, SZ], [sx * HX, EY, SZ], 1.0)
        elif g.startswith('elbow'): T[b] = seg(J('lowerarm01' + sd + '____head'), J('wrist' + sd + '____head'), [sx * HX, EY, SZ], [sx * HX, WY, SZ], 1.0)
        elif g.startswith('hand'): T[b] = None
        elif g.startswith('leg'): T[b] = seg(J('upperleg01' + sd + '____head'), J('lowerleg01' + sd + '____head'), [sx * 0.1, 0.98, 0], [sx * 0.1, 0.52, 0.0], 1.03)
        elif g.startswith('knee'): T[b] = seg(J('lowerleg01' + sd + '____head'), J('foot' + sd + '____head'), [sx * 0.1, 0.52, 0], [sx * 0.1, 0.1, -0.012], 1.03)
        elif g.startswith('foot'): T[b] = (np.eye(3) * 1.02, J('foot' + sd + '____head'), np.array([sx * 0.1, 0.1, -0.012]))
        out[b] = g
    # neck: blend between torso and head frames
    n0, n1 = J('neck01____head'), J('head____head')
    N0, N1 = tors[0] @ (n0 - tors[1]) + tors[2], hd[0] @ (n1 - hd[1]) + hd[2]
    for b in names:
        if b.startswith('neck'): T[b] = seg(n0, n1, N0, N1, 1.08)
    # hands: the forearm's frame carries the hand; roll so the palm faces the leg, then curl the fingers
    for sd, sx in (('.L', 1), ('.R', -1)):
        w0 = J('wrist' + sd + '____head'); f3 = J('finger3-1' + sd + '____head'); f5 = J('finger5-1' + sd + '____head'); f2 = J('finger2-1' + sd + '____head')
        d = norm(f3 - w0); acr = f2 - f5; acr = norm(acr - d * (acr @ d)); pn = np.cross(d, acr)   # palm normal up to sign
        W = np.array([sx * HX, WY, SZ])
        # target: hand axis down, index side forward (+z)
        D = np.array([0, -1.0, 0]); A = np.array([0, 0, 1.0]); P = np.cross(D, A)
        R = np.outer(D, d) + np.outer(A, acr) + np.outer(P, pn)
        hsc = 1.0
        for b in names:
            if b.startswith(('wrist', 'metacarpal')) and b.endswith(sd): T[b] = (R * hsc, w0, W)
        palmdir = -sx * np.array([1.0, 0, 0])  # palm faces the leg
        # finger chains: accumulate curls about the across axis
        trig = sx == -1   # the trigger hand keeps a straighter index finger
        curls = {2: (0.35, 0.55, 0.35) if trig else (0.75, 0.95, 0.6), 3: (1.05, 1.1, 0.6) if trig else (0.8, 1.0, 0.6), 4: (1.1, 1.15, 0.65) if trig else (0.85, 1.0, 0.65), 5: (1.15, 1.15, 0.65) if trig else (0.9, 1.0, 0.65), 1: (0.25, 0.35, 0.45)}
        for f in range(1, 6):
            M, a, b0 = R * hsc, w0, W; pj = None
            for i in range(1, 4):
                bn = f'finger{f}-{i}{sd}'
                if bn not in s['bones']: continue
                h = J(bn + '____head'); Hp = M @ (h - a) + b0
                ax = np.cross(np.array([0, -1.0, 0]), palmdir)
                if f == 1:
                    tl = J(bn + '____tail'); dirn = norm(M @ (tl - h)); want = norm(palmdir * (0.75, 0.55, 0.2)[i - 1] + np.array([0, (-0.55, -0.75, -0.8)[i - 1], (0.5, 0.05, -0.45)[i - 1]]))
                    M = rot_between(dirn, want) @ M
                else:
                    if i == 1:   # bring the splayed fingers together before curling
                        dirn = norm(M @ (J(bn + '____tail') - h)); M = rot_between(dirn, norm(np.array([0, -1.0, dirn[2] * 0.25]) + palmdir * (dirn @ palmdir))) @ M
                    M = axrot(ax, curls[f][i - 1]) @ M
                a, b0 = h, Hp; T[bn] = (M, a, b0)
    P = np.zeros_like(V); tot = np.zeros(nv); W = np.zeros((nv, len(BONES)))
    for b, lst in wts.items():
        if b not in T or T[b] is None: print('no bone', b); continue
        M, a, B = T[b]; ii = np.array([int(x[0]) for x in lst]); ww = np.array([x[1] for x in lst])
        P[ii] += ww[:, None] * ((V[ii] - a) @ M.T + B); tot[ii] += ww; W[ii, BONES.index(gbone(b))] += ww
    m = tot > 1e-6; P[m] /= tot[m][:, None]; W[m] /= tot[m][:, None]
    _, vt, gr = base()
    jt = dict(arm=[SX, SY, SZ], elbow=[HX, EY, SZ], hand=[HX, WY, SZ], leg=[0.1, 0.98, 0], knee=[0.1, 0.52, 0], foot=[0.1, 0.1, -0.012])
    return dict(joints=jt, V=P, W=W, groups=gr, vt=vt, ok=m, eye=[(M := hd, hd[0] @ (J('eye' + q + '____head') - hd[1]) + hd[2])[1] for q in ('.L', '.R')])
if __name__ == '__main__':
    for k in WHO:
        b = body(k); fs = [f for f in b['groups']['body']]; vi = sorted({a for f in fs for a, _ in f}); P = b['V'][vi]
        print(k, 'ok', b['ok'][vi].all(), 'min', P.min(0).round(3), 'max', P.max(0).round(3), 'eyes', np.round(b['eye'], 3).tolist())
