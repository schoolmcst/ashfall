# Stage 2: clothes. The MakeHuman 'tights' helper surface (it fits the body from neck to wrists to ankles) is cut into a
# shirt and trousers, made a size too big, and dropped on the body with Blender's cloth solver, so the folds are real ones.
import bpy, bmesh, numpy as np, human
from mathutils import Vector
def g2b(P): P = np.asarray(P); return np.stack([P[..., 0], -P[..., 2], P[..., 1]], -1)
def b2g(P): P = np.asarray(P); return np.stack([P[..., 0], P[..., 2], -P[..., 1]], -1)
def mesh(name, V, F, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(g2b(V).tolist(), [], F); me.validate(); 
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def verts(o): n = len(o.data.vertices); a = np.zeros(n * 3); o.data.vertices.foreach_get('co', a); return b2g(a.reshape(-1, 3))
def setverts(o, P): o.data.vertices.foreach_set('co', g2b(P).ravel()); o.data.update()
def activate(o): 
    for q in bpy.context.selected_objects: q.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
def apply(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); old = o.data; o.data = me; bpy.data.meshes.remove(old)
def submesh(B, group, keep):
    """faces of a group whose centre passes keep(c); returns V, F, source ids"""
    F = [[a for a, _ in f] for f in B['groups'][group]]; F = [f for f in F if keep(B['V'][f].mean(0), B['W'][f].mean(0))]
    ids = sorted({a for f in F for a in f}); m = {a: i for i, a in enumerate(ids)}; return B['V'][ids], [[m[a] for a in f] for f in F], ids
def normals(o):
    n = len(o.data.vertices); a = np.zeros(n * 3); o.data.vertices.foreach_get('normal', a); return b2g(a.reshape(-1, 3))
def garment(B, name, keep, loose, pin, sub=2, shrink=-0.08, frames=45, bend=0.4, seed=1):
    V, F, ids = submesh(B, 'helper-tights', keep); o = mesh(name, V, F)
    N = normals(o); setverts(o, V + N * loose(V)[:, None])
    m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = sub; apply(o)
    V = verts(o); rs = np.random.RandomState(seed); setverts(o, V + normals(o) * (rs.rand(len(V))[:, None] * 0.0015))
    vg = o.vertex_groups.new(name='pin'); w = pin(V)
    for i, x in enumerate(w):
        if x > 0.01: vg.add([i], float(x), 'REPLACE')
    c = o.modifiers.new('c', 'CLOTH'); s = c.settings; s.quality = 6; s.mass = 0.25; s.vertex_group_mass = 'pin'; s.shrink_min = shrink
    s.tension_stiffness = s.compression_stiffness = 12; s.shear_stiffness = 6; s.bending_stiffness = bend; s.air_damping = 2; s.tension_damping = s.compression_damping = 8
    c.collision_settings.distance_min = 0.004; c.collision_settings.collision_quality = 2; c.collision_settings.use_self_collision = False
    c.point_cache.frame_start = 1; c.point_cache.frame_end = frames
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    apply(o); sc.frame_set(1); return o
def collider(B):
    o = mesh('bodycol', B['V'], [[a for a, _ in f] for f in B['groups']['body']]); m = o.modifiers.new('k', 'COLLISION'); o.collision.thickness_outer = 0.004; o.collision.cloth_friction = 12; return o
