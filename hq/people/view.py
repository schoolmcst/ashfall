# quick Cycles pictures of meshes: shots(objs, out, views, size)
import bpy, math
from mathutils import Vector
def setup(samples=12):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 2
    sc.render.threads_mode = 'FIXED'; sc.render.threads = 4; sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .6, .7, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
    for (e, r) in ((3.2, (50, 0, 35)), (1.2, (60, 0, -120))):
        l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.angle = .05; o = bpy.data.objects.new('s', l); o.rotation_euler = [math.radians(a) for a in r]; sc.collection.objects.link(o)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; return c
def shot(cam, path, ang, dist, h, look, fov, w, hh):
    sc = bpy.context.scene; cam.data.angle = math.radians(fov); a = math.radians(ang)
    # blender z up: game (x,y,z) -> (x,-z,y)
    p = Vector((math.sin(a) * dist + look[0], -(math.cos(a) * dist + look[2]), h)); t = Vector((look[0], -look[2], look[1])); cam.location = p; cam.rotation_euler = (t - p).to_track_quat('-Z', 'Y').to_euler()
    sc.render.resolution_x = w; sc.render.resolution_y = hh; sc.render.filepath = path; sc.render.image_settings.file_format = 'JPEG'; bpy.ops.render.render(write_still=True)
