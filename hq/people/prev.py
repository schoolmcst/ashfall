# look at one soldier's high-detail parts: python prev.py <key> <out prefix>
import sys, os, time; t0 = time.time()
import bpy, view, numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True); cam = view.setup(8)
import outfit, cloth
key, pre = sys.argv[1], sys.argv[2]; B, C, K, S = outfit.dress(key); print('dressed', time.time() - t0)
COL = dict(cloth=(.17, .19, .12), skin=(.55, .33, .22), vest=(.13, .14, .08), pack=(.11, .12, .07), helm=(.15, .16, .10), goggle=(.02, .02, .022), glove=(.05, .05, .05), boot=(.07, .05, .035), gun=(.06, .06, .065))
if key == 'scout': COL.update(cloth=(.38, .30, .18), vest=(.25, .2, .11), pack=(.2, .16, .09), helm=(.32, .26, .15))
M = {}
def mt(c):
    if c not in M: m = M[c] = bpy.data.materials.new(c); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = COL[c] + (1,); b.inputs['Roughness'].default_value = .7
    return M[c]
bf = [[a for a, _ in f] for f in B['groups']['body']]; bf = [f for f in bf if B['V'][f][:, 1].mean() > 1.5 and abs(B['V'][f][:, 0]).mean() < .12]
L = [('body', B['V'], bf, 'skin'), ('tr', *C['tr'], 'cloth'), ('sh', *C['sh'], 'cloth')] + [(p['name'], p['V'], p['F'], p['cell']) for p in K.parts]
for n, V, F, c in [x for x in L if not (os.environ.get('EX') and x[0] in ('helmet','hat','ear','chin'))]: o = cloth.mesh(n, V, F); o.data.materials.append(mt(c))

if os.environ.get('EX'):
    X = outfit.extras(S['HD'], S['HS'], outfit.np.array([0, 1.80, -.005])); w = os.environ['EX'].split(',')
    for n in w:
        for q in X[n].parts: o = cloth.mesh(n, q['V'], q['F']); o.data.materials.append(mt('goggle' if q['cell'] == 'd' else 'pack'))
print('faces', sum(len(x[2]) for x in L), len(K.parts))
for i, (a, d, h, lk, fov, w, hh) in enumerate([(25, 5, 1.2, (0, .95, 0), 23, 560, 900), (155, 5, 1.2, (0, .95, 0), 23, 560, 900), (30, 1.8, 1.65, (0, 1.6, 0), 22, 900, 900)]): (os.environ.get('EX') and i < 2) or view.shot(cam, f'{pre}{i}.jpg', a, d, h, lk, fov, w, hh)
print('done', time.time() - t0)
