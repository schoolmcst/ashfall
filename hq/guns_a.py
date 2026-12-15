# ASHFALL HQ guns, batch A: M4A1, AK-47, Glock 17
import os
exec(open(os.path.join(os.path.expanduser('~'), 'Documents', 'ashfall', 'hq', 'hqparts.py')).read(), globals())
import math

# ============================================================== M4A1
def m4a1():
    g = Gun('marc'); m4_body(g, -0.487, lug=True, carry=False)
    g.anch = dict(hand_r=[0, -0.084, 0.058], hand_l=[0, -0.004, -0.255], len=0.542, muzzleY=BORE, sightY=0.077, railY=0.0375, opticZ=-0.06, adsZ=-0.3,
                  barrelR=0.0085, underY=BORE - 0.034, underZ=-0.27, laser=[0.036, BORE, -0.29], stockZ=0.06, stockY=0.006, magDir=[0, -1, 0], magReach=0.18, frontPostZ=-0.36)
    return g.save()

def mk18():
    # Mk18 Mod 0 CQBR: the M4A1 action, rail and carbine gas length (same front sight spot) on a 10.3 in barrel = 106.7 mm shorter than
    # the 14.5 in M4A1 that was fitted to File:M4A1_ACOG.jpg; A2 carry handle as in File:CQBR-alone.png.
    g = Gun('striker'); m4_body(g, -0.487 + 0.1067, lug=False, carry=True)
    g.anch = dict(hand_r=[0, -0.084, 0.058], hand_l=[0, -0.004, -0.25], len=0.542 - 0.1067, muzzleY=BORE, sightY=0.077, carryEye=0.077, railY=0.0375, opticZ=-0.06, adsZ=-0.3,
                  barrelR=0.0085, underY=BORE - 0.034, underZ=-0.26, laser=[0.036, BORE, -0.28], stockZ=0.06, stockY=0.006, magDir=[0, -1, 0], magReach=0.18, frontPostZ=-0.36)
    return g.save()

def m16a4():
    # M16A4: the same lower/upper as the M4A1 fit, 20 in barrel (139.7 mm longer), rifle-length gas (front sight 133 mm further out),
    # KAC M5 rifle-length rail, A2 fixed stock; 1003 mm overall.
    g = Gun('gale'); m4_body(g, -0.487 - 0.1397, lug=True, carry=False, hg_end=-0.463, stock='a2')
    g.anch = dict(hand_r=[0, -0.084, 0.058], hand_l=[0, -0.004, -0.3], len=0.542 + 0.1397, muzzleY=BORE, sightY=0.077, railY=0.0375, opticZ=-0.06, adsZ=-0.3,
                  barrelR=0.0085, underY=BORE - 0.034, underZ=-0.33, laser=[0.036, BORE, -0.36], stockZ=0.062, stockY=0.0, magDir=[0, -1, 0], magReach=0.18, frontPostZ=-0.493)
    return g.save()

def m4_body(g, muzzle, lug=True, carry=False, hg_end=-0.33, stock='m4'):
    """hg_end -0.33 = carbine gas (front sight right after the rail), -0.463 = rifle gas (M16A4: 5.25 in further out)"""
    dz = hg_end + 0.33
    ar_lower(g); ar_upper(g)
    # RIS quad rail handguard
    oct8 = [(-0.022, -0.026), (0.022, -0.026), (0.027, -0.02), (0.027, 0.02), (0.022, 0.026), (-0.022, 0.026), (-0.027, 0.02), (-0.027, -0.02)]
    g.prism('metal', oct8, hg_end, -0.143, 0.0012, y=BORE)
    g.rail(-0.143, hg_end, BORE + 0.026, m='metal')
    g.rail(-0.15, hg_end + 0.01, BORE, m='metal', x=0.027, side=1); g.rail(-0.15, hg_end + 0.01, BORE, m='metal', x=-0.027, side=-1)
    if HQ2:
        g.rail(-0.15, hg_end + 0.01, BORE - 0.026, m='metal', side=2)
        # RIS panel screws / cross bolts, delta ring with its weld spring ridges, slip ring
        for z in (-0.16, hg_end + 0.01):
            for sx in (-1, 1): g.screw(sx * 0.0275, BORE + 0.018, z, 0.002)
        g.lathe('metal', [(-0.143, 0.0262), (-0.1435, 0.0285), (-0.1445, 0.029), (-0.146, 0.0278), (-0.1475, 0.029), (-0.149, 0.0285), (-0.1495, 0.0262)], y=BORE, seg=28)
        g.lathe('steel', [(-0.137, 0.0172), (-0.1425, 0.0172)], y=BORE, seg=24)
    else:
        g.prism('metal', [(-0.0106, 0), (0.0106, 0), (0.0106, -0.008), (-0.0106, -0.008)], hg_end + 0.01, -0.15, 0.0004, y=BORE - 0.026)
        for i in range(int((-0.16 - hg_end) / 0.01)): g.box('poly', (0.025, 0.003, 0.0045), (0, BORE - 0.033, -0.155 - i * 0.01), 0)
        g.lathe('metal', [(-0.143, 0.028), (-0.149, 0.028)], y=BORE, seg=24)            # delta ring
    barrel(g, -0.142, muzzle)
    # A-frame front sight base / gas block
    g.prof('metal', [(-0.333 + dz, 0.002), (-0.333 + dz, 0.026), (-0.343 + dz, 0.062), (-0.349 + dz, 0.062), (-0.359 + dz, 0.026), (-0.359 + dz, 0.002)], 0.016, bevel=0.0012)
    g.lathe('metal', [(-0.331 + dz, 0.012), (-0.361 + dz, 0.012)], y=BORE, seg=18)
    g.prof('metal', [(-0.343 + dz, 0.062), (-0.349 + dz, 0.062), (-0.349 + dz, 0.072), (-0.343 + dz, 0.072)], 0.012, bevel=0.0006)
    g.box('steel', (0.002, 0.012, 0.002), (0, 0.0705 if carry else 0.078, -0.360 + dz), 0.0002)   # post (top level with the carry handle aperture)
    if HQ2:
        for sx in (-1, 1): g.prof('metal', [(-0.340 + dz, 0.062), (-0.352 + dz, 0.062), (-0.351 + dz, 0.083), (-0.341 + dz, 0.083)], 0.0022, x=sx * 0.0072, bevel=0.0005)   # post ears
        g.prof('metal', [(-0.342 + dz, 0.062), (-0.350 + dz, 0.062), (-0.350 + dz, 0.066), (-0.342 + dz, 0.066)], 0.017, bevel=0.0005)   # detent plate
        g.xcyl('steel', 0.0016, 0.019, (0, 0.022, -0.352 + dz), 12); g.xcyl('steel', 0.0016, 0.019, (0, 0.022, -0.368 + dz), 12)   # taper pins
        g.prof('steel', [(-0.342 + dz, -0.004), (-0.350 + dz, -0.004), (-0.350 + dz, -0.018), (-0.342 + dz, -0.018)], 0.003, bevel=0.0005)  # sling swivel
        g.prof('metal', fillet([(-0.339 + dz, 0.004), (-0.353 + dz, 0.004), (-0.352 + dz, -0.006), (-0.340 + dz, -0.006)], 0.002, 2), 0.009, bevel=0.0006)   # swivel lug under the base
        g.tube('steel', 0.0015, -0.353 + dz, -0.367 + dz, y=-0.017, seg=10)
    if lug: g.box('steel', (0.006, 0.004, 0.012), (0, 0.004, -0.386 + dz), 0.0006)           # bayonet lug
    birdcage(g, muzzle)
    if stock == 'a2':   # A2 fixed stock (M16A4): ribbed butt plate with the trap door, sling swivel, stock screw
        st = g.prof('poly', fillet([(0.062, 0.0225), (0.306, 0.0225), (0.308, -0.088), (0.296, -0.091), (0.18, -0.054), (0.11, -0.031), (0.062, -0.022)], 0.004, 3), 0.036, bevel=0.0035, segs=3)
        bp = g.prof('metal', fillet([(0.306, 0.0245), (0.3215, 0.0245), (0.3215, -0.093), (0.306, -0.093)], 0.003, 3), 0.039, bevel=0.002)
        if HQ2:
            g.slots(bp, lambda g: [g.box('poly', (0.045, 0.0014, 0.005), (0, 0.016 - k * 0.0064, 0.3225), 0) for k in range(17)])
            g.prof('metal', fillet([(0.3005, 0.006), (0.3065, 0.006), (0.3065, -0.062), (0.3005, -0.062)], 0.002, 2), 0.0385, bevel=0.0006)   # trap door seam
            g.xcyl('steel', 0.0018, 0.041, (0, -0.07, 0.3035), 10)                                         # door hinge pin
            for sx in (-1, 1): g.screw(sx * 0.0195, -0.004, 0.314, 0.0022)
            g.lathe('steel', [(0.0605, 0.0042), (0.0575, 0.0042)], y=0.006, seg=16)                         # stock screw head
        if HQ2:   # moulding seam along both sides, butt plate screw recess
            g.slots(st, lambda g: [g.prof('poly', [(0.075, -0.0125), (0.302, -0.0125), (0.302, -0.0137), (0.075, -0.0137)], 0.0012, x=sx * 0.018) for sx in (-1, 1)])
        g.prof('steel', fillet([(0.278, -0.08), (0.294, -0.084), (0.294, -0.09), (0.278, -0.086)], 0.0015, 2), 0.006, bevel=0.0005)   # swivel base
        g.lathe('steel', [(0.0, 0.0105), (0.0, 0.0125), (0.003, 0.0125), (0.003, 0.0105), (0.0, 0.0105)], seg=20, cap=False) if False else None
        sw = g.prof('steel', [(0.272, -0.089), (0.3, -0.093), (0.3, -0.103), (0.272, -0.099)], 0.003, bevel=0.0006)       # swivel loop
        if HQ2: g.slots(sw, lambda g: g.prof('poly', fillet([(0.276, -0.0915), (0.296, -0.0945), (0.296, -0.1005), (0.276, -0.0975)], 0.0015, 2), 0.01))
    else:
        # buffer tube + M4 collapsible stock
        g.tube('metal', 0.0145, 0.06, 0.25, y=0.006, seg=20)
        g.lathe('metal', [(0.06, 0.018), (0.068, 0.018), (0.068, 0.0145)], y=0.006, seg=20)   # castle nut
        st = g.prof('poly', [(0.15, 0.024), (0.28, 0.03), (0.282, -0.066), (0.262, -0.067), (0.233, -0.058), (0.183, -0.04), (0.15, -0.026)], 0.03, bevel=0.003, segs=3)
        pad = g.prof('rubber', [(0.278, 0.032), (0.292, 0.032), (0.294, -0.07), (0.28, -0.07)], 0.034, bevel=0.003)
        g.box('steel', (0.012, 0.006, 0.02), (0, -0.022, 0.19), 0.0008)                    # adjustment lever
        if HQ2:
            def win(g):   # side lightening pockets, sling slot through the toe
                for sx in (-1, 1):
                    g.prof('poly', fillet([(0.2, 0.016), (0.252, 0.02), (0.254, -0.008), (0.2, -0.008)], 0.004, 3), 0.008, x=sx * 0.0155)
                    g.prof('poly', fillet([(0.236, -0.026), (0.256, -0.026), (0.257, -0.052), (0.246, -0.044)], 0.003, 3), 0.008, x=sx * 0.0155)
                g.prof('poly', fillet([(0.266, -0.052), (0.274, -0.052), (0.274, -0.062), (0.266, -0.062)], 0.0015, 2), 0.04)
            g.slots(st, win)
            g.slots(pad, lambda g: [g.box('poly', (0.04, 0.0016, 0.006), (0, 0.024 - k * 0.0075, 0.2955), 0) for k in range(13)])
            g.box('steel', (0.004, 0.009, 0.009), (-0.016, -0.004, 0.24), 0.0008); g.xcyl('steel', 0.004, 0.003, (-0.0175, -0.004, 0.24), 18)   # QD cup
    if stock != 'a2': g.box('steel', (0.006, 0.01, 0.006), (0.0, -0.068, 0.272), 0.0005)                 # sling loop
    # irons: folding rear BUIS or an A2 carry handle (front post lives on the gas block)
    if carry:   # its own part: the game shows it only with iron sights and aims through its aperture (anch carryEye)
        g.use('carry', (0, 0, 0)); a2_carry(g); g.use('irons')
    else:
        g.use('irons')
        g.prof('metal', [(0.03, 0.0375), (0.0, 0.0375), (0.004, 0.05), (0.012, 0.074), (0.022, 0.074), (0.03, 0.05)], 0.02, bevel=0.0012)
        if HQ2:
            ap = g.prism('metal', fillet([(-0.0075, 0.069), (0.0075, 0.069), (0.0075, 0.084), (-0.0075, 0.084)], 0.003, 3), 0.015, 0.019, 0.0004)
            g.slots(ap, lambda g: g.lathe('poly', [(0.024, 0.0012), (0.01, 0.0012)], y=0.077, seg=14))
            g.screw(0.012, 0.052, 0.016, 0.0034)
            k = g.xcyl('metal', 0.0048, 0.004, (0.0125, 0.052, 0.016), 24)
            g.slots(k, lambda g: [g.box('poly', (0.006, 0.0008, 0.0012), (0.0125 + 0.0, 0.052 + math.sin(a) * 0.0049, 0.016 + math.cos(a) * 0.0049), 0, rx=-a) for a in [i / 16 * math.tau for i in range(16)]])
        else:
            g.xcyl('metal', 0.006, 0.004, (0, 0.077, 0.017)); g.xcyl('poly', 0.0018, 0.005, (0, 0.077, 0.017))
    g.use('body')
    stanag(g, (0, -0.04, -0.094))


# ============================================================== AK-47
def ak47():
    # AK-47 type II (milled receiver), traced one-to-one from File:AK-47 type II noBG.png (Wikimedia Commons).
    # 870 mm overall; muzzle at z -0.545, receiver rear at 0.074, butt at 0.325. Outlines are (z, y) game metres.
    g = Gun('kv47')
    # milled receiver body (the dust cover sits on top of it)
    rec = g.prof('metal', [(-0.1775, 0.023), (-0.1775, -0.0175), (-0.1285, -0.0185), (-0.1265, -0.024), (-0.0664, -0.0284), (0.0719, -0.0284), (0.074, -0.0266),
                           (0.074, 0.0278), (0.0706, 0.0294), (0.062, 0.031), (-0.153, 0.031), (-0.155, 0.023)], 0.0245, bevel=0.0012)
    if HQ2:
        def akcuts(g):
            for sx in (-1, 1):
                g.box('poly', (0.004, 0.0167, 0.080), (sx * 0.0122, -0.0058, -0.1325), 0.002)        # lightening cut over the magazine
            g.box('poly', (0.006, 0.0095, 0.062), (0.0122, 0.0098, -0.077), 0)                       # ejection port (right)
            g.box('poly', (0.0245, 0.003, 0.012), (0, -0.0285, -0.03), 0)                            # trigger slot underneath
        g.slots(rec, akcuts)
        g.prof('steel', [(-0.105, 0.003), (-0.05, 0.003), (-0.05, 0.0135), (-0.105, 0.0135)], 0.0016, x=0.0112, bevel=0.0003)   # bolt in the port
    for z, y in ((-0.0033, -0.0192), (-0.0425, -0.0117), (-0.0575, -0.015), (0.02, 0.006), (-0.145, -0.009), (-0.165, -0.009), (0.06, -0.012)):
        for sx in (-1, 1): g.xcyl('steel', 0.0024 if z > -0.07 and z < 0.0 else 0.0019, 0.0014, (sx * 0.0124, y, z), 14)    # pins + rivet heads
    # stamped dust cover with its pressed rib and stepped skirt
    dc = [(-0.153, 0.020), (-0.117, 0.020), (-0.113, 0.0125), (0.05, 0.0125), (0.068, 0.0205), (0.068, 0.029), (0.0619, 0.0378), (0.0551, 0.0441), (0.0532, 0.0449), (-0.153, 0.0464)]
    g.prof('metal', dc, 0.0262, bevel=0.0016, segs=3)
    g.box('metal', (0.0272, 0.0016, 0.196), (0, 0.031, -0.05), 0.0005)                               # pressed rib along each side
    g.box('steel', (0.007, 0.006, 0.006), (0, 0.0262, 0.071), 0.0006)                                  # cover latch (recoil spring guide)
    # bolt carrier handle (right) + safety / selector lever (right)
    g.prism('steel', [(0.0, -0.003), (0.016, -0.003), (0.016, 0.003), (0.0, 0.003)], -0.113, -0.103, 0.0012, x=0.0125, y=0.0185)
    g.xcyl('steel', 0.0036, 0.008, (0.03, 0.0185, -0.108), 16)
    g.prof('steel', [(-0.068, 0.0045), (-0.064, 0.0125), (0.052, 0.018), (0.064, 0.0185), (0.067, 0.014), (0.064, 0.009), (0.052, 0.0105), (-0.055, 0.0035)], 0.0024, x=0.0138, bevel=0.0004)
    g.xcyl('steel', 0.0042, 0.003, (0.0142, 0.0135, 0.062), 18)                                       # lever pivot
    # trigger guard (traced), trigger, magazine catch
    g.prof('steel', [(0.0112, -0.0285), (0.0109, -0.0378), (0.0085, -0.0424), (0.0085, -0.0459), (0.0101, -0.049), (0.0044, -0.0559), (0.0021, -0.057), (-0.0093, -0.0574),
                     (-0.0351, -0.0563), (-0.0388, -0.055), (-0.0415, -0.0526), (-0.0424, -0.0509), (-0.042, -0.0285), (-0.045, -0.0285), (-0.0444, -0.0508),
                     (-0.0426, -0.054), (-0.0409, -0.0558), (-0.0348, -0.0576), (-0.0056, -0.0596), (0.0029, -0.0592), (0.0064, -0.0573), (0.0091, -0.0545),
                     (0.0104, -0.052), (0.013, -0.0505), (0.013, -0.0285)], 0.0075, bevel=0.0007)
    g.prof('steel', [(0.0068, -0.0285), (0.0045, -0.036), (-0.0015, -0.0425), (-0.0085, -0.0465), (-0.0155, -0.0488), (-0.0165, -0.0478), (-0.0105, -0.045),
                     (-0.004, -0.0405), (0.0005, -0.0345), (0.0022, -0.0285)], 0.0055, bevel=0.0006)   # trigger blade
    g.prof('steel', [(-0.0604, -0.0285), (-0.0613, -0.0366), (-0.0613, -0.0435), (-0.06, -0.0471), (-0.0565, -0.0499), (-0.055, -0.058), (-0.0538, -0.0615),
                     (-0.0528, -0.0614), (-0.0536, -0.0503), (-0.0483, -0.0488), (-0.0473, -0.0503), (-0.045, -0.0503), (-0.045, -0.0285)], 0.012, bevel=0.0007)   # mag catch
    g.xcyl('steel', 0.002, 0.0135, (0, -0.042, -0.054), 12)                                             # catch pin
    # pistol grip (traced: the real AK-47 laminated grip)
    gp = g.prof('wood', [(0.0112, -0.0285), (0.0705, -0.0285), (0.07, -0.0383), (0.0661, -0.0498), (0.0661, -0.0549), (0.0711, -0.0699), (0.0835, -0.0989),
                         (0.0862, -0.1082), (0.0862, -0.1121), (0.084, -0.1175), (0.0804, -0.1228), (0.0767, -0.1259), (0.066, -0.1305), (0.0509, -0.1301),
                         (0.0466, -0.1281), (0.0445, -0.1249), (0.043, -0.1136), (0.0384, -0.1005), (0.0256, -0.0704), (0.019, -0.0579), (0.0122, -0.0503),
                         (0.0109, -0.0378)], 0.03, bevel=0.0045, segs=4)
    if HQ2:
        g.xcyl('steel', 0.0034, 0.0305, (0, -0.093, 0.062), 16)                                       # grip screw nut
        for k in range(7): g.box('wood', (0.0305, 0.0009, 0.0016), (0, -0.06 - k * 0.0075, 0.03 + k * 0.0036), 0.0002, rx=0.36)   # pressed grip lines
    # rear sight block (traced), tangent leaf + slider
    g.prof('metal', [(-0.155, 0.0495), (-0.155, 0.0001), (-0.2219, 0.0001), (-0.2219, 0.0471), (-0.2204, 0.0486), (-0.22, 0.0525), (-0.201, 0.0519),
                     (-0.1876, 0.0525), (-0.1715, 0.0499), (-0.1626, 0.0495)], 0.0255, bevel=0.0015)
    g.use('irons')
    g.prof('metal', [(-0.1518, 0.0589), (-0.1533, 0.0531), (-0.1626, 0.0495), (-0.2099, 0.0492), (-0.2099, 0.0549), (-0.2083, 0.0561), (-0.2039, 0.0565),
                     (-0.1883, 0.0557), (-0.1731, 0.0557), (-0.1568, 0.0545), (-0.1558, 0.0575), (-0.1541, 0.0591)], 0.0165, bevel=0.0006)   # leaf
    for zz in (-0.1535, -0.1525): g.box('metal', (0.0045, 0.0045, 0.0012), (0.0055 if zz > -0.153 else -0.0055, 0.0592, zz), 0.0002)   # notch ears
    g.prof('steel', [(-0.172, 0.0545), (-0.161, 0.0545), (-0.1621, 0.0569), (-0.1664, 0.0584), (-0.1688, 0.058), (-0.172, 0.0565)], 0.019, bevel=0.0005)   # slider
    g.xcyl('steel', 0.0028, 0.0055, (0.0118, 0.0565, -0.1665), 14)                                     # slider button
    for k in range(9): g.box('steel', (0.0166, 0.0004, 0.0006), (0, 0.0559, -0.2075 + k * 0.0045), 0)   # range marks
    g.use('body')
    g.xcyl('steel', 0.0035, 0.028, (0, 0.045, -0.208), 16)                                             # leaf hinge pin
    # gas tube + upper handguard (wood, metal end caps)
    gt = g.tube('metal', 0.0084, -0.2215, -0.418, y=0.0372, seg=18)
    if HQ2:
        if gt:
            def vents(g):
                g.box('poly', (0.03, 0.0045, 0.012), (0, 0.0392, -0.344), 0.0015)
                for k in range(5): g.xcyl('poly', 0.0021, 0.03, (0, 0.0395, -0.356 - k * 0.0072), 12)
            g.slots(gt, vents)
    g.prism('wood', [(-0.0158, 0.0262), (0.0158, 0.0262), (0.0168, 0.036), (0.0135, 0.0465), (0.0072, 0.052), (-0.0072, 0.052), (-0.0135, 0.0465), (-0.0168, 0.036)],
            -0.3315, -0.2265, 0.003, segs=3)
    g.lathe('steel', [(-0.2215, 0.0118), (-0.2265, 0.0118)], y=0.0392, seg=20)                         # rear cap
    g.lathe('steel', [(-0.3315, 0.0105), (-0.337, 0.0098)], y=0.0372, seg=20)                          # front cap
    # lower handguard (traced: palm swell, the gaps under the gas tube), ferrule + retainer
    g.prof('wood', [(-0.1855, 0.0262), (-0.1855, -0.0159), (-0.186, -0.0195), (-0.1896, -0.0224), (-0.1964, -0.0224), (-0.2186, -0.0159), (-0.2579, -0.0146),
                    (-0.3234, -0.0093), (-0.329, -0.0078), (-0.3325, -0.0076), (-0.3325, 0.0262), (-0.3236, 0.0236), (-0.31, 0.0216), (-0.24, 0.0216), (-0.2315, 0.0256)], 0.037, bevel=0.0055, segs=4)
    g.prof('steel', [(-0.1775, 0.023), (-0.1855, 0.023), (-0.1855, -0.0137), (-0.1775, -0.0137)], 0.031, bevel=0.0008)   # rear ferrule
    g.prof('steel', [(-0.3315, 0.0255), (-0.3465, 0.0255), (-0.3465, -0.0035), (-0.3315, -0.0055)], 0.026, bevel=0.0012)   # front retainer
    if HQ2:
        g.prof('steel', [(-0.3335, 0.0), (-0.343, 0.0), (-0.3445, -0.0085), (-0.3355, -0.009)], 0.003, x=0.0145, bevel=0.0004)   # retainer lever
        g.xcyl('steel', 0.0024, 0.029, (0, 0.012, -0.339), 12)
    # barrel, gas block with bayonet lug, front sight (traced), thread protector
    barrel(g, -0.183, -0.531, r=0.0071)
    gb = g.prof('metal', [(-0.405, 0.0445), (-0.405, -0.0035), (-0.4101, -0.0035), (-0.412, -0.0057), (-0.4175, -0.0057), (-0.4196, -0.0035), (-0.4449, -0.003),
                          (-0.4449, 0.0174), (-0.4399, 0.0205), (-0.4321, 0.0228), (-0.4268, 0.027), (-0.4226, 0.0322), (-0.4199, 0.0385), (-0.4142, 0.0445)], 0.0215, bevel=0.0014)
    if HQ2:
        g.xcyl('steel', 0.0028, 0.0225, (0, 0.0062, -0.433), 14); g.xcyl('steel', 0.0024, 0.0225, (0, 0.0062, -0.415), 12)   # block pins
        g.box('steel', (0.006, 0.006, 0.014), (0, -0.0062, -0.412), 0.0006)                                  # bayonet lug
    fs = g.prof('metal', [(-0.5271, 0.0611), (-0.5178, 0.0611), (-0.5134, 0.0579), (-0.513, 0.0536), (-0.5149, 0.0505), (-0.5018, 0.0246), (-0.5018, 0.0188),
                          (-0.498, 0.0181), (-0.498, -0.003), (-0.5165, -0.003), (-0.5174, -0.0039), (-0.5266, -0.0039), (-0.5291, -0.001), (-0.5291, 0.0041),
                          (-0.5329, 0.0039), (-0.5329, 0.0212), (-0.531, 0.0219), (-0.5302, 0.0516), (-0.5315, 0.0566), (-0.531, 0.0584)], 0.02, bevel=0.0012)
    if HQ2:
        def fsw(g):
            g.box('poly', (0.03, 0.0109, 0.0178), (0, 0.0298, -0.5183), 0.002)                  # the window under the post
            g.box('poly', (0.0112, 0.03, 0.0112), (0, 0.06, -0.522), 0)                          # gap between the protective ears
        g.slots(fs, fsw)
        g.xcyl('steel', 0.0048, 0.0215, (0, 0.0455, -0.5233), 18)                                # windage drum
    g.box('steel', (0.0024, 0.016, 0.0028), (0, 0.0505, -0.522), 0.0003)                          # front post
    g.lathe('steel', [(-0.531, 0.0089), (-0.5348, 0.0089), (-0.5355, 0.0062), (-0.5398, 0.0062), (-0.5426, 0.0076), (-0.5446, 0.0068), (-0.545, 0.0046)], y=BORE, seg=22)   # thread protector
    g.lathe('steel', [(-0.183, 0.0025), (-0.525, 0.0025)], x=0, y=-0.0013, seg=10)                # cleaning rod
    g.lathe('steel', [(-0.5245, 0.0034), (-0.5285, 0.0034)], x=0, y=-0.0013, seg=12)               # rod head
    # stock tang + fixed wooden stock (traced) + steel butt plate + sling loop (left)
    g.prof('steel', [(0.0715, 0.0275), (0.084, 0.0125), (0.0985, 0.0105), (0.0985, -0.0312), (0.0715, -0.0284)], 0.0285, bevel=0.0012)
    g.prof('wood', [(0.0832, 0.0121), (0.0865, 0.0124), (0.1028, 0.01), (0.1291, 0.0041), (0.1562, -0.0001), (0.1655, 0.0003), (0.1756, 0.0054), (0.1821, 0.0069),
                    (0.3042, -0.0136), (0.3195, -0.0168), (0.3005, -0.1225), (0.2949, -0.1224), (0.2338, -0.0914), (0.1791, -0.0674), (0.1544, -0.0554),
                    (0.0974, -0.0332), (0.0955, -0.0314), (0.0831, -0.0294)], 0.036, bevel=0.0045, segs=4)
    g.prof('steel', [(0.3195, -0.0168), (0.3212, -0.0168), (0.3245, -0.0208), (0.3249, -0.0251), (0.3218, -0.0339), (0.3156, -0.0671), (0.3129, -0.0776),
                     (0.3079, -0.116), (0.3059, -0.1215), (0.3022, -0.1235), (0.3005, -0.1225)], 0.037, bevel=0.0012)
    if HQ2:
        for y, z in ((-0.03, 0.3196), (-0.104, 0.3062)): g.lathe('steel', [(z + 0.003, 0.0024), (z + 0.0036, 0.0016)], y=y, seg=12)   # butt plate screws
        g.prof('steel', [(0.3165, -0.044), (0.3205, -0.044), (0.3175, -0.064), (0.3135, -0.064)], 0.026, bevel=0.0005)   # trap door
        g.prof('steel', [(0.118, -0.006), (0.146, -0.013), (0.146, -0.02), (0.118, -0.013)], 0.0015, x=-0.0182, bevel=0.0003)   # sling plate (left)
        g.xcyl('steel', 0.0025, 0.004, (-0.0192, -0.012, 0.132), 12)
        sl = [(0.120 + 0.016 * math.cos(a) * 0.55, -0.026 + 0.016 * math.sin(a)) for a in [k / 16 * math.tau for k in range(16)]]
        for k in range(16):
            a, b = sl[k], sl[(k + 1) % 16]
            g.box('steel', (0.0024, 0.0024, math.dist(a, b) + 0.0008), (-0.0212, (a[1] + b[1]) / 2 - 0.0, (a[0] + b[0]) / 2 + 0.013), 0.0002, rx=math.atan2(b[1] - a[1], -(b[0] - a[0])))
    # curved 30-round slab-sided magazine (traced) with its pressed ribs
    py, pz = -0.026, -0.097
    g.use('mag', (0, py, pz))
    back = [(-0.066, -0.024), (-0.0675, -0.0348), (-0.0699, -0.0363), (-0.0764, -0.061), (-0.0841, -0.0811), (-0.0935, -0.1006), (-0.1078, -0.1238),
            (-0.1245, -0.1451), (-0.1424, -0.1634), (-0.1758, -0.1898), (-0.1785, -0.1905)]
    front = [(-0.1266, -0.0241), (-0.1309, -0.042), (-0.1445, -0.0739), (-0.1584, -0.0951), (-0.1716, -0.111), (-0.1865, -0.1251), (-0.2094, -0.1414), (-0.2026, -0.1559)]
    g.prof('metal', back + [(-0.1829, -0.1861)] + front[::-1], 0.0255, bevel=0.0022, segs=3)
    for f in (0.2, 0.45, 0.7): rib_between(g, 'metal', back[2:-2], front[1:-1], f, 0.04, 0.96, 0.0042, 0.0275, n=16)
    g.prof('metal', [(-0.068, -0.03), (-0.126, -0.03), (-0.1275, -0.036), (-0.0688, -0.036)], 0.0275, bevel=0.0008)          # top reinforcing band
    g.prof('steel', [(-0.1772, -0.1875), (-0.2014, -0.1545), (-0.2036, -0.1561), (-0.1795, -0.1905)], 0.028, bevel=0.001)   # floor plate
    g.prof('steel', [(-0.123, -0.0241), (-0.135, -0.0241), (-0.135, -0.031), (-0.1285, -0.031)], 0.012, bevel=0.0006)          # front locking lug
    g.prof('steel', [(-0.066, -0.0241), (-0.0605, -0.0262), (-0.0605, -0.033), (-0.0675, -0.0348)], 0.012, bevel=0.0005)       # rear catch lug
    if HQ2:
        for sx in (-1, 1): g.prof('metal', [(-0.068, -0.0205), (-0.122, -0.0205), (-0.118, -0.0165), (-0.072, -0.0165)], 0.003, x=sx * 0.0092, bevel=0.0006)   # feed lips
        cy = -0.0155
        g.lathe('brass', [(-0.07, 0.0055), (-0.108, 0.0058), (-0.112, 0.0052), (-0.116, 0.0042), (-0.121, 0.004)], y=cy, seg=18)
        g.lathe('steel', [(-0.121, 0.004), (-0.132, 0.0036), (-0.139, 0.002), (-0.142, 0.0004)], y=cy, seg=14)
    g.use('body')
    g.anch = dict(hand_r=[0, -0.082, 0.045], hand_l=[0, -0.006, -0.285], len=0.545, muzzleY=BORE, sightY=0.056, railY=0.047, opticZ=-0.07, adsZ=-0.32,
                  barrelR=0.0095, underY=-0.016, underZ=-0.3, laser=[0.03, 0.0, -0.32], stockZ=0.074, stockY=0.0, magDir=[0, -1, 0.15], magReach=0.18)
    return g.save()

# ============================================================== GLOCK 17
def glock(gid='sidearm', auto=False):
    g = Gun(gid)
    # frame
    g.prof('poly', [(0.04, 0.02), (-0.13, 0.02), (-0.13, 0.008), (-0.06, 0.006), (-0.052, -0.004), (0.004, -0.004), (0.012, 0.004), (0.04, 0.006)], 0.028, bevel=0.0022)
    g.prof('poly', [(-0.058, 0.006), (-0.062, -0.014), (-0.056, -0.028), (0.0, -0.028), (0.006, -0.016), (-0.008, -0.022), (-0.046, -0.022), (-0.05, 0.004)], 0.012, bevel=0.0015)   # square trigger guard
    if HQ2:   # grip with finger grooves on the front strap, thick rounded sides
        gp = spline([(0.0, -0.01), (0.0, 0.006), (0.044, 0.006), (0.053, -0.006), (0.066, -0.05), (0.078, -0.098), (0.072, -0.109), (0.034, -0.111), (0.03, -0.098), (0.026, -0.088), (0.029, -0.08), (0.023, -0.068), (0.026, -0.06), (0.02, -0.05), (0.012, -0.04), (0.006, -0.03)], 3)
        gr = g.prof('poly', gp[:-1], 0.03, bevel=0.0055, segs=4, angle=30)
        g.prof('poly', [(0.048, 0.0), (0.06, -0.006), (0.066, -0.03), (0.054, -0.024)], 0.031, bevel=0.002)      # beavertail
        g.slots(gr, lambda g: g.box('poly', (0.012, 0.01, 0.016), (0, -0.104, 0.064), 0))   # magwell opening at the bottom
    else:
        g.prof('poly', [(0.0, 0.006), (0.044, 0.006), (0.052, -0.004), (0.078, -0.098), (0.072, -0.108), (0.034, -0.11), (0.02, -0.06), (0.006, -0.04), (0.0, -0.01)], 0.03, bevel=0.003, segs=3)  # grip
        g.prof('poly', [(0.048, 0.0), (0.06, -0.006), (0.066, -0.03), (0.054, -0.024)], 0.031, bevel=0.002)      # beavertail
        for i in range(5): g.box('poly', (0.0315, 0.0018, 0.022), (0, -0.04 - i * 0.012, 0.043 + i * 0.0045), 0, rx=0.24)
    g.prof('steel', [(-0.03, -0.004), (-0.032, -0.02), (-0.026, -0.021), (-0.024, -0.004)], 0.005, bevel=0.0005)  # trigger
    if HQ2:
        fr = [o for o in g.col.objects if o.name.startswith('body__poly')]
        g.slots(fr[0], lambda g: [g.box('poly', (0.034, 0.004, 0.004), (0, 0.006, -0.085 - i * 0.012), 0) for i in range(3)])
        g.box('steel', (0.002, 0.008, 0.0016), (0, -0.012, -0.027), 0.0002)                     # trigger safety blade
        g.prof('poly', [(0.0, -0.002), (0.012, -0.004), (0.012, -0.012), (0.002, -0.01)], 0.0025, x=0.0148, bevel=0.0005)   # mag catch
    else:
        for i in range(3): g.box('poly', (0.029, 0.003, 0.004), (0, 0.004, -0.085 - i * 0.012), 0)          # accessory rail slots
    g.xcyl('steel', 0.0018, 0.0285, (0, 0.012, -0.03)); g.xcyl('steel', 0.0018, 0.0285, (0, -0.0, 0.01))
    g.box('steel', (0.004, 0.003, 0.012), (0.0145, 0.016, -0.04), 0.0004)                  # slide stop
    # slide (moves)
    g.use('slide', (0, 0, 0))
    sl = g.prof('metal', [(0.042, 0.02), (0.042, 0.046), (0.036, 0.05), (-0.138, 0.05), (-0.146, 0.044), (-0.146, 0.02)], 0.0255, bevel=0.0018)
    top = g.prism('metal', [(-0.0127, 0.0), (0.0127, 0.0), (0.0127, 0.004), (0.009, 0.0072), (-0.009, 0.0072), (-0.0127, 0.004)], -0.14, 0.038, 0.0008, y=0.044)  # top chamfer
    if HQ2:
        def serr(g):
            for i in range(8):
                for sx in (-1, 1): g.box('poly', (0.0022, 0.024, 0.0019), (sx * 0.0128, 0.033, 0.035 - i * 0.004), 0, ry=sx * 0.25)
            g.box('poly', (0.0115, 0.014, 0.032), (0.0045, 0.047, -0.03), 0)            # ejection port
            g.lathe('poly', [(-0.15, 0.0062), (-0.12, 0.0062)], y=0.032, seg=20)         # muzzle opening
            g.box('poly', (0.0019, 0.0062, 0.0022), (0.0128, 0.042, -0.018), 0)          # extractor cut
        g.slots(sl, serr)
        g.slots(top, lambda g: g.box('poly', (0.0115, 0.014, 0.032), (0.0045, 0.047, -0.03), 0))
        g.box('steel', (0.0098, 0.0122, 0.03), (0.0035, 0.0425, -0.03), 0.0006)                  # barrel hood
        b = g.lathe('steel', [(-0.013, 0.0063), (-0.146, 0.0058)], y=0.032, seg=20)
        g.bore(b, -0.146, 0.0026, 0.02, y=0.032)
        g.box('steel', (0.0016, 0.004, 0.016), (0.0129, 0.042, -0.012), 0.0003)                  # extractor
        g.prof('steel', [(0.042, 0.024), (0.0425, 0.024), (0.0425, 0.044), (0.042, 0.044)], 0.012, bevel=0.0002)   # slide cover plate
    else:
        for i in range(7): g.box('poly', (0.0262, 0.022, 0.0022), (0, 0.033, 0.034 - i * 0.0045), 0)               # rear serrations
        g.box('steel', (0.0008, 0.012, 0.03), (0.0128, 0.04, -0.03), 0)                         # ejection port
        g.box('steel', (0.01, 0.012, 0.03), (0.004, 0.043, -0.03), 0.0006)                      # barrel hood
        g.lathe('steel', [(-0.146, 0.0055), (-0.148, 0.0055)], y=0.032, seg=14)
        g.lathe('poly', [(-0.1475, 0.0035), (-0.149, 0.0035)], y=0.032, seg=12)
    g.use('irons', None)
    g.prof('steel', [(0.034, 0.05), (0.022, 0.05), (0.024, 0.053), (0.032, 0.053)], 0.018, bevel=0.0005)   # rear sight base
    for sx in (-0.0055, 0.0055): g.prof('steel', [(0.033, 0.053), (0.023, 0.053), (0.024, 0.0595), (0.032, 0.0595)], 0.006, x=sx, bevel=0.0004)   # notch posts
    g.box('rubber', (0.0018, 0.0018, 0.001), (0.0055, 0.057, 0.0225), 0); g.box('rubber', (0.0018, 0.0018, 0.001), (-0.0055, 0.057, 0.0225), 0)
    g.prof('steel', [(-0.13, 0.05), (-0.138, 0.05), (-0.137, 0.058), (-0.131, 0.058)], 0.004, bevel=0.0004)   # front sight
    g.use('mag', (0, -0.108, 0.064))
    if auto:
        g.prof('poly', [(0.064 + 0.018, -0.108 + 0.004), (0.064 - 0.02, -0.108 + 0.004), (0.064 - 0.028, -0.108 - 0.06), (0.064 + 0.008, -0.108 - 0.064)], 0.026, bevel=0.002)
    g.prof('poly', [(0.064 + 0.02, -0.104), (0.064 - 0.024, -0.104), (0.064 - 0.026, -0.112), (0.064 + 0.022, -0.112)], 0.032, bevel=0.0018)
    g.use('body')
    if auto:   # Glock 18 selector on the slide's rear and compensator cuts
        g.use('slide'); g.box('steel', (0.006, 0.006, 0.006), (-0.008, 0.035, 0.044), 0.0004)
        for i in range(3): g.box('poly', (0.006, 0.004, 0.006), (0, 0.05, -0.122 + i * 0.008), 0)
        g.use('body')
    g.anch = dict(hand_r=[0, -0.05, 0.045], len=0.15, muzzleY=0.032, sightY=0.059, railY=0.05, opticZ=0.0, adsZ=-0.28, barrelR=0.006,
                  underY=0.0, underZ=-0.1, laser=[0, -0.006, -0.1], magDir=[0, -1, 0.2], magReach=0.04, pistol=1)
    return g.save()

import sys
WHICH = globals().get('ONLY', None)
res = {}
for f in (m4a1, mk18, m16a4, ak47, glock):
    if WHICH and f.__name__ not in WHICH: continue
    try: res[f.__name__] = f()
    except Exception as e:
        import traceback; traceback.print_exc(); res[f.__name__] = 'ERR ' + str(e)
print('BATCH A', res)
json.dump(res, open(os.path.join(OUT, 'batch_a.json'), 'w'))
