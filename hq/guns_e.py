# ASHFALL HQ guns, batch E: Glock 18, Colt Python, Desert Eagle, M32 MGL, RPG-7
import os, math, json
ONLY = ['_none_']
exec(open(os.path.join(os.path.expanduser('~'), 'Documents', 'ashfall', 'hq', 'guns_a.py')).read(), globals())
def python357():
    # 1.2.208: Colt Python measured from File:Colt_Python1.JPG (4 in, 240 mm across, read off a hand grid: z = -0.17 + (1139 - x) / 4240 at 0.8
    # scale); the barrel is the 6 in one (+50.8 mm), so the muzzle is at -0.221. Bore y 0.0375.
    g = Gun('magnum'); g.mark_ok = {'steel', 'metal'}
    MZ = -0.2208; BY = 0.0375
    # frame: top strap, cylinder window, recoil shield, grip frame (inside the wood)
    fr = g.prof('steel', fillet([(-0.0146, 0.0451), (-0.0905, 0.0451), (-0.0905, 0.015), (-0.0877, -0.011), (-0.0122, -0.011), (0.0, -0.012), (0.02, -0.002),
                                 (0.0279, 0.015), (0.0184, 0.0185), (0.0043, 0.0291), (-0.006, 0.038)], [0.002, 0.002, 0.004, 0.004, 0.003, 0.003, 0.004, 0.006, 0.008, 0.006, 0.004], 3),
                0.0255, bevel=0.002, segs=3)
    def frcut(g):
        g.prof('poly', fillet([(-0.0275, 0.0433), (-0.0707, 0.0433), (-0.0707, 0.002), (-0.0275, 0.002)], 0.004, 3), 0.06)                      # cylinder window
        g.box('poly', (0.006, 0.007, 0.06), (0, 0.0451, -0.045), 0)                                                                       # sight groove in the top strap
        for sx in (-1, 1): g.box('poly', (0.006, 0.006, 0.09), (sx * 0.0128, 0.0451, -0.055), 0, rz=0.785)                           # rounded top strap
    g.slots(fr, frcut)
    g.lathe('steel', [(-0.0238, 0.0155), (-0.0248, 0.0192), (-0.0275, 0.0196)], y=0.0215, seg=48)                                       # recoil shield disc
    g.prof('steel', fillet([(-0.025, 0.038), (-0.0275, 0.038), (-0.0275, 0.006), (-0.025, 0.006)], 0.001, 2), 0.03, bevel=0.0008)        # recoil shield face
    # barrel (6 in), vent rib with 3 windows, full-length ejector shroud
    b = g.lathe('steel', [(-0.0905, 0.0108), (-0.094, 0.0098), (MZ + 0.001, 0.0095), (MZ, 0.0088)], y=BY, seg=32)
    g.bore(b, MZ, 0.0046, 0.04, y=BY)
    rib = g.prof('steel', fillet([(-0.088, 0.0451), (-0.092, 0.0522), (MZ + 0.002, 0.0522), (MZ, 0.0505), (MZ, 0.044), (-0.088, 0.044)], 0.0012, 2), 0.0095, bevel=0.0008)
    g.slots(rib, lambda g: [g.box('poly', (0.03, 0.0034, 0.027), (0, 0.048, c), 0.0012) for c in (-0.117, -0.152, -0.187)])
    g.prof('steel', fillet([(-0.09, 0.034), (MZ, 0.034), (MZ, 0.0185), (MZ + 0.004, 0.0161), (-0.088, 0.0161), (-0.0905, 0.018)], [0.001, 0.001, 0.003, 0.003, 0.002, 0.002], 3), 0.0165, bevel=0.0018)
    # hammer with checkered spur, trigger, guard
    hm = g.prof('steel', fillet([(0.0173, 0.0437), (0.014, 0.0453), (0.006, 0.0446), (-0.002, 0.0408), (-0.0075, 0.033), (-0.004, 0.0275), (0.0005, 0.0335),
                                 (0.0065, 0.0398), (0.0135, 0.0418)], [0.0012, 0.002, 0.003, 0.003, 0.002, 0.002, 0.003, 0.003, 0.002], 3), 0.0062, bevel=0.0007)
    if HQ2: g.slots(hm, lambda g: [g.box('poly', (0.01, 0.0006, 0.0012), (0, 0.0448 - abs(i - 2) * 0.0003, 0.0065 + i * 0.0022), 0, rx=-0.2) for i in range(5)])
    g.prof('steel', fillet([(-0.033, -0.011), (-0.0287, -0.02), (-0.031, -0.031), (-0.0452, -0.0393), (-0.0405, -0.0334), (-0.037, -0.0215), (-0.0393, -0.011)], 0.0015, 2), 0.0075, bevel=0.0007)
    ell = lambda cz, cy, rz, ry, n=40: [(cz + math.cos(a / n * math.tau) * rz, cy + math.sin(a / n * math.tau) * ry) for a in range(n)]
    gd = g.prof('steel', fillet([(-0.0085, -0.0075), (-0.0118, -0.024), (-0.019, -0.038), (-0.03, -0.044), (-0.0465, -0.044), (-0.0575, -0.038), (-0.0645, -0.026), (-0.069, -0.0155), (-0.078, -0.0075)], [0, 0.012, 0.01, 0.01, 0.01, 0.01, 0.012, 0.008, 0], 5), 0.0085, bevel=0.0013, segs=2)   # both ends run into the frame
    g.slots(gd, lambda g: g.prof('poly', ell(-0.0382, -0.0263, 0.0212, 0.0142), 0.03))
    # side plate screws, cylinder latch, crane line
    for z, y in ((-0.0051, 0.0055), (-0.0122, -0.002), (-0.037, -0.0027)):
        for sx in (-1, 1):
            s = g.xcyl('steel', 0.0024, 0.0015, (sx * 0.0128, y, z), 16)
            if HQ2: g.slots(s, lambda g, z=z, y=y, sx=sx: g.box('poly', (0.002, 0.0005, 0.004), (sx * 0.0135, y, z), 0))
    g.prof('steel', fillet([(-0.016, 0.024), (-0.024, 0.024), (-0.024, 0.017), (-0.016, 0.017)], 0.0015, 2), 0.004, x=-0.0137, bevel=0.0006)   # latch
    for i in range(4): g.box('steel', (0.001, 0.0062, 0.0008), (-0.016, 0.0205, -0.0175 - i * 0.0018), 0)
    # wood target grips: round loft fitted to the traced outline, checkered, gold medallion + screw
    gripo = [(0.0302, 0.015), (0.02, 0.018), (0.009, 0.0168), (-0.002, 0.005), (-0.0051, -0.011), (-0.0087, -0.0216), (-0.006, -0.03), (0.0043, -0.0346),
             (0.0114, -0.0534), (0.0137, -0.0817), (0.0149, -0.0865), (0.0703, -0.0865), (0.0692, -0.0853), (0.0609, -0.0511), (0.0515, -0.0251), (0.0409, -0.0016)]
    grip_trace(g, 'wood', gripo, (0.017, 0.015), 14, 0.1, lambda u: 0.031 + 0.004 * min(1, u / 0.03) - 0.002 * max(0, (u - 0.08) / 0.026), 0.015,
               checker=(0.03, 0.09, 0.0042, 0.0005), sm=0.006)
    for sx in (-1, 1):
        g.xcyl('steel', 0.0055, 0.0015, (sx * 0.0178, -0.0122, 0.0208), 24)
        g.xcyl('steel', 0.0022, 0.0012, (sx * 0.0186, -0.0405, 0.0373), 14)
    # cylinder (swings out on the crane to the left)
    PV = (-0.009, -0.004); g.use('cyl', (PV[0], PV[1], -0.049))
    CY = 0.0215; R = 0.0195; z0, z1 = -0.0283, -0.0699
    cy = g.lathe('steel', [(z0, R - 0.001), (z0 - 0.001, R), (z1 + 0.003, R), (z1 + 0.0005, R - 0.0025), (z1, R - 0.004)], y=CY, seg=48)
    def cyc(g):
        for k in range(6):
            a = k / 6 * math.tau + math.pi / 2
            cx, cyy = math.cos(a) * 0.016, CY + math.sin(a) * 0.016
            g.lathe('poly', [(z0 + 0.002, 0.0048), (z1 - 0.002, 0.0048)], x=cx, y=cyy, seg=20)                                          # chambers
            fa = a + math.pi / 6; fx, fy = math.cos(fa) * 0.0215, CY + math.sin(fa) * 0.0215
            g.box('poly', (0.0065, 0.0065, 0.026), (fx, fy, (z0 + z1) / 2 - 0.004), 0.0028, rz=fa)                                      # flutes
            sa = a; g.box('poly', (0.003, 0.004, 0.006), (math.cos(sa) * R, CY + math.sin(sa) * R, z0 - 0.009), 0, rz=sa)               # stop notches
    if HQ2: g.slots(cy, cyc)
    for k in range(6):   # case heads in the chambers (brass at the back)
        a = k / 6 * math.tau + math.pi / 2
        g.lathe('brass', [(z0 - 0.0003, 0.0047), (z0 - 0.0012, 0.0047), (z0 - 0.0012, 0.004)], x=math.cos(a) * 0.016, y=CY + math.sin(a) * 0.016, seg=16)
        g.lathe('metal', [(z1 + 0.006, 0.0046), (z1 + 0.0015, 0.0036), (z1 + 0.0006, 0.002)], x=math.cos(a) * 0.016, y=CY + math.sin(a) * 0.016, seg=12)   # bullets
    g.lathe('steel', [(z1 + 0.0005, 0.0048), (z1 - 0.004, 0.0048), (z1 - 0.0045, 0.004)], y=CY, seg=16)                                 # ejector rod collar
    g.lathe('steel', [(z1 - 0.003, 0.0026), (-0.146, 0.0026), (-0.147, 0.0033), (-0.1545, 0.0033), (-0.155, 0.0026)], y=CY, seg=16)          # ejector rod with its knurled tip (inside the shroud when closed)
    # 1.2.222 crane: a yoke from the hinge at the bottom left of the frame up to the cylinder's axle; it swings out with the cylinder
    g.use('crane', (PV[0], PV[1], -0.049))
    L = math.hypot(PV[0], CY - PV[1])
    g.box('steel', (0.0085, L, 0.0075), (PV[0] / 2, (CY + PV[1]) / 2, -0.0757), 0.0012, rz=math.atan2(-PV[0], CY - PV[1]) * -1)
    g.lathe('steel', [(-0.0719, 0.0062), (-0.0722, 0.0066), (-0.0792, 0.0066), (-0.0795, 0.0062)], y=CY, seg=24)                             # eye round the axle
    g.lathe('steel', [(-0.0715, 0.0044), (-0.0718, 0.0048), (-0.0885, 0.0048), (-0.0888, 0.0044)], x=PV[0], y=PV[1], seg=20)                # hinge pin
    g.use('irons', None)
    rs = g.prof('steel', fillet([(-0.0146, 0.0451), (-0.0222, 0.0451), (-0.0216, 0.0555), (-0.0158, 0.0555)], 0.0006, 2), 0.012, bevel=0.0004)
    if HQ2: g.slots(rs, lambda g: g.box('poly', (0.003, 0.006, 0.03), (0, 0.0558, -0.019), 0))
    g.prof('steel', fillet([(-0.0146, 0.0451), (-0.043, 0.0451), (-0.04, 0.0478), (-0.0222, 0.0485)], 0.001, 2), 0.009, bevel=0.0005)        # rear sight base
    g.prof('steel', fillet([(MZ + 0.0045, 0.0522), (MZ + 0.024, 0.0522), (MZ + 0.0085, 0.0562), (MZ + 0.0045, 0.0562)], 0.0006, 2), 0.0034, bevel=0.0003)   # ramp front sight
    g.box('rubber', (0.0036, 0.0028, 0.0012), (0, 0.0545, MZ + 0.006), 0)                                                                  # red insert
    g.use('body')
    g.anch = dict(hand_r=[0, -0.042, 0.034], len=-MZ, muzzleY=BY, sightY=0.0562, railY=0.0522, opticZ=-0.06, adsZ=-0.28, barrelR=0.0095, underY=0.0161,
                  underZ=-0.16, laser=[0, 0.01, -0.17], pistol=1, revolver=1)
    return g.save()

def deagle():
    # 1.2.208: Desert Eagle Mark XIX .50 AE, 6 in, from its specs (273 x 159 x 32 mm, barrel 152 mm) and File:Desert_Eagle_Chrome_(cropped).JPG for
    # the shapes: fixed polygonal barrel with a triangular top + rail, short wide slide with angled serrations, ambi safety, wraparound rubber grip.
    g = Gun('deadeye'); g.mark_ok = {'steel', 'metal'}
    MZ = -0.19; BY = 0.034
    # frame: dust cover under the barrel, trigger guard, beavertail tang
    fr = g.prof('steel', fillet([(0.064, 0.019), (0.075, 0.02), (0.078, 0.015), (0.069, 0.006), (0.056, -0.004), (0.05, -0.014), (0.004, -0.014), (0.0, -0.01),
                                 (-0.004, -0.03), (-0.012, -0.0365), (-0.05, -0.0365), (-0.059, -0.029), (-0.062, -0.012), (-0.068, -0.002), (-0.124, -0.002),
                                 (-0.132, 0.008), (-0.132, 0.019)],
                                [0.002, 0.002, 0.002, 0.004, 0.004, 0.002, 0.002, 0.003, 0.004, 0.006, 0.007, 0.005, 0.004, 0.004, 0.003, 0.003, 0.001], 3), 0.03, bevel=0.002, segs=3)
    def frc(g):
        g.prof('poly', fillet([(-0.006, -0.0035), (-0.009, -0.026), (-0.015, -0.031), (-0.047, -0.031), (-0.0545, -0.025), (-0.0565, -0.0035)], [0.002, 0.004, 0.005, 0.006, 0.004, 0.002], 3), 0.06)
        g.box('poly', (0.034, 0.003, 0.05), (0, 0.003, -0.1), 0)                                     # frame rail groove
    g.slots(fr, frc)
    g.prof('steel', fillet([(-0.026, -0.0035), (-0.031, -0.011), (-0.0335, -0.02), (-0.031, -0.0265), (-0.0285, -0.025), (-0.0295, -0.017), (-0.0245, -0.0035)], 0.0012, 2), 0.0065, bevel=0.0007)  # trigger
    for z, y in ((-0.006, 0.008), (0.024, 0.006), (0.046, 0.01)):
        for sx in (-1, 1): g.xcyl('steel', 0.0025, 0.0012, (sx * 0.0153, y, z), 16)
    g.prof('steel', fillet([(0.012, 0.012), (-0.022, 0.012), (-0.026, 0.006), (-0.008, 0.006)], 0.0015, 2), 0.003, x=-0.0163, bevel=0.0005)        # slide stop
    g.prof('steel', fillet([(0.009, -0.009), (0.002, -0.009), (0.002, -0.019), (0.009, -0.019)], 0.0015, 2), 0.004, x=-0.0148, bevel=0.0006)       # mag release
    # wraparound rubber grip, round, stippled side panels
    gripo = [(-0.002, -0.004), (0.052, -0.004), (0.056, -0.012), (0.067, -0.04), (0.077, -0.072), (0.078, -0.08), (0.075, -0.082), (0.027, -0.082),
             (0.023, -0.075), (0.013, -0.042), (0.004, -0.02), (0.0, -0.01)]
    grip_trace(g, 'rubber', gripo, (0.025, -0.004), 20, 0.083, lambda u: 0.0335 + 0.002 * min(1, u / 0.02) - 0.001 * max(0, (u - 0.06) / 0.023), -0.004,
               checker=(0.012, 0.074, 0.0032, 0.0006), cavity=0.012)
    # barrel: polygonal block with a triangular top, the integral rail, round chamber end showing in front of the slide
    sec = [(-0.015, 0.016), (0.015, 0.016), (0.015, 0.046), (0.0068, 0.0605), (-0.0068, 0.0605), (-0.015, 0.046)]
    bb = g.prism('steel', sec, MZ, -0.075, 0.0012)
    def bbc(g):
        g.box('poly', (0.03, 0.004, 0.012), (0, 0.014, MZ + 0.005), 0)                                       # muzzle lower relief
    g.slots(bb, bbc)
    g.bore(bb, MZ, 0.0065, 0.05, y=BY)
    g.lathe('steel', [(-0.075, 0.0128), (-0.044, 0.0128)], y=0.042, seg=40)                                     # chamber end
    g.prism('steel', [(-0.015, 0.016), (0.015, 0.016), (0.015, 0.032), (-0.015, 0.032)], -0.076, -0.044, 0.0008)
    g.rail(-0.08, MZ + 0.012, 0.0605, w=0.012, m='steel')
    # slide (moves)
    g.use('slide', (0, 0, 0))
    ss = [(-0.016, 0.018), (0.016, 0.018), (0.016, 0.048), (0.0085, 0.062), (-0.0085, 0.062), (-0.016, 0.048)]
    sl = g.prism('steel', ss, -0.046, 0.064, 0.0015)
    def slc(g):
        for i in range(9):
            for sx in (-1, 1): g.box('poly', (0.003, 0.03, 0.0024), (sx * 0.0163, 0.034, 0.024 + i * 0.0045), 0, rx=-0.32, ry=sx * 0.2)
        g.box('poly', (0.012, 0.016, 0.036), (0.009, 0.057, -0.018), 0)                                    # ejection port (right top)
        g.lathe('poly', [(-0.05, 0.0132), (-0.04, 0.0132)], y=0.042, seg=40)                                 # front cut round the chamber end
        g.box('poly', (0.012, 0.01, 0.006), (0, 0.062, 0.05), 0)                                            # rear sight dovetail
    g.slots(sl, slc)
    g.box('steel', (0.012, 0.012, 0.034), (0.004, 0.051, -0.018), 0.0006)                                   # chamber in the port
    g.box('steel', (0.0016, 0.004, 0.016), (0.0168, 0.05, -0.004), 0.0003)                                  # extractor
    for sx in (-1, 1):   # ambidextrous safety / decocker
        g.prof('steel', fillet([(0.05, 0.056), (0.036, 0.058), (0.03, 0.052), (0.044, 0.048), (0.052, 0.05)], 0.0015, 2), 0.003, x=sx * 0.0176, bevel=0.0005)
        g.xcyl('steel', 0.004, 0.0025, (sx * 0.0172, 0.052, 0.048), 18)
    # hammer
    g.use('body')
    hm = g.prof('steel', fillet([(0.064, 0.03), (0.068, 0.044), (0.074, 0.05), (0.078, 0.047), (0.072, 0.04), (0.07, 0.03)], 0.0015, 2), 0.008, bevel=0.0007)
    g.slots(hm, lambda g: g.xcyl('poly', 0.0022, 0.02, (0, 0.042, 0.069), 14))
    g.use('irons', None)
    rs = g.prof('steel', fillet([(0.056, 0.062), (0.044, 0.062), (0.045, 0.0725), (0.055, 0.0725)], 0.0006, 2), 0.016, bevel=0.0004)
    if HQ2: g.slots(rs, lambda g: g.box('poly', (0.0035, 0.006, 0.03), (0, 0.0728, 0.05), 0))
    g.prof('steel', fillet([(MZ + 0.004, 0.069), (MZ + 0.012, 0.069), (MZ + 0.011, 0.0725), (MZ + 0.005, 0.0725)], 0.0004, 2), 0.0035, bevel=0.0003)
    g.prof('steel', [(MZ + 0.002, 0.0605), (MZ + 0.013, 0.0605), (MZ + 0.013, 0.069), (MZ + 0.002, 0.069)], 0.01, bevel=0.0005)          # front sight base on the rail
    g.box('rubber', (0.0024, 0.0018, 0.0012), (0, 0.0712, MZ + 0.0055), 0)
    # magazine: body inside the grip, steel base plate, top round
    g.use('mag', (0, -0.082, 0.05))
    g.prof('steel', [(0.006, -0.006), (0.044, -0.006), (0.066, -0.082), (0.03, -0.082)], 0.023, bevel=0.0012)
    g.prof('steel', fillet([(0.08, -0.0785), (0.024, -0.0785), (0.026, -0.0875), (0.083, -0.0875)], 0.0015, 2), 0.034, bevel=0.0018)
    g.lathe('brass', [(0.04, 0.0063), (0.017, 0.006), (0.015, 0.0057)], y=-0.0, seg=16)
    g.lathe('metal', [(0.015, 0.0057), (0.006, 0.0048), (0.003, 0.0015)], y=-0.0, seg=16)
    g.use('body')
    g.anch = dict(hand_r=[0, -0.04, 0.045], len=-MZ, muzzleY=BY, sightY=0.0725, railY=0.069, opticZ=-0.12, adsZ=-0.28, barrelR=0.012, underY=-0.002, underZ=-0.1,
                  laser=[0, -0.008, -0.11], pistol=1, magDir=[0, -1, 0.36], magReach=0.05)
    return g.save()

def m32():
    """Milkor M32A1 from published sizes (812 mm stock out, 300 mm barrel, six 40 mm chambers).
    Rear frame with the grip and trigger behind the cylinder, top strap + rail over the cylinder, front frame plate with
    the hinge, fluted six-shot cylinder (part 'cyl') with rounds in the chambers, rifled barrel inside a quad-rail
    handguard, vertical foregrip, flip-up sights, collapsing stock on a tube with a rubber pad."""
    g = Gun('thumper'); O = 'od'; YB = 0.026; YC = -0.012
    # rear frame (grip housing), top strap over the cylinder, front frame plate
    g.prof(O, fillet([(0.075, 0.052), (0.0, 0.052), (-0.004, 0.044), (-0.004, -0.04), (0.012, -0.044), (0.075, -0.03)], 0.004, 3), 0.05, bevel=0.003, segs=3)
    g.prof(O, fillet([(0.0, 0.062), (-0.16, 0.062), (-0.16, 0.05), (0.0, 0.05)], 0.003, 2), 0.04, bevel=0.002)
    ff = g.prof(O, fillet([(-0.132, 0.062), (-0.158, 0.062), (-0.158, YC - 0.03), (-0.145, YC - 0.07), (-0.132, YC - 0.06)], 0.006, 3), 0.06, bevel=0.003, segs=3)
    if HQ2: g.slots(ff, lambda g: [g.xcyl('poly', 0.008, 0.07, (0, YC + 0.004, -0.145), 16)])
    g.rail(0.07, -0.16, 0.062, m='metal')
    g.xcyl('steel', 0.0055, 0.066, (0, YC - 0.064, -0.145), 16)                                          # hinge pin
    g.lathe('steel', [(0.004, 0.008), (-0.136, 0.008)], y=YC, seg=16)                                     # cylinder axle
    for sx in (-1, 1):
        for z, y in ((0.05, 0.03), (0.05, -0.02), (-0.145, 0.04)): g.screw(sx * (0.025 if z > 0 else 0.03), y, z, 0.0026)
    # barrel inside the quad-rail handguard, muzzle ring, foregrip
    g.lathe('metal', [(-0.158, 0.026), (-0.43, 0.026), (-0.432, 0.028), (-0.44, 0.028), (-0.442, 0.024)], y=YB, seg=28)
    hg = [(-0.027, -0.027), (0.027, -0.027), (0.033, -0.021), (0.033, 0.021), (0.027, 0.027), (-0.027, 0.027), (-0.033, 0.021), (-0.033, -0.021)]
    h = g.prism('metal', hg, -0.39, -0.165, 0.0015, y=YB)
    if HQ2:
        g.slots(h, lambda g: [g.xcyl('poly', 0.006, 0.08, (0, YB - 0.012, -0.19 - i * 0.026), 16) for i in range(7)])
    g.rail(-0.17, -0.385, YB + 0.027, m='metal')
    g.rail(-0.18, -0.38, YB, m='metal', x=0.033, side=1); g.rail(-0.18, -0.38, YB, m='metal', x=-0.033, side=-1)
    g.rail(-0.18, -0.38, YB - 0.027, m='metal', side=2)
    g.prof('poly', fillet([(-0.29, YB - 0.036), (-0.322, YB - 0.036), (-0.326, YB - 0.13), (-0.292, YB - 0.134)], 0.008, 3), 0.03, bevel=0.004, segs=3)
    for k in range(6): g.box('poly', (0.0315, 0.003, 0.03), (0, YB - 0.05 - k * 0.013, -0.308 - k * 0.0004), 0.0008)
    # trigger guard + trigger behind the cylinder, grip, safety
    tg = g.prof(O, fillet([(0.034, -0.04), (0.034, -0.068), (-0.004, -0.07), (-0.004, -0.04)], 0.005, 3), 0.014, bevel=0.0012)
    if HQ2: g.slots(tg, lambda g: g.prof('poly', fillet([(0.028, -0.043), (0.028, -0.062), (0.002, -0.063), (0.002, -0.043)], 0.004, 3), 0.03))
    g.prof('steel', fillet([(0.012, -0.042), (0.016, -0.058), (0.022, -0.06), (0.018, -0.044)], 0.0012, 2), 0.005, bevel=0.0004)
    grip_loft(g, 'poly', (0.0305, -0.0385), 16, 0.096, lambda u: 0.046 + bump(u, 0.055, 0.02, 0.002),
              lambda u: bump(u, 0.025, 0.009, 0.0026) - bump(u, 0.046, 0.008, 0.0036) + bump(u, 0.068, 0.01, 0.002), lambda u: 0.031, under((0.012, -0.0425), (0.075, -0.0285)), checker=(0.018, 0.088, 0.0036, 0.0008), cavity=0.01, up=0.016, flare=(0.022, 0.009, 0.0, 0.0))
    g.xcyl('steel', 0.005, 0.054, (0, 0.0, 0.06), 16)
    # collapsing stock: tube, stock body with its lock lever, rubber pad
    g.tube('metal', 0.0145, 0.075, 0.27, y=0.01, seg=20)
    st = g.prof('poly', fillet([(0.17, 0.034), (0.318, 0.038), (0.32, -0.082), (0.3, -0.086), (0.235, -0.04), (0.17, -0.024)], 0.005, 3), 0.034, bevel=0.003, segs=3)
    if HQ2: g.slots(st, lambda g: g.prof('poly', fillet([(0.22, -0.018), (0.29, -0.012), (0.292, -0.05), (0.26, -0.036)], 0.004, 3), 0.05))
    g.prof('rubber', fillet([(0.316, 0.04), (0.332, 0.04), (0.334, -0.09), (0.318, -0.09)], 0.004, 2), 0.038, bevel=0.003)
    g.box('steel', (0.012, 0.006, 0.022), (0, -0.026, 0.2), 0.0008)
    buis(g, 0.04, -0.37, 0.0714, fy=YB + 0.027 + 0.0094)
    # six-shot cylinder: fluted body, chamber mouths with 40 mm rounds, ratchet at the back
    g.use('cyl', (0, YC, -0.03))
    cy = g.lathe(O, [(0.0, 0.058), (-0.002, 0.062), (-0.128, 0.062), (-0.13, 0.058)], y=YC, seg=36)
    if HQ2:
        def cc(g):
            for k in range(6):
                a = k / 6 * math.tau + math.pi / 6
                g.tube('poly', 0.008, 0.006, -0.11, x=math.cos(a) * 0.066, y=YC + math.sin(a) * 0.066, seg=16)
                b2 = a + math.pi / 6; g.tube('poly', 0.0205, -0.12, -0.134, x=math.cos(b2) * 0.038, y=YC + math.sin(b2) * 0.038, seg=22)
        g.slots(cy, cc)
    for k in range(6):
        a = k / 6 * math.tau + math.pi / 3; x, y = math.cos(a) * 0.038, YC + math.sin(a) * 0.038
        g.lathe('brass', [(-0.112, 0.019), (-0.126, 0.0185), (-0.128, 0.014), (-0.129, 0.0)], x=x, y=y, seg=18)
    g.lathe('steel', [(0.004, 0.03), (0.0, 0.03)], y=YC, seg=24)
    g.use('body')
    g.mark_ok = {'metal', 'od'}
    g.anch = dict(hand_r=[0, -0.078, 0.064], hand_l=[0, YB - 0.08, -0.31], len=0.442, muzzleY=YB, sightY=0.0714 + 0.034, railY=0.0714, opticZ=-0.06, adsZ=-0.3, barrelR=0.028, cylSpin=1, stockZ=0.075, stockY=0.01, magReach=0.25)
    return g.save()
def rpg7():
    """RPG-7V from File:RPG-7_detached.jpg (Commons) + published sizes: 950 mm tube, 40 mm bore, 85 mm PG-7V warhead.
    Trigger grip under the sight bracket, rear grip, wooden heat guard with its bands, venturi bell well behind the
    shoulder, left-side sight bracket with a rail, folding front post + rear leaf on the left, sling swivels, rocket part."""
    g = Gun('hellfire'); Y0 = 0.04; MZ = -0.16
    g.lathe('metal', [(MZ, 0.0215), (MZ, 0.027), (MZ + 0.012, 0.027), (MZ + 0.014, 0.0245), (0.17, 0.0245)], y=Y0, seg=32)
    g.lathe('wood', [(0.172, 0.0305), (0.24, 0.037), (0.38, 0.0405), (0.5, 0.037), (0.568, 0.032)], y=Y0, seg=36)
    for z in (0.17, 0.44, 0.568): g.lathe('steel', [(z + 0.006, 0.039 if z == 0.44 else 0.0335), (z - 0.006, 0.039 if z == 0.44 else 0.0335)], y=Y0, seg=32)
    g.lathe('metal', [(0.568, 0.028), (0.612, 0.028), (0.79, 0.058), (0.794, 0.064), (0.797, 0.06), (0.792, 0.052), (0.64, 0.02)], y=Y0, seg=36)   # venturi bell
    # left-side sight bracket with its holes + rail, trigger housing, grips
    br = g.prof('metal', fillet([(0.06, Y0 + 0.004), (0.215, Y0 + 0.004), (0.215, Y0 + 0.03), (0.06, Y0 + 0.03)], 0.004, 2), 0.006, x=-0.028, bevel=0.0012)
    if HQ2: g.slots(br, lambda g: [g.prof('poly', fillet([(0.08 + k * 0.045, Y0 + 0.011), (0.112 + k * 0.045, Y0 + 0.011), (0.112 + k * 0.045, Y0 + 0.022), (0.08 + k * 0.045, Y0 + 0.022)], 0.004, 2), 0.02, x=-0.028) for k in range(3)])
    g.rail(0.205, 0.07, Y0 + 0.02, m='metal', x=-0.031, side=-1)
    for z in (0.065, 0.21): g.lathe('steel', [(z + 0.005, 0.027), (z - 0.005, 0.027)], y=Y0, seg=28)
    g.prof('grey', fillet([(0.012, Y0 - 0.022), (0.105, Y0 - 0.022), (0.105, Y0 - 0.04), (0.08, Y0 - 0.048), (0.012, Y0 - 0.048)], 0.004, 2), 0.026, bevel=0.002)
    tg = g.prof('steel', fillet([(0.044, Y0 - 0.046), (0.044, Y0 - 0.07), (0.01, Y0 - 0.072), (0.006, Y0 - 0.046)], 0.005, 3), 0.01, bevel=0.0012)
    if HQ2: g.slots(tg, lambda g: g.prof('poly', fillet([(0.04, Y0 - 0.048), (0.04, Y0 - 0.065), (0.014, Y0 - 0.066), (0.012, Y0 - 0.048)], 0.004, 3), 0.03))
    g.prof('steel', fillet([(0.026, Y0 - 0.046), (0.03, Y0 - 0.062), (0.036, Y0 - 0.064), (0.032, Y0 - 0.048)], 0.0012, 2), 0.005, bevel=0.0004)
    g.ycyl('steel', 0.004, 0.012, (0.0, Y0 - 0.036, 0.09))                                               # hammer cocking stud
    grip_loft(g, 'wood', (0.046, Y0 - 0.046), 12, 0.09, lambda u: 0.038, lambda u: bump(u, 0.03, 0.01, 0.002) - bump(u, 0.05, 0.009, 0.0025), lambda u: 0.027, Y0 - 0.046, checker=(0.012, 0.08, 0.0036, 0.0007))
    g.prof('steel', fillet([(0.13, Y0 - 0.022), (0.17, Y0 - 0.022), (0.17, Y0 - 0.034), (0.13, Y0 - 0.034)], 0.003, 2), 0.02, bevel=0.0012)
    grip_loft(g, 'wood', (0.132, Y0 - 0.032), 6, 0.092, lambda u: 0.036, lambda u: bump(u, 0.035, 0.012, 0.0015), lambda u: 0.026, Y0 - 0.032)
    for z in (-0.09, 0.5):   # sling swivels
        yb = Y0 - 0.044 - (0.012 if z > 0 else 0); rb = 0.0245 if z < 0 else 0.0371
        sw = g.prof('steel', fillet([(z - 0.008, Y0 - 0.024), (z + 0.008, Y0 - 0.024), (z + 0.008, yb), (z - 0.008, yb)], 0.004, 3), 0.004, bevel=0.0008)
        if HQ2: g.slots(sw, lambda g: g.prof('poly', fillet([(z - 0.0045, yb + 0.003), (z + 0.0045, yb + 0.003), (z + 0.0045, yb + 0.012), (z - 0.0045, yb + 0.012)], 0.003, 3), 0.01))   # sling slot
        g.lathe('steel', [(z + 0.007, rb + 0.0015), (z - 0.007, rb + 0.0015)], y=Y0, seg=32)                 # clamp band round the tube
    # irons: folding front post and the rear leaf on the left of the tube
    g.use('irons')
    g.prof('metal', fillet([(-0.1, Y0 + 0.012), (-0.12, Y0 + 0.012), (-0.118, Y0 + 0.024), (-0.102, Y0 + 0.024)], 0.002, 2), 0.01, x=-0.022, bevel=0.0008)
    g.prof('metal', [(-0.108, Y0 + 0.024), (-0.114, Y0 + 0.024), (-0.113, Y0 + 0.05), (-0.109, Y0 + 0.05)], 0.003, x=-0.022, bevel=0.0004)
    g.prof('metal', fillet([(0.105, Y0 + 0.028), (0.135, Y0 + 0.028), (0.133, Y0 + 0.042), (0.107, Y0 + 0.042)], 0.002, 2), 0.012, x=-0.022, bevel=0.0008)
    for sx in (-0.0275, -0.0165): g.prof('metal', [(0.112, Y0 + 0.04), (0.126, Y0 + 0.04), (0.125, Y0 + 0.053), (0.113, Y0 + 0.053)], 0.0028, x=sx, bevel=0.0004)
    g.use('body')
    # PG-7V rocket: neck, warhead body with its band, ogive, piezo fuze spike
    g.use('rocket', (0, 0, 0))
    g.lathe('od', [(MZ + 0.04, 0.0205), (MZ - 0.05, 0.0205), (MZ - 0.11, 0.0425), (MZ - 0.19, 0.0425), (MZ - 0.25, 0.034), (MZ - 0.31, 0.017), (MZ - 0.33, 0.0105)], y=Y0, seg=32)
    g.lathe('tan', [(MZ - 0.12, 0.0428), (MZ - 0.14, 0.0428)], y=Y0, seg=32)
    g.lathe('steel', [(MZ - 0.33, 0.009), (MZ - 0.39, 0.0065), (MZ - 0.405, 0.0055), (MZ - 0.41, 0.0)], y=Y0, seg=20)
    g.use('body')
    g.anch = dict(hand_r=[0, -0.045, 0.06], hand_l=[0, Y0 - 0.03, -0.09], len=-(MZ - 0.41), muzzleY=Y0, sightY=Y0 + 0.048, railY=Y0 + 0.03, opticZ=0.1, adsZ=-0.3, barrelR=0.027, stockZ=0.18, stockY=Y0, magReach=0.2)
    return g.save()
res = {}
EONLY = os.environ.get('EONLY')   # e.g. EONLY=python357,deagle builds only those
for f, a in ((glock, ('stinger', True)), (python357, ()), (deagle, ()), (m32, ()), (rpg7, ())):
    if EONLY and f.__name__ not in EONLY.split(','): continue
    try: res[f.__name__] = f(*a)
    except Exception as e:
        import traceback; traceback.print_exc(); res[f.__name__] = 'ERR ' + str(e)
print('BATCH E', res)
