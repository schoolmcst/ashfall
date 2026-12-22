# ASHFALL HQ guns, batch B: rifles (M16A4, MK18, AS VAL, AUG, SCAR-H, M110, MK14 EBR)
import os, math, json
exec(open(os.path.join(os.path.expanduser('~'), 'Documents', 'ashfall', 'hq', 'hqparts.py')).read(), globals())

def std_anch(**k):
    a = dict(muzzleY=BORE, railY=0.0375, opticZ=-0.06, adsZ=-0.3, barrelR=0.0085, stockZ=0.06, stockY=0.006, magDir=[0, -1, 0], magReach=0.18, magStyle='straight')
    a.update(k); return a

def m110():
    """M110 SASS (KAC): from File:M110_ECP_Left.jpg (levelled, FLIP, ROT 2.4) read off refgrid by hand.
    The photo is taken from a little in front, so the receiver uses our M4-fitted AR parts and the front is
    scaled x0.856 from the upper's front: URX quad rail to -0.429, gas block, suppressor collar, 20 in bull
    barrel, M110 flash hider to -0.698; A2 fixed stock; SR-25 20-round steel magazine."""
    g = Gun('sentinel'); T = 'tan'; g._a2 = True
    ar_lower(g, m=T, grip=T); ar_upper(g, m=T)
    # URX free-float quad rail: square tube, rail on four sides, oval lightening holes along both sides
    hs = [(-0.0245, -0.03), (0.0245, -0.03), (0.0275, -0.027), (0.0275, 0.014), (0.0245, 0.017), (-0.0245, 0.017), (-0.0275, 0.014), (-0.0275, -0.027)]
    hg = g.prism(T, hs, -0.429, -0.142, 0.0012, y=BORE)
    if HQ2:
        def holes(g):
            for i in range(11):
                z = -0.17 - i * 0.0218
                for dz in (-0.0028, 0.0028): g.xcyl('poly', 0.0042, 0.07, (0, BORE + 0.009, z + dz), 14)
            for i in range(5):
                g.xcyl('poly', 0.003, 0.07, (0, BORE - 0.02, -0.33 - i * 0.0218), 12)
            g.box('poly', (0.07, 0.03, 0.01), (0, BORE - 0.008, -0.426), 0)      # front relief under the hook
        g.slots(hg, holes)
    g.rail(-0.142, -0.432, 0.029, m=T)
    g.rail(-0.16, -0.425, BORE - 0.005, m=T, x=0.0275, side=1); g.rail(-0.16, -0.425, BORE - 0.005, m=T, x=-0.0275, side=-1)
    g.rail(-0.16, -0.425, BORE - 0.03, m=T, side=2)
    # ladder rail covers (rubbery ribbed) on both sides and underneath, rear half
    for sx in (-1, 1):
        g.prof('rubber', [(-0.176, BORE - 0.012), (-0.313, BORE - 0.012), (-0.313, BORE + 0.006), (-0.176, BORE + 0.006)], 0.004, x=sx * 0.0355, bevel=0.0012)
        for k in range(12): g.box('rubber', (0.0018, 0.019, 0.004), (sx * 0.0377, BORE - 0.003, -0.182 - k * 0.0113), 0.0006)
    g.prof('rubber', [(-0.176, BORE - 0.039), (-0.313, BORE - 0.039), (-0.313, BORE - 0.043), (-0.176, BORE - 0.043)], 0.022, bevel=0.0012)
    for k in range(12): g.box('rubber', (0.021, 0.0022, 0.004), (0, BORE - 0.0438, -0.182 - k * 0.0113), 0.0006)
    # barrel nut ring, panel screws, rail end hook
    g.lathe(T, [(-0.142, 0.0265), (-0.15, 0.0265)], y=BORE, seg=28)
    for z in (-0.152, -0.42):
        for sx in (-1, 1): g.screw(sx * 0.0278, BORE + 0.009, z, 0.002)
    # low-profile gas block + its lug, suppressor mount collar (black), bull barrel (tan), flash hider sleeve + slotted hider
    g.prof(T, fillet([(-0.433, BORE + 0.016), (-0.459, BORE + 0.016), (-0.459, BORE - 0.026), (-0.447, BORE - 0.026), (-0.44, BORE - 0.016), (-0.433, BORE - 0.016)], 0.002, 2), 0.026, bevel=0.0015)
    g.xcyl('steel', 0.0018, 0.028, (0, BORE + 0.008, -0.439), 10); g.xcyl('steel', 0.0018, 0.028, (0, BORE + 0.008, -0.453), 10)
    g.lathe('metal', [(-0.459, 0.0135), (-0.461, 0.0152), (-0.478, 0.0152), (-0.48, 0.013)], y=BORE, seg=26)
    for k in range(12):
        a = k / 12 * math.tau; g.box('metal', (0.002, 0.002, 0.014), (math.cos(a) * 0.0153, BORE + math.sin(a) * 0.0153, -0.4695), 0, rz=a)
    barrel(g, -0.142, -0.613, r=0.0108, m=T)
    g.lathe('metal', [(-0.613, 0.0118), (-0.615, 0.0126), (-0.641, 0.0126), (-0.643, 0.0118)], y=BORE, seg=24)
    fh = g.lathe('metal', [(-0.643, 0.0128), (-0.645, 0.0136), (-0.694, 0.0136), (-0.698, 0.0124)], y=BORE, seg=26)
    if HQ2:
        def fhc(g):
            g.lathe('poly', [(-0.70, 0.0078), (-0.66, 0.0078)], y=BORE, seg=20)
            for k in range(4):
                a = k / 4 * math.tau + math.pi / 4
                g.box('poly', (0.0035, 0.012, 0.038), (math.cos(a) * 0.0128, BORE + math.sin(a) * 0.0128, -0.677), 0, rz=a - math.pi / 2)
        g.slots(fh, fhc)
    # A2 fixed stock (tan): ribbed butt plate with trap door, QD swivel cup + loop at the front, rear swivel
    st = g.prof(T, fillet([(0.0412, 0.0225), (0.306, 0.0225), (0.308, -0.088), (0.296, -0.091), (0.18, -0.054), (0.11, -0.031), (0.0605, -0.02), (0.0575, -0.004), (0.0412, 0.001)], 0.004, 3), 0.036, bevel=0.0035, segs=3)
    bp = g.prof(T, fillet([(0.306, 0.0245), (0.3215, 0.0245), (0.3215, -0.093), (0.306, -0.093)], 0.003, 3), 0.039, bevel=0.002)
    if HQ2:
        g.slots(bp, lambda g: [g.box('poly', (0.045, 0.0014, 0.005), (0, 0.016 - k * 0.0064, 0.3225), 0) for k in range(17)])
        g.prof(T, fillet([(0.3005, 0.006), (0.3065, 0.006), (0.3065, -0.062), (0.3005, -0.062)], 0.002, 2), 0.0385, bevel=0.0006)
        g.xcyl('steel', 0.0018, 0.041, (0, -0.07, 0.3035), 10)
        for sx in (-1, 1): g.screw(sx * 0.0195, -0.004, 0.314, 0.0022)
        g.lathe('steel', [(0.0605, 0.0042), (0.0575, 0.0042)], y=0.006, seg=16)
        g.slots(st, lambda g: [g.prof('poly', [(0.075, -0.0125), (0.302, -0.0125), (0.302, -0.0137), (0.075, -0.0137)], 0.0012, x=sx * 0.018) for sx in (-1, 1)])
    g.xcyl('steel', 0.0065, 0.04, (0, -0.012, 0.11), 18)                                   # QD sling cup through the stock
    sl = g.prof('steel', [(0.104, -0.006), (0.131, -0.006), (0.131, -0.031), (0.104, -0.031)], 0.0032, x=-0.0215, bevel=0.0012)   # QD loop (left)
    if HQ2: g.slots(sl, lambda g: g.prof('poly', fillet([(0.109, -0.011), (0.126, -0.011), (0.126, -0.026), (0.109, -0.026)], 0.004, 3), 0.01, x=-0.0215))
    g.prof('steel', fillet([(0.278, -0.08), (0.294, -0.084), (0.294, -0.09), (0.278, -0.086)], 0.0015, 2), 0.006, bevel=0.0005)
    sw = g.prof('steel', [(0.272, -0.0845), (0.3, -0.0885), (0.3, -0.0985), (0.272, -0.0945)], 0.003, bevel=0.0006)
    if HQ2: g.slots(sw, lambda g: g.prof('poly', fillet([(0.278, -0.0875), (0.296, -0.0905), (0.296, -0.0965), (0.278, -0.0935)], 0.0015, 2), 0.01))
    buis(g, 0.018, -0.415, 0.0375)
    # SR-25 20-round 7.62 steel magazine: deeper body, slight forward curve, stiffening ribs, base plate
    piv = (0, -0.04, -0.094); g.use('mag', piv); py, pz = piv[1], piv[2]
    pts = [(0.032, 0.006), (-0.034, 0.006), (-0.036, -0.05), (-0.04, -0.098), (0.03, -0.1), (0.033, -0.05)]
    mg = g.prof('grey', [(pz + z, py + y) for z, y in pts], 0.0235, bevel=0.0018)
    for k in range(4): g.box('grey', (0.0248, 0.0022, 0.058), (0, py - 0.022 - k * 0.019, pz - 0.002 - k * 0.0008), 0.0006)
    g.prof('grey', [(pz + 0.034, py - 0.098), (pz - 0.043, py - 0.1), (pz - 0.045, py - 0.111), (pz + 0.036, py - 0.109)], 0.0275, bevel=0.0018)
    if HQ2:
        g.lathe('brass', [(pz + 0.03, 0.0058), (pz - 0.012, 0.0062), (pz - 0.02, 0.0052), (pz - 0.024, 0.0036)], y=py + 0.012, seg=18)
        g.lathe('steel', [(pz - 0.024, 0.0036), (pz - 0.036, 0.0028), (pz - 0.043, 0.001)], y=py + 0.012, seg=14)
    g.use('body')
    g.mark_ok = {'metal', 'steel', 'tan'}
    g.anch = std_anch(hand_r=[0, -0.084, 0.058], hand_l=[0, -0.004, -0.31], len=0.698, sightY=0.0375 + 0.034, railY=0.0375, barrelR=0.0108, underY=BORE - 0.042, underZ=-0.33, laser=[0.034, BORE, -0.36], stockZ=0.062, magStyle='short')
    return g.save()

def asval():
    """AS Val, traced one to one from File:AS_Val_(541-03)_noBG.png (Commons; ATHR=100, no flip), 875 mm stock open, muzzle z -0.52.
    Stamped receiver with the ribbed top cover, AK-type safety lever, charging handle, trigger window, polymer handguard, integral
    suppressor with its rear sight block and hooded front post, curved 20-round mag with the side ribs, skeleton folding stock."""
    g = Gun('spectre')
    rc = g.prof('metal', fillet([(0.108, 0.018), (0.108, -0.006), (0.075, -0.012), (0.03, -0.012), (0.03, -0.05), (-0.025, -0.05), (-0.025, -0.012), (-0.038, -0.013),
                                 (-0.042, -0.04), (-0.113, -0.04), (-0.113, 0.037), (-0.04, 0.037), (0.064, 0.037), (0.072, 0.032), (0.078, 0.02)],
                                [0.003, 0.002, 0.004, 0.0, 0.003, 0.003, 0.0, 0.0, 0.002, 0.002, 0.002, 0.0, 0.004, 0.003, 0.004], 2), 0.03, bevel=0.0025, segs=3)
    if HQ2:
        def rcut(g):
            g.prof('poly', fillet([(0.022, -0.019), (0.022, -0.043), (-0.018, -0.043), (-0.018, -0.019)], 0.004, 2), 0.05)   # trigger window
            g.box('poly', (0.01, 0.014, 0.05), (0.016, 0.022, -0.035), 0.001)                  # ejection port (right)
            g.box('poly', (0.01, 0.0035, 0.07), (0.016, 0.0125, -0.04), 0)                     # charging handle slot
        g.slots(rc, rcut)
        for i in range(4): g.box('metal', (0.031, 0.0022, 0.006), (0, 0.038, 0.055 - i * 0.03), 0.0009)   # top cover ribs
        g.box('steel', (0.004, 0.012, 0.045), (0.012, 0.022, -0.035), 0.0005)                 # bolt carrier in the port
    g.box('steel', (0.006, 0.006, 0.012), (0.019, 0.0125, -0.088), 0.001)                      # charging handle
    g.xcyl('steel', 0.0055, 0.012, (0.026, 0.0125, -0.094), 16)
    g.prof('steel', [(0.022, 0.006), (-0.065, 0.022), (-0.065, 0.016), (0.022, 0.0), (0.03, -0.002), (0.032, 0.006)], 0.0025, x=0.0162, bevel=0.0004)   # safety lever
    for z, y in ((0.06, 0.0), (0.04, -0.005), (-0.07, -0.025), (0.1, 0.006)):
        for sx in (-1, 1): g.xcyl('steel', 0.0028, 0.0014, (sx * 0.0155, y, z), 12)
    g.prof('steel', [(0.004, -0.019), (0.006, -0.03), (0.003, -0.04), (0.009, -0.043), (0.012, -0.035), (0.012, -0.019)], 0.006, bevel=0.0007)   # trigger
    g.prof('steel', [(-0.028, -0.04), (-0.034, -0.045), (-0.036, -0.056), (-0.03, -0.056), (-0.026, -0.046)], 0.012, bevel=0.0008)   # mag release paddle
    g.prof('metal', fillet([(0.078, -0.01), (0.078, -0.03), (0.07, -0.036), (0.024, -0.036), (0.024, -0.01)], 0.002, 2), 0.028, bevel=0.002)   # grip frame
    gripo = [(0.0695, -0.0339), (0.0774, -0.0532), (0.0832, -0.0748), (0.0866, -0.0973), (0.0861, -0.1068), (0.0826, -0.1098), (0.0664, -0.1138), (0.0549, -0.1143), (0.0545, -0.1153),
             (0.0426, -0.1143), (0.0386, -0.1117), (0.0371, -0.1083), (0.0371, -0.1042), (0.04, -0.0989), (0.04, -0.0953), (0.0321, -0.0628), (0.0284, -0.0577), (0.0201, -0.0499), (0.0201, -0.0339)]
    grip_trace(g, 'poly', gripo, (0.0235, -0.034), 17, 0.082, lambda u: 0.0285 + 0.0035 * min(1, u / 0.025), -0.034, checker=(0.02, 0.075, 0.0036, 0.0007))
    # handguard: polymer, top level with the receiver, bottom rising to the suppressor
    g.prof('poly', fillet([(-0.113, 0.037), (-0.113, -0.04), (-0.13, -0.04), (-0.2, -0.018), (-0.2, 0.037)], [0.0, 0.003, 0.006, 0.006, 0.004], 2), 0.036, bevel=0.005, segs=3)
    # integral suppressor: rear can, joint ring, front can, end cap
    sp = g.lathe('metal', [(-0.198, 0.0215), (-0.26, 0.0215), (-0.262, 0.0205), (-0.318, 0.0205), (-0.32, 0.0215), (-0.488, 0.0215), (-0.492, 0.0225), (-0.515, 0.0225),
                           (-0.52, 0.0195), (-0.52, 0.006)], y=BORE, seg=36)
    if HQ2:
        g.bore(sp, -0.52, 0.0058, 0.04, y=BORE)
        for i in range(10): g.lathe('metal', [(-0.335 - i * 0.015, 0.0216), (-0.34 - i * 0.015, 0.0221), (-0.345 - i * 0.015, 0.0216)], y=BORE, seg=36)   # knurled grip bands
    g.prof('metal', fillet([(-0.2, 0.03), (-0.2, 0.038), (-0.206, 0.042), (-0.214, 0.042), (-0.214, 0.036), (-0.25, 0.034), (-0.255, 0.03)], 0.0015, 2), 0.016, bevel=0.0012)   # rear sight block
    g.prof('metal', fillet([(-0.494, 0.03), (-0.494, 0.046), (-0.498, 0.05), (-0.51, 0.05), (-0.514, 0.044), (-0.514, 0.03)], 0.002, 2), 0.02, bevel=0.0015)   # front sight hood
    if HQ2: g.slots(g.find('metal', (0, 0.045, -0.504)), lambda g: g.xcyl('poly', 0.0045, 0.03, (0, 0.044, -0.504), 18))
    g.box('steel', (0.0022, 0.012, 0.003), (0, 0.042, -0.504), 0.0003)
    g.rail(-0.1, 0.06, 0.04, w=0.02, m='metal')
    g.prism('metal', [(-0.0095, 0), (0.0095, 0), (0.0095, 0.0045), (-0.0095, 0.0045)], -0.098, 0.058, 0.0008, y=0.036)   # rail base on the cover
    # folding skeleton stock (tube), hinge block with the spring, latch plate
    st = [(0.1001, 0.0159), (0.1269, 0.0129), (0.1338, 0.0056), (0.1587, 0.0032), (0.2016, 0.0017), (0.2469, 0.0002), (0.3149, -0.0018), (0.3435, -0.0013), (0.349, -0.0078),
          (0.3495, -0.0488), (0.3549, -0.0829), (0.3549, -0.0951), (0.3518, -0.0986), (0.3409, -0.0986), (0.3329, -0.0959), (0.2976, -0.0912), (0.2212, -0.0607), (0.181, -0.0424),
          (0.1505, -0.0302), (0.1225, -0.0253), (0.1001, -0.0253)]
    so = g.prof('metal', fillet(st, 0.003, 2), 0.018, bevel=0.0055, segs=3)
    g.slots(so, lambda g: (g.prof('poly', fillet([(0.2329, -0.0127), (0.2292, -0.0486), (0.2986, -0.0786), (0.3294, -0.0802), (0.3294, -0.0481), (0.3248, -0.0149)], 0.004, 2), 0.05),
                           g.prof('poly', fillet([(0.1226, -0.0078), (0.149, -0.0146), (0.2085, -0.0395), (0.2132, -0.0153), (0.2129, -0.0114), (0.1322, -0.0071)], 0.003, 2), 0.05)))
    g.prof('metal', [(0.212, 0.0), (0.234, 0.0), (0.236, -0.05), (0.214, -0.04)], 0.012, bevel=0.0012)   # latch plate
    g.prof('rubber', fillet([(0.3435, -0.0013), (0.354, -0.0013), (0.358, -0.0829), (0.358, -0.0986), (0.3518, -0.0986), (0.3549, -0.0829), (0.349, -0.0078)], 0.002, 2), 0.02, bevel=0.003)
    g.prof('metal', fillet([(0.075, 0.025), (0.108, 0.025), (0.112, -0.018), (0.075, -0.018)], 0.004, 2), 0.028, bevel=0.003)   # hinge block
    g.xcyl('steel', 0.0065, 0.034, (0, 0.012, 0.087), 18)
    if HQ2:
        for i in range(6): g.xcyl('steel', 0.006, 0.0012, (-0.012 + i * 0.0045, 0.012, 0.087), 16)   # spring coils
    # 20-round curved mag (traced) with the side ribs
    g.use('mag', (0, -0.04, -0.075))
    mo = [(-0.0399, -0.0399), (-0.0458, -0.0462), (-0.0476, -0.0584), (-0.0491, -0.0891), (-0.0546, -0.1274), (-0.0546, -0.1561), (-0.0575, -0.1581), (-0.0668, -0.1581),
          (-0.082, -0.1581), (-0.1119, -0.1532), (-0.1178, -0.1497), (-0.1254, -0.1461), (-0.1254, -0.1388), (-0.1199, -0.1201), (-0.115, -0.0886), (-0.1125, -0.0571), (-0.1125, -0.0399)]
    mg = g.prof('poly', fillet(mo, 0.002, 2), 0.026, bevel=0.0022, segs=3)
    if HQ2:
        def mcut(g):
            for i in range(9):
                y = -0.06 - i * 0.0105
                for sx in (-1, 1): g.box('poly', (0.004, 0.0028, 0.032), (sx * 0.013, y, -0.083 - i * 0.0012), 0.0008)
        g.slots(mg, mcut)
        mag_top(g, -0.0405, -0.077, r=0.0048, L=0.056, lips=0.008, m='poly', fwd=0.027)
    g.prof('poly', [(-0.052, -0.1581), (-0.126, -0.1461), (-0.126, -0.152), (-0.055, -0.164)], 0.029, bevel=0.002)   # floor plate
    g.use('body')
    g.anch = std_anch(hand_r=[0, -0.07, 0.052], hand_l=[0, -0.03, -0.17], len=0.52, sightY=0.046, railY=0.0485, opticZ=-0.02, barrelR=0.0215, underY=-0.025, underZ=-0.165,
                      laser=[0.026, 0.0, -0.17], stockZ=0.105, stockY=0.0, magReach=0.16)
    return g.save()

def aug():
    """Steyr AUG (A3 top rail), traced one to one from File:Steyr AUG 5,56 mm noBG.png (Wikimedia Commons):
    790 mm, muzzle z -0.515, butt 0.275. One-piece polymer stock with the hand-hole guard, round pistol grip, aluminium
    receiver with the top rail, cocking slot, cross-bolt safety, big trigger, clear 30-round magazine (rounds inside),
    barrel with its folding vertical foregrip, gas block + regulator, ring collar, prong flash hider."""
    g = Gun('talon')
    st = g.prof('od', fillet([(0.2749, 0.0051), (0.2749, -0.0009), (0.2707, -0.0214), (0.2526, -0.0798), (0.2416, -0.1241), (0.2372, -0.1317), (0.2326, -0.1331), (0.193, -0.1322),
                    (0.1836, -0.1284), (0.1725, -0.1271), (0.1672, -0.1158), (0.1719, -0.1076), (0.1696, -0.1009), (0.1555, -0.0892), (0.1379, -0.0776), (0.117, -0.0767),
                    (0.1028, -0.0661), (0.0829, -0.0633), (0.0365, -0.0544), (0.0181, -0.0481), (0.0116, -0.0378), (-0.0286, -0.0286), (-0.0373, -0.0272), (-0.2479, -0.0272),
                    (-0.2479, -0.008), (-0.1, -0.008), (-0.0938, 0.0), (-0.0885, 0.026), (-0.0817, 0.0323), (0.248, 0.0318), (0.262, 0.027), (0.2689, 0.0173), (0.273, 0.0118)],
                    [0, 0.004, 0.003, 0.01, 0.006, 0.003, 0.002, 0.004, 0.003, 0.003, 0.004, 0.004, 0.004, 0.006, 0.006, 0.004, 0.006, 0.006, 0.008, 0.004, 0.004, 0.006, 0.0, 0.002,
                     0.002, 0.0, 0.002, 0.004, 0.004, 0.006, 0.006, 0.004, 0.002], 3), 0.046, bevel=0.0105, segs=5)
    if HQ2:
        def scuts(g):
            g.box('poly', (0.006, 0.013, 0.06), (0.0235, 0.004, 0.035), 0)                     # ejection port (right, behind the magazine)
            g.box('poly', (0.006, 0.003, 0.045), (-0.0235, 0.004, 0.035), 0)                   # closed port on the left
            g.box('poly', (0.06, 0.0045, 0.02), (0, -0.112, 0.205), 0)                          # butt trap slot
        g.slots(st, scuts)
        g.box('steel', (0.003, 0.0105, 0.055), (0.0205, 0.004, 0.035), 0.0004)                 # bolt in the port
    g.box('poly', (0.0475, 0.0045, 0.022), (0, -0.0045, -0.004), 0.0012)                          # port cover latch plate
    g.prof('rubber', fillet([(0.2749, 0.0051), (0.2749, -0.0009), (0.2707, -0.0214), (0.2526, -0.0798), (0.2416, -0.1241), (0.2372, -0.1317), (0.2416, -0.1317),
                              (0.247, -0.1241), (0.258, -0.0798), (0.2765, -0.0214), (0.2805, -0.0009), (0.2805, 0.012), (0.276, 0.0145)], 0.002, 2), 0.047, bevel=0.003)   # butt pad
    for sx in (-1, 1):
        g.xcyl('steel', 0.0032, 0.002, (sx * 0.0232, -0.045, 0.105), 16)                          # butt plate screw
        g.box('steel', (0.002, 0.004, 0.01), (sx * 0.0233, -0.045, 0.105), 0.0002)
    g.xcyl('steel', 0.0028, 0.05, (0, -0.07, 0.122), 14)                                          # mag release cross pin
    g.prof('poly', [(0.086, -0.064), (0.1, -0.067), (0.104, -0.079), (0.094, -0.081), (0.087, -0.073)], 0.03, bevel=0.0018)   # mag release lever
    # pistol grip (round, traced), hand-hole guard loop, big trigger, cross-bolt safety
    gripo = [(-0.108, -0.026), (-0.0373, -0.026), (-0.0446, -0.0286), (-0.0521, -0.0318), (-0.0584, -0.0376), (-0.0616, -0.0433), (-0.0584, -0.0502), (-0.0459, -0.0673),
             (-0.0428, -0.0737), (-0.0376, -0.0894), (-0.0344, -0.1181), (-0.0371, -0.1278), (-0.0409, -0.1307), (-0.054, -0.1307), (-0.0661, -0.1288), (-0.0797, -0.1109),
             (-0.0768, -0.1047), (-0.0781, -0.0982), (-0.099, -0.0552), (-0.104, -0.042)]
    grip_trace(g, 'od', gripo, (-0.107, -0.03), 22, 0.106, lambda u: 0.0305 + 0.003 * min(1, u / 0.03), -0.027, checker=(0.025, 0.09, 0.0038, 0.0006))
    guard = [(-0.056, -0.1282), (-0.1035, -0.1252), (-0.1155, -0.1201), (-0.123, -0.1136), (-0.1586, -0.0681), (-0.1674, -0.0608), (-0.1739, -0.0543), (-0.1884, -0.0328),
             (-0.1981, -0.0258), (-0.2168, -0.0226), (-0.2306, -0.0231), (-0.2458, -0.0304), (-0.2479, -0.0364), (-0.2479, -0.024), (-0.147, -0.024), (-0.1511, -0.0277),
             (-0.1571, -0.0314), (-0.1615, -0.0367), (-0.159, -0.046), (-0.1514, -0.0543), (-0.149, -0.0618), (-0.1171, -0.1024), (-0.1104, -0.1087), (-0.1029, -0.1124),
             (-0.0849, -0.1133), (-0.0735, -0.1135), (-0.057, -0.1135)]
    g.prof('od', fillet(guard, [0.004] * 13 + [0, 0] + [0.003] * 12, 3), 0.027, bevel=0.0075, segs=4)
    g.prof('steel', fillet([(-0.113, -0.0262), (-0.1285, -0.0262), (-0.1305, -0.036), (-0.129, -0.0462), (-0.1235, -0.0476), (-0.1185, -0.0448), (-0.1155, -0.036)], 0.0015, 2), 0.012, bevel=0.0018)   # trigger
    for sx in (-1, 1): g.xcyl('poly', 0.0042, 0.006, (sx * 0.0238, -0.0175, -0.079), 18)        # cross-bolt safety ends
    # aluminium receiver on top of the stock: top rail, cocking slot on the left with the handle, sling loop
    rcv = g.prism('metal', [(-0.0195, -0.008), (0.0195, -0.008), (0.0205, 0.03), (0.0175, 0.0405), (0.012, 0.046), (-0.012, 0.046), (-0.0175, 0.0405), (-0.0205, 0.03)],
                  -0.2479, -0.088, 0.002, segs=3)
    if HQ2: g.slots(rcv, lambda g: g.box('poly', (0.006, 0.0055, 0.112), (-0.0205, 0.0215, -0.168), 0))
    g.box('steel', (0.006, 0.0042, 0.012), (-0.0215, 0.0215, -0.222), 0.0006)                        # cocking handle
    g.xcyl('poly', 0.0055, 0.018, (-0.033, 0.0215, -0.222), 18)
    g.rail(-0.086, -0.246, 0.046, w=0.021, m='metal')
    g.box('metal', (0.006, 0.014, 0.008), (0.0235, 0.03, -0.24), 0.001)                              # sling loop
    g.tube('steel', 0.0016, -0.244, -0.236, x=0.028, y=0.03, seg=10)
    # barrel group: trunnion collar, gas block + regulator, barrel, ring, prong flash hider, folding foregrip
    g.lathe('metal', [(-0.248, 0.0168), (-0.276, 0.0168), (-0.278, 0.0145)], y=0.0085, seg=30)
    g.prof('metal', [(-0.276, 0.0244), (-0.306, 0.0244), (-0.31, 0.02), (-0.31, -0.0046), (-0.2948, -0.0046), (-0.2889, -0.0078), (-0.276, -0.0078)], 0.026, bevel=0.0018, segs=3)
    g.tube('metal', 0.0062, -0.262, -0.296, x=0.0155, y=0.0215, seg=18)                              # gas cylinder (right)
    g.xcyl('steel', 0.0058, 0.008, (0.0185, 0.0215, -0.3), 6)                                         # regulator
    b = g.lathe('metal', [(-0.31, 0.0098), (-0.44, 0.0094), (-0.441, 0.0106), (-0.4675, 0.0106), (-0.4685, 0.0092), (-0.486, 0.0092)], y=BORE, seg=26)
    for i in range(3): g.lathe('steel', [(-0.444 - i * 0.0082, 0.0109), (-0.447 - i * 0.0082, 0.0109)], y=BORE, seg=26)
    fh = g.lathe('steel', [(-0.484, 0.0098), (-0.5125, 0.0098), (-0.515, 0.0088)], y=BORE, seg=28)
    if HQ2:
        g.slots(fh, lambda g: [g.box('poly', (0.0038, 0.03, 0.022) if k == 0 else (0.03, 0.0038, 0.022), (0, BORE, -0.504), 0) for k in range(2)])
        g.bore(fh, -0.515, 0.0045, 0.04, y=BORE)
    g.prof('metal', [(-0.255, -0.0078), (-0.275, -0.0078), (-0.276, -0.0198), (-0.254, -0.0198)], 0.02, bevel=0.0012)    # foregrip hinge
    g.xcyl('steel', 0.003, 0.024, (0, -0.014, -0.265), 14)
    fg = [(-0.248, -0.0198), (-0.2498, -0.0478), (-0.2498, -0.0632), (-0.248, -0.0741), (-0.248, -0.1209), (-0.2528, -0.1243), (-0.2621, -0.1247), (-0.2652, -0.1219), (-0.2744, -0.1216),
          (-0.283, -0.1167), (-0.2792, -0.1029), (-0.2801, -0.0826), (-0.2801, -0.0602), (-0.2784, -0.0364), (-0.2792, -0.0228), (-0.2759, -0.0198)]
    fgo = g.prof('poly', fillet(fg, 0.0025, 2), 0.028, bevel=0.0095, segs=4)
    if HQ2:   # grip rings: shallow grooves round the sides, front and back (a through cut sliced the grip apart)
        g.slots(fgo, lambda g: [g.box('poly', (0.005, 0.0016, 0.04), (sx * 0.0145, -0.044 - i * 0.0085, -0.264), 0) for i in range(9) for sx in (-1, 1)] +
                [g.box('poly', (0.03, 0.0016, 0.004), (0, -0.044 - i * 0.0085, zz), 0) for i in range(9) for zz in (-0.2482, -0.2798)])
    buis(g, -0.098, -0.236, 0.0545)
    # clear 30-round magazine (traced, raked), rounds stacked inside
    g.use('mag', (0, -0.062, 0.03))
    mg = [(0.0851, -0.0652), (0.0881, -0.0682), (0.089, -0.0738), (0.0826, -0.1092), (0.0816, -0.1269), (0.0784, -0.1357), (0.0743, -0.1439), (0.059, -0.1884), (0.041, -0.2291),
          (0.0371, -0.2347), (0.0282, -0.2347), (-0.0221, -0.2079), (-0.025, -0.2046), (-0.0259, -0.1984), (-0.0199, -0.1934), (-0.0051, -0.1621), (0.0014, -0.1453),
          (0.0115, -0.1139), (0.0134, -0.1057), (0.0212, -0.0756), (0.0231, -0.0648), (0.0276, -0.0599), (0.0534, -0.0602)]
    g.prof('lens', fillet(mg, 0.002, 2), 0.0245, bevel=0.002, segs=3)
    if HQ2:   # smoky spines along the front and back edges, feed lips
        rib_between(g, 'poly', [(0.0881, -0.0682), (0.0826, -0.1092), (0.0784, -0.1357), (0.059, -0.1884), (0.041, -0.2291)], [(0.0231, -0.0648), (0.0134, -0.1057), (0.0014, -0.1453), (-0.0199, -0.1934), (-0.0221, -0.2079)], 0.04, 0.0, 1.0, 0.004, 0.0255, n=16)
        rib_between(g, 'poly', [(0.0881, -0.0682), (0.0826, -0.1092), (0.0784, -0.1357), (0.059, -0.1884), (0.041, -0.2291)], [(0.0231, -0.0648), (0.0134, -0.1057), (0.0014, -0.1453), (-0.0199, -0.1934), (-0.0221, -0.2079)], 0.96, 0.0, 1.0, 0.004, 0.0255, n=16)
        g.prof('poly', [(0.084, -0.064), (0.03, -0.061), (0.03, -0.067), (0.084, -0.07)], 0.026, bevel=0.0008)
    g.prof('poly', fillet([(0.0371, -0.2347), (0.0282, -0.2347), (-0.0221, -0.2079), (-0.025, -0.2046), (-0.0259, -0.1984), (-0.0199, -0.1934), (0.0368, -0.2232)], 0.002, 2), 0.0265, bevel=0.0015)   # floor plate
    if HQ2:
        top, bot = (0.0555, -0.068), (0.0165, -0.2)
        for i in range(15):
            t = i / 14.0; cz, cy = top[0] + (bot[0] - top[0]) * t, top[1] + (bot[1] - top[1]) * t
            for k in (0, 1):
                x = (-0.0044 if (i + k) % 2 else 0.0044); zz = cz + (0.0 if k == 0 else -0.004); yy = cy - k * 0.0045
                g.tube('brass', 0.0047, zz + 0.0265, zz - 0.012, x=x, y=yy, seg=10, r1=0.0042)
                g.tube('brass', 0.0028, zz - 0.012, zz - 0.0265, x=x, y=yy, seg=10, r1=0.0008)
    g.use('body')
    g.anch = std_anch(hand_r=[0, -0.082, -0.066], hand_l=[0, -0.058, -0.265], len=0.515, sightY=0.0885, railY=0.0545, opticZ=-0.16, barrelR=0.0098, underY=-0.008,
                      underZ=-0.36, laser=[0.025, 0.0, -0.37], stockZ=0.275, stockY=-0.02, magReach=0.25, bull=1)
    return g.save()

def scarh():
    # 1.2.209: SCAR-H traced from File:FN_SCAR-L_noBG.png (889 mm, no FLIP; reftrace with muzzle z -0.582 = the SCAR-L's 14.5 in barrel, then the
    # 16 in SCAR-H barrel runs on to -0.62). Tall monolithic upper with a full-length top rail, polymer lower, side-folding stock, 20-round steel mag.
    g = Gun('vanguard')
    up = g.prof('tan', fillet([(0.105, 0.0505), (0.105, -0.006), (-0.14, -0.006), (-0.147, -0.004), (-0.152, -0.0085), (-0.3245, -0.0085), (-0.3245, 0.0058),
                               (-0.3349, 0.0058), (-0.3349, 0.0505)], 0.002, 2), 0.041, bevel=0.003, segs=3)
    def upc(g):
        for sx in (-1, 1):
            g.box('poly', (0.006, 0.0055, 0.15), (sx * 0.0205, 0.036, -0.121), 0.002)                  # ejection / bolt slot
            g.box('poly', (0.006, 0.006, 0.105), (sx * 0.0205, 0.012, -0.073), 0.002)                  # charging handle channel
            for c in (-0.212, -0.24, -0.268): g.box('poly', (0.006, 0.005, 0.02), (sx * 0.0205, 0.036, c), 0.002)   # vents
            for c in (0.075, 0.087): g.xcyl('poly', 0.002, 0.006, (sx * 0.0205, 0.004, c), 12)
    g.slots(up, upc)
    g.rail(0.095, -0.334, 0.0505, w=0.0212, m='metal')
    g.rail(-0.158, -0.322, -0.0085, w=0.0212, m='metal', side=2)
    g.rail(-0.2, -0.322, BORE, w=0.0212, m='metal', x=0.0205, side=1); g.rail(-0.2, -0.322, BORE, w=0.0212, m='metal', x=-0.0205, side=-1)
    g.prof('metal', fillet([(-0.126, 0.018), (-0.176, 0.018), (-0.176, 0.003), (-0.126, 0.003)], 0.003, 2), 0.004, x=-0.0215, bevel=0.0008)   # side plate
    for c in (-0.135, -0.145, -0.16): g.xcyl('steel', 0.0018, 0.002, (-0.0235, 0.0105, c), 12)
    g.prof('steel', fillet([(-0.103, 0.017), (-0.115, 0.017), (-0.115, 0.007), (-0.103, 0.007)], 0.002, 2), 0.012, x=-0.026, bevel=0.0012)     # charging handle knob (1.2.221: forward = bolt closed)
    # polymer lower: guard, magwell, rear lug
    lo = g.prof('tan', fillet([(0.1, -0.006), (0.1, -0.0395), (0.088, -0.0395), (0.078, -0.041), (0.067, -0.0445), (0.06, -0.047),
                               (0.045, -0.047), (0.0, -0.047), (-0.005, -0.06), (-0.009, -0.0665), (-0.052, -0.0665), (-0.056, -0.0699), (-0.1287, -0.0699),
                               (-0.1269, -0.056), (-0.1296, -0.0444), (-0.1265, -0.0399), (-0.1255, -0.0246), (-0.129, -0.0202), (-0.1399, -0.0186), (-0.1399, -0.006)],
                              [0.001, 0.002, 0.003, 0.006, 0.004, 0.0, 0.003, 0.003, 0.004, 0.004, 0.003, 0.003, 0.003, 0.003, 0.002, 0.002, 0.003, 0.003, 0.002, 0.001], 3),
                0.038, bevel=0.0025, segs=3)
    g.slots(lo, lambda g: g.prof('poly', fillet([(-0.0035, -0.043), (-0.0435, -0.043), (-0.046, -0.052), (-0.05, -0.0615), (-0.0087, -0.0615), (-0.0049, -0.058)], 0.003, 3), 0.06))
    g.prof('steel', fillet([(-0.016, -0.043), (-0.0205, -0.05), (-0.021, -0.057), (-0.017, -0.0605), (-0.0155, -0.059), (-0.0172, -0.051), (-0.0125, -0.043)], 0.001, 2), 0.005, bevel=0.0005)
    for sx in (-1, 1):   # ambi selector, mag release, bolt release
        g.prof('metal', fillet([(0.012, -0.018), (0.032, -0.022), (0.032, -0.027), (0.012, -0.024)], 0.002, 2), 0.003, x=sx * 0.0205, bevel=0.0005)
        g.xcyl('metal', 0.0045, 0.003, (sx * 0.0198, -0.021, 0.012), 18)
    g.prof('metal', fillet([(-0.042, -0.024), (-0.058, -0.024), (-0.058, -0.034), (-0.042, -0.034)], 0.002, 2), 0.004, x=-0.0205, bevel=0.0006)
    gripo = [(0.004, -0.046), (0.0545, -0.046), (0.0876, -0.0982), (0.0885, -0.1015), (0.0853, -0.1068), (0.0799, -0.1089), (0.0825, -0.1149), (0.0811, -0.1196),
             (0.0741, -0.1239), (0.0525, -0.1289), (0.0373, -0.1299), (0.0326, -0.1294), (0.0274, -0.1228), (0.0315, -0.1169), (0.0189, -0.0925), (0.0109, -0.092),
             (0.0076, -0.0879), (0.0113, -0.0814), (0.0073, -0.0718)]
    grip_trace(g, 'tan', gripo, (0.027, -0.046), 21, 0.088, lambda u: 0.0295 + 0.0025 * min(1, u / 0.02), under((0.058, -0.0455), (0.067, -0.043), (0.078, -0.0395)), checker=(0.02, 0.075, 0.0034, 0.0006), cavity=0.012, up=0.012, flare=(0.02, 0.005, 0.001, 0.004))
    # side-folding stock with cheek riser, ribbed underside, rubber pad, hinge
    g.prof('tan', fillet([(0.1, 0.0568), (0.1059, 0.0529), (0.1311, 0.0511), (0.2118, 0.0438), (0.256, 0.0354), (0.2995, 0.035), (0.2995, 0.03), (0.2865, -0.0334),
                          (0.2815, -0.0818), (0.27, -0.104), (0.2546, -0.1068), (0.25, -0.1008), (0.2356, -0.0938), (0.2073, -0.0318), (0.1086, -0.0308), (0.1, -0.0395)],
                         [0.002, 0.003, 0.005, 0.006, 0.005, 0.002, 0.002, 0.004, 0.004, 0.003, 0.003, 0.004, 0.004, 0.006, 0.004, 0.002], 3), 0.036, bevel=0.004, segs=3)
    for i in range(10):   # ribs on the underside of the stock
        u = i / 9; z = 0.2118 + u * 0.065; y = -0.034 - u * 0.062
        g.box('tan', (0.034, 0.004, 0.0045), (0, y, z - 0.004), 0.001, rx=-1.2)
    g.prof('rubber', fillet([(0.2995, 0.035), (0.3069, 0.03), (0.3069, 0.024), (0.2935, -0.0334), (0.288, -0.0818), (0.2765, -0.103), (0.2722, -0.1086), (0.266, -0.106),
                             (0.2815, -0.0818), (0.2865, -0.0334), (0.2995, 0.03)], 0.002, 2), 0.038, bevel=0.003)
    g.prof('metal', fillet([(0.1, 0.05), (0.111, 0.05), (0.111, -0.03), (0.1, -0.03)], 0.002, 2), 0.04, bevel=0.0015)                         # hinge block
    g.prof('rubber', fillet([(0.14, 0.037), (0.2, 0.033), (0.2, 0.026), (0.14, 0.03)], 0.002, 2), 0.004, x=-0.0185, bevel=0.0008)            # cheek pad
    # barrel, gas block + regulator, flash hider
    barrel(g, -0.335, -0.565, r=0.0095)
    g.prof('metal', fillet([(-0.333, 0.033), (-0.368, 0.033), (-0.368, 0.0024), (-0.333, 0.0024)], 0.003, 2), 0.026, bevel=0.002)
    g.lathe('metal', [(-0.368, 0.0085), (-0.385, 0.0085), (-0.386, 0.007)], y=0.013, seg=24)
    g.box('metal', (0.006, 0.014, 0.004), (0.0, 0.013, -0.381), 0.0008)                                                                  # regulator lever
    fh = g.lathe('metal', [(-0.562, 0.0115), (-0.565, 0.012), (-0.615, 0.012), (-0.62, 0.0108)], y=BORE, seg=30)
    if HQ2: g.slots(fh, lambda g: [g.box('poly', (0.004, 0.03, 0.03), (math.cos(k * math.tau / 3 + 0.5) * 0.012, BORE + math.sin(k * math.tau / 3 + 0.5) * 0.012, -0.602), 0, rz=k * math.tau / 3 + 0.5 - math.pi / 2) for k in range(3)])
    buis(g, 0.074, -0.323, 0.059)
    # 20-round steel magazine
    g.use('mag', (0, -0.07, -0.097))
    g.prof('steel', fillet([(-0.058, -0.04), (-0.135, -0.04), (-0.144, -0.172), (-0.07, -0.176)], 0.003, 2), 0.028, bevel=0.002)
    for i in range(3): g.box('steel', (0.0292, 0.0026, 0.058), (0, -0.09 - i * 0.025, -0.1 - (0.05 + i * 0.025) * 0.06), 0.001)
    g.prof('poly', fillet([(-0.066, -0.174), (-0.148, -0.169), (-0.15, -0.18), (-0.064, -0.185)], 0.002, 2), 0.032, bevel=0.0015)
    g.lathe('brass', [(-0.06, 0.0058), (-0.098, 0.0055), (-0.1, 0.0045)], y=-0.035, seg=16)
    g.lathe('metal', [(-0.1, 0.0045), (-0.118, 0.0035), (-0.122, 0.001)], y=-0.035, seg=16)
    g.use('body')
    g.anch = std_anch(hand_r=[0, -0.084, 0.055], hand_l=[0, -0.014, -0.27], len=0.62, sightY=0.093, railY=0.059, opticZ=-0.04, barrelR=0.0105, underY=-0.017,
                      underZ=-0.29, laser=[0.03, BORE, -0.3], stockZ=0.1, stockY=0.01)
    return g.save()

def mk14():
    """Mk14 Mod 0 EBR: from File:Mk14_EBR.png (FLIP, cropped to the gun, 1000 mm with the stock part out, muzzle -0.67),
    read off refgrid by hand (photo y - 0.068 = game y). Silver chassis round a black M14 action: forend with slots and
    black side panels, rails, gas cylinder + lock + front sight, long slotted flash suppressor, M14 trigger guard, A2-type
    grip moved down and back, twin-tube stock with a cheek riser, skeleton butt + pad, 20-round M14 magazine."""
    g = Gun('arbiter'); C = 'grey'
    ch = g.prof(C, fillet([(0.096, 0.008), (-0.165, 0.008), (-0.173, 0.028), (-0.455, 0.028), (-0.462, 0.02), (-0.462, -0.032), (-0.452, -0.04),
                           (-0.36, -0.04), (-0.352, -0.048), (-0.18, -0.048), (-0.125, -0.048), (-0.03, -0.048), (0.0, -0.046), (0.096, -0.046), (0.1, -0.02)], 0.004, 3), 0.05, bevel=0.0025)
    if HQ2:
        def cuts(g):
            for i in range(8): g.box('poly', (0.07, 0.0065, 0.014), (0, 0.016, -0.265 - i * 0.0245), 0.0005)
            for i in range(4): g.xcyl('poly', 0.0042, 0.07, (0, -0.024, -0.375 - i * 0.022), 14)
            for i in range(5): g.xcyl('poly', 0.0032, 0.07, (0, -0.025, -0.005 - i * 0.016), 12)
        g.slots(ch, cuts)
    for sx in (-1, 1):   # black side panels on the forend + screws
        g.prof('metal', fillet([(-0.172, 0.004), (-0.355, 0.004), (-0.355, -0.043), (-0.172, -0.043)], 0.003, 2), 0.004, x=sx * 0.0262, bevel=0.0012)
        for z in (-0.185, -0.342): g.screw(sx * 0.0285, -0.02, z, 0.0022)
        for z in (0.07, -0.15): g.screw(sx * 0.0255, -0.03, z, 0.0022)
    g.rail(0.022, -0.458, 0.028, m='metal')
    g.rail(-0.185, -0.445, -0.048, m='metal', side=2)
    g.rail(-0.37, -0.452, -0.004, m='metal', x=0.025, side=1); g.rail(-0.37, -0.452, -0.004, m='metal', x=-0.025, side=-1)
    # black M14 action riding in the chassis: receiver, bolt with its roller, clip guide, op rod + handle
    g.prof('metal', fillet([(0.066, 0.006), (0.066, 0.02), (0.05, 0.026), (-0.04, 0.026), (-0.045, 0.02), (-0.165, 0.02), (-0.165, 0.006)], 0.003, 2), 0.03, bevel=0.002)
    g.lathe('steel', [(0.03, 0.007), (-0.02, 0.007)], y=0.021, seg=18)
    g.xcyl('steel', 0.0045, 0.008, (0.012, 0.024, -0.02), 14)
    g.prof('metal', [(-0.035, 0.026), (-0.047, 0.026), (-0.047, 0.03), (-0.035, 0.03)], 0.02, bevel=0.0006)
    g.prism('steel', [(0.0, -0.003), (0.006, -0.003), (0.006, 0.004), (0.0, 0.004)], -0.4, -0.12, 0.0006, x=0.0175, y=0.0)
    g.prof('steel', fillet([(-0.118, 0.002), (-0.168, 0.002), (-0.172, 0.014), (-0.16, 0.017), (-0.15, 0.008), (-0.118, 0.008)], 0.0018, 2), 0.008, x=0.03, bevel=0.0012)
    # barrel, gas cylinder + lock + spindle valve, flash suppressor with slots
    barrel(g, -0.17, -0.58, r=0.0095)
    g.lathe('metal', [(-0.46, 0.0085), (-0.552, 0.0085)], y=BORE - 0.018, seg=18)
    g.prof('metal', fillet([(-0.535, BORE + 0.012), (-0.56, BORE + 0.012), (-0.562, BORE - 0.03), (-0.535, BORE - 0.03)], 0.003, 2), 0.02, bevel=0.0015)
    g.xcyl('steel', 0.0035, 0.024, (0, BORE - 0.022, -0.546), 12)
    fs = g.lathe('metal', [(-0.575, 0.0118), (-0.58, 0.0128), (-0.664, 0.0128), (-0.67, 0.0112)], y=BORE, seg=26)
    if HQ2:
        def sl(g):
            g.lathe('poly', [(-0.672, 0.0075), (-0.62, 0.0075)], y=BORE, seg=20)
            for k in range(5):
                a = math.pi / 2 + (k - 2) * 0.75
                g.box('poly', (0.0032, 0.012, 0.05), (math.cos(a) * 0.0128, BORE + math.sin(a) * 0.0128, -0.637), 0, rz=a - math.pi / 2)
        g.slots(fs, sl)
    # M14 trigger guard (loop with the safety at its front), trigger
    tg = g.prof('metal', fillet([(0.046, -0.044), (0.046, -0.06), (0.03, -0.074), (-0.005, -0.074), (-0.012, -0.066), (-0.012, -0.044)], 0.004, 3), 0.012, bevel=0.0012)
    if HQ2: g.slots(tg, lambda g: g.prof('poly', fillet([(0.04, -0.046), (0.038, -0.058), (0.027, -0.067), (-0.004, -0.067), (-0.004, -0.046)], 0.004, 3), 0.03))
    g.prof('steel', fillet([(0.016, -0.046), (0.022, -0.06), (0.026, -0.064), (0.02, -0.064), (0.011, -0.048)], 0.0012, 2), 0.004, bevel=0.0004)
    g.prof('steel', [(-0.016, -0.05), (-0.008, -0.05), (-0.008, -0.058), (-0.016, -0.058)], 0.008, bevel=0.0008)    # safety
    a2_grip(g, 'poly', dz=0.0355, dy=-0.016, top=lambda z: -0.0448)
    # stock: twin silver tubes, black cheek riser on posts, skeleton butt with holes, rubber pad
    g.tube(C, 0.0085, 0.088, 0.25, y=-0.024, seg=18); g.tube(C, 0.0055, 0.088, 0.25, y=-0.042, seg=14)
    g.prof('poly', fillet([(0.13, -0.012), (0.292, -0.004), (0.292, -0.021), (0.13, -0.024)], 0.004, 3), 0.032, bevel=0.003, segs=3)
    for z in (0.16, 0.25): g.box(C, (0.008, 0.012, 0.008), (0, -0.026, z), 0.001)
    bt = g.prof(C, fillet([(0.214, -0.012), (0.312, -0.012), (0.313, -0.138), (0.292, -0.142), (0.258, -0.07), (0.214, -0.048)], 0.005, 3), 0.03, bevel=0.002)
    if HQ2:
        def bh(g):
            for k in range(3): g.xcyl('poly', 0.0075, 0.05, (0, -0.06 - k * 0.022, 0.296 - k * 0.006), 16)
            g.prof('poly', fillet([(0.232, -0.03), (0.276, -0.03), (0.272, -0.05), (0.24, -0.05)], 0.004, 2), 0.05)
        g.slots(bt, bh)
    g.prof('rubber', fillet([(0.311, -0.004), (0.33, -0.004), (0.33, -0.144), (0.311, -0.144)], 0.004, 2), 0.034, bevel=0.003)
    # irons: M14 rear aperture with its windage / elevation knobs, front post with ears on the gas lock
    g.use('irons')
    g.prof('metal', fillet([(0.056, 0.024), (0.034, 0.024), (0.036, 0.058), (0.052, 0.058)], 0.002, 2), 0.014, bevel=0.0009)
    g.xcyl('poly', 0.0016, 0.02, (0, 0.052, 0.045), 12)
    for sx in (-1, 1): g.xcyl('metal', 0.0062, 0.006, (sx * 0.01, 0.034, 0.046), 16)
    g.prof('metal', [(-0.552, BORE + 0.012), (-0.566, BORE + 0.012), (-0.564, 0.042), (-0.556, 0.042)], 0.012, bevel=0.0008)
    for sx in (-1, 1): g.prof('metal', [(-0.554, 0.038), (-0.564, 0.038), (-0.563, 0.057), (-0.555, 0.057)], 0.002, x=sx * 0.0065, bevel=0.0004)
    g.box('steel', (0.0022, 0.014, 0.003), (0, 0.048, -0.559), 0.0002)
    g.use('body')
    # 20-round M14 magazine: straight steel box with its side ribs, follower lip, base plate
    piv = (0, -0.048, -0.078); g.use('mag', piv); py, pz = piv[1], piv[2]
    pts = [(0.042, 0.006), (-0.042, 0.006), (-0.046, -0.098), (0.036, -0.1)]
    g.prof('metal', [(pz + z, py + y) for z, y in pts], 0.025, bevel=0.0018)
    for k in range(2): g.box('metal', (0.0262, 0.004, 0.07), (0, py - 0.03 - k * 0.04, pz - 0.002 - k * 0.002), 0.001)
    g.prof('metal', [(pz + 0.038, py - 0.097), (pz - 0.049, py - 0.099), (pz - 0.05, py - 0.108), (pz + 0.039, py - 0.106)], 0.028, bevel=0.0016)
    if HQ2:
        g.lathe('brass', [(pz + 0.036, 0.0058), (pz - 0.005, 0.0062), (pz - 0.013, 0.0052), (pz - 0.017, 0.0036)], y=py + 0.012, seg=18)
        g.lathe('steel', [(pz - 0.017, 0.0036), (pz - 0.029, 0.0028), (pz - 0.036, 0.001)], y=py + 0.012, seg=14)
    g.use('body')
    g.mark_ok = {'metal', 'steel', 'grey'}
    g.anch = std_anch(hand_r=[0, -0.1, 0.1], hand_l=[0, -0.052, -0.33], len=0.67, sightY=0.052, railY=0.0375, opticZ=-0.07, barrelR=0.0095, underY=-0.05, underZ=-0.33, laser=[0.03, -0.004, -0.36], stockZ=0.088, stockY=-0.024, magStyle='short', magDir=[0, -1, 0.04])
    return g.save()

res = {}
WHICH = globals().get('ONLY', None)
for f in (asval, aug, scarh, m110, mk14):
    if WHICH and f.__name__ not in WHICH: continue
    try: res[f.__name__] = f()
    except Exception as e:
        import traceback; traceback.print_exc(); res[f.__name__] = 'ERR ' + str(e)
print('BATCH B', res)
json.dump(res, open(os.path.join(OUT, 'batch_b.json'), 'w'))
