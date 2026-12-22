# ASHFALL HQ guns, batch C: SMGs and machine guns
import os, math, json
exec(open(os.path.join(os.path.expanduser('~'), 'Documents', 'ashfall', 'hq', 'hqparts.py')).read(), globals())
def A(**k):
    a = dict(muzzleY=BORE, adsZ=-0.27, stockY=0.006, magDir=[0, -1, 0], magReach=0.16, magStyle='straight'); a.update(k); return a
def curved_mag(g, piv, L=0.12, bend=0.035, w=0.022, d=0.034, m='metal'):
    g.use('mag', piv); px, py, pz = piv
    pts = [(d * 0.6, 0.004), (-d * 0.6, 0.004), (-d * 0.6 - bend * 0.5, -L * 0.5), (-d * 0.6 - bend, -L), (d * 0.5 - bend, -L - 0.006), (d * 0.55 - bend * 0.45, -L * 0.5)]
    g.prof(m, [(pz + z, py + y) for z, y in pts], w, bevel=0.0016)
    g.prof('poly', [(pz + d * 0.5 - bend, py - L - 0.004), (pz - d * 0.65 - bend, py - L + 0.002), (pz - d * 0.66 - bend, py - L - 0.008), (pz + d * 0.52 - bend, py - L - 0.014)], w + 0.004, bevel=0.0014)
    g.use('body')
def straight_mag(g, piv, L=0.11, w=0.022, d=0.034, m='poly', rake=0.004):
    g.use('mag', piv); px, py, pz = piv
    g.prof(m, [(pz + z, py + y) for z, y in [(d * 0.55, 0.004), (-d * 0.55, 0.004), (-d * 0.55 - rake, -L), (d * 0.55 - rake, -L)]], w, bevel=0.0016)
    g.prof('poly', [(pz + d * 0.58 - rake, py - L + 0.002), (pz - d * 0.6 - rake, py - L + 0.002), (pz - d * 0.6 - rake, py - L - 0.008), (pz + d * 0.58 - rake, py - L - 0.008)], w + 0.004, bevel=0.0014)
    g.use('body')
def hk_grip(g, m='poly'):
    g.prof(m, [(-0.055, -0.024), (0.04, -0.024), (0.04, -0.034), (0.068, -0.108), (0.06, -0.118), (0.036, -0.12), (0.02, -0.07), (0.004, -0.048), (-0.05, -0.048), (-0.058, -0.03)], 0.026, bevel=0.0028, segs=3)
    g.prof(m, [(-0.04, -0.048), (-0.044, -0.06), (0.0, -0.06), (0.004, -0.05)], 0.02, bevel=0.002)
    g.prof('steel', [(-0.022, -0.026), (-0.024, -0.044), (-0.019, -0.045), (-0.016, -0.028)], 0.004, bevel=0.0004)
    g.prof('steel', [(0.004, -0.026), (0.016, -0.03), (0.014, -0.034), (0.002, -0.031)], 0.003, x=-0.014, bevel=0.0003)   # selector

def mp5(gid='viper', sd=False):
    """HK MP5A3 (and the integrally suppressed SD3), traced one to one from File:MP5side.png (Wikimedia Commons):
    490 mm with the stock in, muzzle at z -0.375; the A3 stock is drawn pulled out (660 mm). Stamped tube receiver,
    cocking tube over the barrel with the left-side handle, slim handguard, hooded front post, rotary drum rear sight,
    polymer trigger housing with the ambidextrous selector, paddle + push-button mag release, curved 30-round magazine."""
    g = Gun(gid)
    # receiver: flat sides, rounded top (a flattened tube), end cap at the back, magwell under the front
    rec = g.prof('metal', [(-0.1399, 0.031), (-0.1399, -0.0241), (-0.1364, -0.0241), (-0.136, -0.0331), (-0.1378, -0.0338), (-0.1378, -0.0361),
                           (-0.1335, -0.0377), (-0.1335, -0.0418), (-0.085, -0.0418), (-0.085, -0.004), (0.062, -0.004), (0.062, 0.031)], 0.0285, bevel=0.0016, segs=3)
    top = g.tube('metal', 0.0143, -0.1399, 0.062, y=0.0303, seg=32)
    if HQ2:
        def rcuts(g):
            g.box('poly', (0.008, 0.0125, 0.052), (0.0145, 0.0185, -0.081), 0.0)            # ejection port (right)
            for i in range(4): g.ycyl('poly', 0.0026, 0.006, (0, 0.0447, -0.115 + i * 0.036), 14)   # claw-mount recesses on top
        g.slots(rec, rcuts); g.slots(top, rcuts)
        g.box('steel', (0.002, 0.0095, 0.048), (0.0106, 0.0185, -0.081), 0.0003)                 # bolt face in the port
        g.box('steel', (0.0012, 0.0026, 0.012), (0.0126, 0.0118, -0.073), 0.0002)                # extractor
    g.box('metal', (0.004, 0.006, 0.016), (0.0158, 0.022, -0.046), 0.0008)                       # brass deflector bump
    for sx in (-1, 1):   # stock strut channels pressed into the upper sides, pressed stiffening line
        g.box('metal', (0.0034, 0.0085, 0.13), (sx * 0.0152, 0.0285, 0.0), 0.0008)
        g.box('metal', (0.0018, 0.0022, 0.12), (sx * 0.0145, 0.004, -0.02), 0.0004)
    g.prof('metal', [(0.062, 0.0268), (0.0655, 0.0268), (0.072, 0.0243), (0.072, -0.0236), (0.0675, -0.0241), (0.0626, -0.0218), (0.062, -0.004)], 0.03, bevel=0.0022, segs=3)   # end cap
    # polymer trigger housing over the lower receiver, grip, guard (traced)
    g.prof('poly', [(-0.0845, -0.0418), (-0.0845, 0.002), (-0.08, 0.006), (0.0602, 0.006), (0.0626, -0.0143), (0.0626, -0.0218), (0.0568, -0.0102), (0.0471, -0.0181), (0.0316, -0.0202),
                    (0.0267, -0.0237), (0.0214, -0.0317), (0.0214, -0.0418)], 0.031, bevel=0.002, segs=3)
    gd = g.prof('poly', fillet([(-0.011, -0.0734), (-0.0174, -0.0726), (-0.0264, -0.0777), (-0.0536, -0.0782), (-0.0594, -0.0756), (-0.0637, -0.0712), (-0.0685, -0.0603),
                                (-0.0732, -0.0456), (-0.0804, -0.0448), (-0.0804, -0.0417), (-0.011, -0.0417)], 0.002, 2), 0.0155, bevel=0.0025, segs=3)
    hole = [(-0.066, -0.0451), (-0.0656, -0.0482), (-0.06, -0.0659), (-0.0579, -0.0693), (-0.0515, -0.0727), (-0.0264, -0.0722), (-0.0149, -0.0647), (-0.0149, -0.0589), (-0.0224, -0.0444), (-0.0411, -0.0427), (-0.0568, -0.0427)]
    g.slots(gd, lambda g: g.prof('poly', fillet(hole, 0.003, 2), 0.04))
    g.prof('steel', [(-0.0300, -0.044), (-0.0306, -0.0508), (-0.0306, -0.0582), (-0.0319, -0.0624), (-0.0359, -0.0673), (-0.0408, -0.0696), (-0.0418, -0.0681), (-0.0378, -0.0589),
                     (-0.0369, -0.0529), (-0.0391, -0.0451), (-0.0391, -0.044)], 0.0062, bevel=0.0008)   # trigger
    gripo = [(-0.0119, -0.0429), (0.0222, -0.0429), (0.0275, -0.0531), (0.0569, -0.1043), (0.0534, -0.1088), (0.0508, -0.1123), (0.036, -0.1223), (0.0308, -0.1249),
             (0.0174, -0.1309), (0.0124, -0.1294), (0.0137, -0.1243), (0.0137, -0.1222), (0.0029, -0.1001), (-0.0066, -0.0771), (-0.0119, -0.0732)]
    grip_trace(g, 'poly', gripo, (-0.0175, -0.04), 26, 0.099, lambda u: 0.0285 + 0.004 * min(1, u / 0.025) - 0.0015 * max(0, (u - 0.07) / 0.03), -0.042,
               checker=(0.02, 0.085, 0.0036, 0.0007), cavity=0.0)
    # ambidextrous selector (left lever + right lever), housing pins, paddle release, push-button release
    for sx in (-1, 1):
        g.xcyl('poly', 0.0068, 0.0025, (sx * 0.0165, -0.018, -0.032), 22)
        g.prof('poly', [(-0.034, -0.0145), (-0.051, -0.006), (-0.0535, -0.0085), (-0.036, -0.021)], 0.0028, x=sx * 0.0182, bevel=0.0006)
        g.xcyl('steel', 0.0028, 0.0012, (sx * 0.0158, -0.031, -0.077), 14)                    # front housing pin
        g.xcyl('steel', 0.0028, 0.0012, (sx * 0.0158, -0.004, 0.067), 14)                     # rear (stock) pin
        g.xcyl('steel', 0.0022, 0.001, (sx * 0.0147, -0.025, 0.03), 12)                       # trigger group pin
    g.prof('steel', [(-0.0855, -0.0418), (-0.0872, -0.0418), (-0.0905, -0.059), (-0.0888, -0.0598)], 0.011, bevel=0.0007)   # paddle release
    g.xcyl('poly', 0.0042, 0.003, (0.0155, -0.031, -0.0935), 16)                                 # push-button release (right)
    g.prof('metal', [(-0.1335, -0.0418), (-0.1335, -0.046), (-0.0875, -0.046), (-0.0875, -0.0418)], 0.0272, bevel=0.0008)  # magwell lip
    # cocking tube + left handle, slim handguard, front sight block with hooded post
    ct = g.tube('metal', 0.0096, -0.317, -0.1399, y=0.035, seg=24)
    if HQ2: g.slots(ct, lambda g: g.box('poly', (0.006, 0.0042, 0.13), (-0.009, 0.039, -0.212), 0))   # handle slot (left)
    g.prism('steel', [(-0.0025, -0.0025), (0.0025, -0.0025), (0.0025, 0.0025), (-0.0025, 0.0025)], -0.284, -0.275, 0.0005, x=-0.012, y=0.041)
    hd = g.xcyl('steel', 0.0026, 0.022, (-0.022, 0.047, -0.2795), 12); hd.rotation_euler[2] = 0.5
    g.ycyl('poly', 0.0062, 0.017, (-0.031, 0.051, -0.2795), 18, r2=0.0068)                      # handle knob
    hg = [(-0.1411, 0.0255), (-0.1411, -0.0241), (-0.1441, -0.0258), (-0.1511, -0.0258), (-0.2429, -0.0158), (-0.2726, -0.0133), (-0.313, -0.0089), (-0.3149, -0.0083), (-0.3149, 0.0255)]
    hgo = g.prof('poly', fillet(hg, 0.002, 2), 0.037, bevel=0.0075, segs=4)
    if HQ2: g.slots(hgo, lambda g: [g.box('poly', (0.004, 0.0018, 0.13), (sx * 0.0185, y, -0.228), 0) for y in (0.006, -0.002) for sx in (-1, 1)])   # grip lines
    fb = g.prof('metal', [(-0.3171, 0.0496), (-0.3171, 0.044), (-0.3156, 0.04), (-0.3156, -0.0037), (-0.3299, -0.0037), (-0.3299, 0.0496)], 0.026, bevel=0.0012)
    g.xcyl('steel', 0.0034, 0.0272, (0, 0.033, -0.309), 18)                                     # cocking tube cap cross bolt
    for sx in (-1, 1): g.box('steel', (0.0008, 0.0024, 0.0024), (sx * 0.0137, 0.033, -0.309), 0, rx=0.785)
    # barrel: three-lug collar, muzzle
    g.lathe('metal', [(-0.33, 0.0115), (-0.334, 0.0125), (-0.351, 0.0125), (-0.353, 0.0105)], y=BORE, seg=28)
    if not sd:
        for k in range(3): g.box('metal', (0.0058, 0.004, 0.014), (math.cos(k * 2.094 + 1.57) * 0.0135, BORE + math.sin(k * 2.094 + 1.57) * 0.0135, -0.342), 0.0005, rz=k * 2.094)
        b = g.lathe('steel', [(-0.353, 0.0079), (-0.373, 0.0079), (-0.375, 0.0072)], y=BORE, seg=24)
        if HQ2: g.bore(b, -0.375, 0.0045, 0.03, y=BORE)
        mz, length = -0.375, 0.375
    else:   # SD3: the suppressor sleeve runs from the receiver to past the front sight
        sp = g.lathe('metal', [(-0.1411, 0.0205), (-0.44, 0.0205), (-0.444, 0.0175), (-0.447, 0.0175)], y=BORE, seg=36)
        if HQ2: g.bore(sp, -0.447, 0.0055, 0.03, y=BORE)
        for i in range(3): g.lathe('steel', [(-0.43 + i * 0.004, 0.0208), (-0.432 + i * 0.004, 0.0208)], y=BORE, seg=36)
        mz, length = -0.447, 0.447
    g.use('irons')
    hz = -0.3233
    hood = g.tube('metal', 0.0098, hz + 0.0062, hz - 0.0062, y=0.059, seg=28)
    if HQ2: g.slots(hood, lambda g: g.tube('poly', 0.0077, hz + 0.01, hz - 0.01, y=0.059, seg=28))
    g.box('metal', (0.014, 0.012, 0.012), (0, 0.0525, hz), 0.0008)
    g.box('steel', (0.0018, 0.012, 0.0018), (0, 0.0585, hz), 0.0002)                             # front post
    g.prof('metal', [(-0.0431, 0.0495), (0.0015, 0.0495), (0.0015, 0.055), (-0.0431, 0.055)], 0.022, bevel=0.0008)   # rear sight base
    for sx in (-1, 1): g.prof('metal', [(-0.0404, 0.054), (0.0005, 0.054), (-0.0095, 0.0667), (-0.0256, 0.0697), (-0.0404, 0.0622)], 0.0028, x=sx * 0.0123, bevel=0.0005)   # ears
    dr = g.tube('metal', 0.0098, -0.033, -0.017, y=0.0605, seg=24)                                # rotary drum (4 apertures)
    if HQ2: g.slots(dr, lambda g: [g.tube('poly', 0.0011 + k * 0.0004, -0.04, -0.01, x=math.cos(k * 1.571) * 0.0062, y=0.0605 + math.sin(k * 1.571) * 0.0062, seg=10) for k in range(4)])
    g.xcyl('steel', 0.003, 0.004, (0.0135, 0.058, -0.0085), 14)                                    # windage screw
    g.use('body')
    g.rail(0.016, -0.13, 0.0446, w=0.0195, m='metal')
    # A3 stock pulled out: two struts in the channels, curved butt with the hook
    for sx in (-1, 1): g.prism('steel', [(-0.0018, -0.0035), (0.0018, -0.0035), (0.0018, 0.0035), (-0.0018, 0.0035)], 0.0, 0.255, 0.0006, x=sx * 0.0176, y=0.0285)
    for sx in (-1, 1): g.prism('steel', [(-0.0018, -0.003), (0.0018, -0.003), (0.0018, 0.003), (-0.0018, 0.003)], 0.235, 0.252, 0.0004, x=sx * 0.0176, y=-0.006)
    bt = [(0.0756, 0.0415), (0.087, 0.0428), (0.0985, 0.041), (0.1015, 0.0358), (0.1015, -0.0322), (0.1049, -0.0456), (0.1149, -0.0722), (0.1149, -0.0808), (0.1099, -0.0816),
          (0.089, -0.0577), (0.0756, -0.0334), (0.0736, -0.0198), (0.0736, 0.0386)]
    g.prof('steel', fillet([(z + 0.17, y) for z, y in bt], 0.003, 2), 0.04, bevel=0.0045, segs=3)
    g.prof('rubber', fillet([(0.2715, 0.034), (0.276, 0.034), (0.276, -0.031), (0.2795, -0.044), (0.2895, -0.071), (0.2895, -0.079), (0.2855, -0.079), (0.2725, -0.046), (0.2715, -0.03)], 0.002, 2), 0.042, bevel=0.0035, segs=3)
    # curved 30-round magazine (traced) with the pressed side rib
    g.use('mag', (0, -0.042, -0.112))
    front = [(-0.1335, -0.0419), (-0.1339, -0.0547), (-0.146, -0.0932), (-0.1525, -0.1092), (-0.162, -0.1261), (-0.1945, -0.1718)]
    back = [(-0.0899, -0.0419), (-0.0899, -0.0457), (-0.0944, -0.0483), (-0.0981, -0.0538), (-0.1003, -0.0728), (-0.1038, -0.0849), (-0.1141, -0.1127), (-0.121, -0.1273), (-0.1591, -0.1841), (-0.1645, -0.1863), (-0.1699, -0.1928)]
    g.prof('metal', fillet(back + front[::-1], 0.0015, 2), 0.0225, bevel=0.0018, segs=3)
    if HQ2: rib_between(g, 'metal', [(-0.0995, -0.06), (-0.1038, -0.0849), (-0.1141, -0.1127), (-0.121, -0.1273), (-0.158, -0.181)], [(-0.1339, -0.06), (-0.146, -0.0932), (-0.1525, -0.1092), (-0.162, -0.1261), (-0.188, -0.1665)], 0.5, 0.02, 0.97, 0.0045, 0.025, n=18)
    g.prof('poly', [(-0.1585, -0.1835), (-0.1699, -0.1928), (-0.1958, -0.1708), (-0.1935, -0.1695)], 0.0255, bevel=0.0012)   # floor plate
    g.prism('brass', [(-0.005, 0.0), (0.005, 0.0), (0.0045, 0.003), (-0.0045, 0.003)], -0.128, -0.096, 0.0006, y=-0.0425)       # top round
    g.use('body')
    g.anch = A(hand_r=[0, -0.08, 0.036], hand_l=[0, -0.016, -0.25 if not sd else -0.27], len=length, sightY=0.0595, railY=0.054, opticZ=-0.06,
               barrelR=0.0079 if not sd else 0.0205, underY=-0.02, underZ=-0.26, laser=[0.024, 0.0, -0.28], stockZ=0.072, magStyle='curved')
    return g.save()

def mac10():
    """MAC-10 (.45) from published sizes: receiver 267 mm, 146 mm barrel + threaded tip, 30-round mag through the grip.
    Pressed steel box with its seams, cocking knob on top in a slot (notched for the sight line), rear aperture + guarded
    front post, trigger guard IN FRONT of the grip with the sliding safety, rotary selector, retracted wire stock, front strap."""
    g = Gun('wasp'); M = 'metal'
    up = g.prof(M, fillet([(0.068, 0.034), (-0.192, 0.034), (-0.196, 0.028), (-0.196, -0.004), (0.068, -0.004)], 0.003, 2), 0.05, bevel=0.0022)
    lo = g.prof(M, fillet([(0.064, -0.002), (-0.19, -0.002), (-0.19, -0.03), (-0.072, -0.03), (-0.064, -0.027), (0.0, -0.027), (0.064, -0.02)], 0.003, 2), 0.047, bevel=0.002)
    if HQ2:
        g.slots(up, lambda g: [g.box('poly', (0.0042, 0.012, 0.17), (0, 0.036, -0.075), 0.0005),
                               g.box('poly', (0.012, 0.012, 0.012), (0, 0.036, -0.155), 0.0005)])          # cocking slot + its notch
        g.slots(lo, lambda g: [g.box('poly', (0.06, 0.0012, 0.25), (0, -0.0035, -0.06), 0)])                # upper / lower seam
    for sx in (-1, 1):
        for z in (0.05, -0.17): g.screw(sx * 0.025, 0.014, z, 0.0022)
        g.xcyl('steel', 0.0028, 0.05, (0, -0.016, 0.04), 12)
    g.ycyl('steel', 0.0062, 0.016, (0, 0.044, -0.04))                                   # cocking knob
    g.ycyl('steel', 0.0028, 0.008, (0, 0.036, -0.04))
    # grip (part of the lower: a squared tube the magazine goes up through)
    grip_loft(g, M, (-0.058, -0.026), 4, 0.1, lambda u: 0.047, lambda u: bump(u, 0.03, 0.012, 0.0018) + bump(u, 0.06, 0.012, 0.0018), lambda u: 0.034, -0.026, sq=4.0, cavity=0.0)
    for k in range(5): g.box('rubber', (0.0352, 0.0026, 0.03), (0, -0.05 - k * 0.012, -0.034 + k * 0.0008), 0.0008)   # grip panel ribs
    # trigger guard in front of the grip, trigger, sliding safety, selector
    tg = g.prof(M, fillet([(-0.058, -0.028), (-0.058, -0.058), (-0.1, -0.058), (-0.112, -0.046), (-0.112, -0.028)], 0.004, 3), 0.012, bevel=0.0012)
    if HQ2: g.slots(tg, lambda g: g.prof('poly', fillet([(-0.063, -0.031), (-0.063, -0.052), (-0.098, -0.052), (-0.106, -0.043), (-0.106, -0.031)], 0.004, 3), 0.03))
    g.prof('steel', fillet([(-0.07, -0.028), (-0.074, -0.045), (-0.068, -0.05), (-0.064, -0.03)], 0.0012, 2), 0.005, bevel=0.0004)
    g.prof('steel', [(-0.098, -0.031), (-0.108, -0.031), (-0.108, -0.036), (-0.098, -0.036)], 0.01, bevel=0.0006)
    g.xcyl('steel', 0.006, 0.004, (-0.026, -0.015, -0.078), 16); g.box('steel', (0.003, 0.004, 0.014), (-0.0285, -0.015, -0.082), 0.0005)
    # threaded barrel stub, front strap loop, wire stock retracted along the sides, butt plate
    b = g.lathe('steel', [(-0.192, 0.0106), (-0.236, 0.0106), (-0.24, 0.009)], y=BORE + 0.004, seg=20)
    for i in range(11): g.lathe('steel', [(-0.2 - i * 0.0032, 0.0106), (-0.2008 - i * 0.0032, 0.0118), (-0.2018 - i * 0.0032, 0.0118), (-0.2026 - i * 0.0032, 0.0106)], y=BORE + 0.004, seg=20)
    if HQ2: g.bore(b, -0.24, 0.0058, 0.03, y=BORE + 0.004)
    st = g.prof('rubber', fillet([(-0.168, -0.03), (-0.19, -0.03), (-0.198, -0.052), (-0.17, -0.058)], 0.004, 2), 0.026, bevel=0.002)
    if HQ2: g.slots(st, lambda g: g.prof('poly', fillet([(-0.172, -0.036), (-0.186, -0.036), (-0.191, -0.048), (-0.174, -0.051)], 0.003, 2), 0.04))
    for sx in (-1, 1): g.tube('steel', 0.0035, 0.07, -0.1, x=sx * 0.0265, y=-0.024, seg=10)
    g.prof('steel', fillet([(0.068, 0.02), (0.082, 0.02), (0.082, -0.036), (0.068, -0.036)], 0.003, 2), 0.06, bevel=0.0015)
    g.box('rubber', (0.05, 0.05, 0.004), (0, -0.008, 0.084), 0.0015)
    # irons: rear aperture block, front post between two guards
    g.use('irons')
    g.prof(M, fillet([(0.06, 0.034), (0.04, 0.034), (0.042, 0.05), (0.058, 0.05)], 0.0015, 2), 0.014, bevel=0.0008)
    g.xcyl('poly', 0.0015, 0.02, (0, 0.046, 0.05), 12)
    for sx in (-1, 1): g.prof(M, [(-0.172, 0.034), (-0.186, 0.034), (-0.184, 0.052), (-0.174, 0.052)], 0.0025, x=sx * 0.0075, bevel=0.0004)
    g.box('steel', (0.0022, 0.014, 0.003), (0, 0.042, -0.18), 0.0002)
    g.use('body')
    # 30-round .45 magazine: base out of the grip bottom
    g.use('mag', (0, -0.126, -0.034))
    g.prof(M, [(-0.0108, -0.096), (-0.0482, -0.096), (-0.0429, -0.172), (-0.0055, -0.172)], 0.0285, bevel=0.0015)
    g.prof('steel', [(-0.0033, -0.17), (-0.0453, -0.17), (-0.0448, -0.177), (-0.0028, -0.177)], 0.033, bevel=0.0012)
    g.use('body')
    g.mark_ok = {'metal', 'steel'}
    g.anch = A(hand_r=[0, -0.06, -0.035], hand_l=[0, -0.04, -0.18], len=0.24, sightY=0.046, railY=0.034, opticZ=-0.06, barrelR=0.0112, underY=-0.03, underZ=-0.15, laser=[0.026, 0.0, -0.16], stockZ=0.07, magStyle='grip', magReach=0.05)
    return g.save()

def p90():
    """FN P90, traced from a side-on photo (500 mm, muzzle z -0.26). Bullpup shell with the thumbhole and the
    front finger hole cut through, clear 50-round top magazine (rounds lie across), ring-sight housing, flash hider."""
    g = Gun('kestrel')
    lower = [(0.2399, -0.0649), (0.2376, -0.0671), (0.1136, -0.0673), (0.1114, -0.0631), (0.1025, -0.0628), (0.0443, -0.0814), (0.0401, -0.0874), (-0.0003, -0.0877), (-0.0191, -0.0848), (-0.039, -0.0769), (-0.0526, -0.0679), (-0.0691, -0.0529), (-0.0869, -0.0522), (-0.0918, -0.0541), (-0.0955, -0.0601), (-0.0955, -0.0643), (-0.0898, -0.0841), (-0.0915, -0.0881), (-0.1284, -0.0881), (-0.1442, -0.0823), (-0.1518, -0.0769), (-0.1584, -0.0701), (-0.1641, -0.0611), (-0.1671, -0.0531), (-0.1695, -0.0338), (-0.1743, -0.0291), (-0.192, -0.0283), (-0.1955, -0.0296), (-0.2001, -0.0356), (-0.2004, -0.0486), (-0.2029, -0.0503), (-0.2118, -0.0503), (-0.216, -0.0113), (-0.2079, 0.0012), (-0.2219, 0.0017), (-0.2219, 0.0041), (0.2366, 0.0041), (0.2369, -0.0337)]
    fhole = [(-0.1042, -0.0119), (-0.11, -0.0092), (-0.1186, -0.0092), (-0.1224, -0.0108), (-0.1268, -0.0143), (-0.1285, -0.0174), (-0.1349, -0.0214), (-0.1386, -0.0276), (-0.1395, -0.0336), (-0.1379, -0.0393), (-0.1339, -0.0444), (-0.1281, -0.0474), (-0.1205, -0.0477), (-0.1126, -0.0436), (-0.1094, -0.0384), (-0.0995, -0.0369), (-0.0986, -0.0208), (-0.1003, -0.0164)]
    thole = [(0.0398, -0.0279), (0.0384, -0.0211), (0.0346, -0.0147), (0.0281, -0.0092), (0.0205, -0.0068), (-0.0175, -0.0076), (-0.0251, -0.0124), (-0.028, -0.0169), (-0.0291, -0.0216), (-0.0277, -0.0302), (-0.0219, -0.0371), (0.0129, -0.0523), (0.0235, -0.0514), (0.0318, -0.0468), (0.0384, -0.0374)]
    sh = g.prof('tan', fillet(lower, 0.003, 2), 0.04, bevel=0.009, segs=4)
    stock = g.prof('tan', fillet([(0.2366, 0.0041), (0.2369, -0.0337), (0.2399, -0.0649), (0.2376, -0.0671), (0.1136, -0.0673), (0.1114, -0.0631), (0.1025, -0.0628), (0.052, -0.0785), (0.046, -0.04), (0.05, 0.0041)], 0.004, 2), 0.054, bevel=0.011, segs=4)
    hole_fn = lambda g: (g.prof('poly', fillet(fhole, 0.002, 2), 0.09), g.prof('poly', fillet(thole, 0.003, 2), 0.09))
    g.slots(sh, hole_fn); g.slots(stock, lambda g: g.prof('poly', fillet(thole, 0.003, 2), 0.09))
    g.slots(stock, lambda g: g.box('poly', (0.08, 0.0035, 0.024), (0, -0.0593, 0.204), 0))          # sling slot through the butt
    # upper receiver band under the magazine, rising into the stock behind it
    g.prof('tan', [(-0.16, 0.0041), (0.2366, 0.0041), (0.2394, 0.0487), (0.2309, 0.0512), (0.112, 0.0505), (0.108, 0.026), (-0.16, 0.022)], 0.048, bevel=0.006, segs=3)
    g.box('poly', (0.0005, 0.007, 0.075), (0.0242, 0.014, -0.0), 0.0002)                               # moulded seam line
    g.prof('poly', [(-0.158, 0.0041), (-0.2146, 0.0041), (-0.2146, 0.0452), (-0.1835, 0.0452), (-0.1771, 0.0482), (-0.158, 0.048)], 0.044, bevel=0.003, segs=3)   # barrel housing under the sight
    # front: barrel collar + flash hider (slotted), front sight post under the housing
    g.lathe('poly', [(-0.2, 0.0155), (-0.214, 0.0155), (-0.216, 0.0125)], y=BORE, seg=24)
    fh = g.lathe('metal', [(-0.214, 0.0098), (-0.2585, 0.0098), (-0.26, 0.0088)], y=BORE, seg=28)
    if HQ2:
        def fslots(g):
            for k in range(6):
                a = k / 6 * math.tau; c = (math.cos(a) * 0.0105, BORE + math.sin(a) * 0.0105)
                g.box('poly', (0.004 if abs(math.sin(a)) < 0.5 else 0.0025, 0.0025 if abs(math.sin(a)) < 0.5 else 0.004, 0.022), (c[0], c[1], -0.244), 0)
            for k in range(3): g.lathe('poly', [(-0.218 - k * 0.004, 0.011), (-0.2195 - k * 0.004, 0.011), (-0.2195 - k * 0.004, 0.0093), (-0.218 - k * 0.004, 0.0093)], y=BORE, seg=24)
        g.slots(fh, fslots); g.bore(fh, -0.26, 0.0045, 0.03)
    # ring-sight housing: arch over the magazine, sight block on top with glass at each end
    optic = [(-0.04, 0.0496), (-0.04, 0.0452), (-0.1771, 0.0452), (-0.1771, 0.0482), (-0.1788, 0.0487), (-0.1814, 0.0478), (-0.1835, 0.0452), (-0.2146, 0.0452), (-0.2128, 0.0658), (-0.2072, 0.0906), (-0.1901, 0.0909), (-0.1888, 0.0901), (-0.1878, 0.0929), (-0.1876, 0.1086), (-0.102, 0.1088), (-0.1018, 0.1001), (-0.1009, 0.0973), (-0.0961, 0.0933), (-0.081, 0.0938), (-0.074, 0.0933), (-0.0735, 0.0914), (-0.0654, 0.0914), (-0.0458, 0.0498)]
    oh1 = [(-0.0831, 0.0496), (-0.0899, 0.0633), (-0.1626, 0.0522), (-0.1678, 0.0484)]
    oh2 = [(-0.0638, 0.0756), (-0.0649, 0.0769), (-0.0944, 0.0769), (-0.0958, 0.0751), (-0.0955, 0.0702), (-0.0931, 0.0692), (-0.065, 0.0694), (-0.0638, 0.0708)]
    op = g.prof('poly', optic, 0.04, bevel=0.0025, segs=3)
    g.slots(op, lambda g: (g.prof('poly', fillet(oh1, 0.002, 2), 0.06), g.prof('poly', fillet(oh2, 0.0015, 2), 0.06)))
    g.prism('metal', [(-0.017, 0.0), (0.017, 0.0), (0.0175, 0.012), (0.014, 0.0158), (-0.014, 0.0158), (-0.0175, 0.012)], -0.1876, -0.102, 0.0015, y=0.093)   # sight body
    for z in (-0.1882, -0.1014): g.box('lens', (0.026, 0.011, 0.0008), (0, 0.1005, z), 0.0002)
    g.box('steel', (0.0012, 0.0012, 0.0004), (0, 0.1005, -0.1012), 0)                                 # reticle dot
    for sx in (-1, 1):   # side rails on the housing
        g.box('metal', (0.006, 0.011, 0.078), (sx * 0.022, 0.068, -0.137), 0.0006)
        for i in range(9): g.box('metal', (0.0035, 0.011, 0.0042), (sx * 0.0262, 0.068, -0.101 - i * 0.0089), 0.0003)
    # charging handles both sides, trigger in the front hole, ambi safety disc under it
    for sx in (-1, 1):
        g.box('steel', (0.003, 0.006, 0.075), (sx * 0.0255, 0.012, -0.12), 0.0008)
        g.xcyl('poly', 0.0048, 0.008, (sx * 0.029, 0.012, -0.163), 18)
    g.prof('steel', [(-0.098, -0.022), (-0.1045, -0.025), (-0.107, -0.04), (-0.103, -0.043), (-0.099, -0.034)], 0.011, bevel=0.0012)
    g.xcyl('poly', 0.0085, 0.044, (0, -0.0455, -0.096), 24)
    g.screw(0.0, -0.0455, -0.096, 0.0016) if False else None
    # hex screws through the shell (positions from the photo)
    for y, z, xs in ((0.023, 0.22, 0.0252), (0.028, 0.16, 0.0252), (-0.046, 0.114, 0.027), (-0.053, 0.187, 0.027), (-0.067, 0.032, 0.02), (-0.062, -0.027, 0.02), (-0.016, -0.047, 0.02), (-0.067, -0.121, 0.02), (-0.015, -0.162, 0.02), (-0.017, -0.209, 0.02), (0.073, -0.107, 0.02), (0.073, -0.167, 0.02)):
        for sx in (-1, 1): g.lathe('steel', [(z + 0.0035, 0.0), (z + 0.0035, 0.0) ], x=0, y=0, seg=6) if False else g.xcyl('steel', 0.0032, 0.0016, (sx * xs, y, z), 6)
    # magazine: clear body, black end caps, 50 rounds lying across in two staggered rows
    g.use('mag', (0, 0.035, -0.05))
    g.prism('lens', [(-0.025, 0.0), (0.025, 0.0), (0.0255, 0.022), (0.021, 0.0275), (-0.021, 0.0275), (-0.0255, 0.022)], -0.17, 0.068, 0.0015, y=0.022)
    g.prism('poly', [(-0.026, 0.0), (0.026, 0.0), (0.026, 0.026), (-0.026, 0.026)], 0.068, 0.086, 0.002, y=0.022)
    g.prism('poly', [(-0.026, 0.0), (0.026, 0.0), (0.026, 0.026), (-0.026, 0.026)], -0.176, -0.17, 0.0015, y=0.022)
    g.box('poly', (0.03, 0.02, 0.026), (0, 0.038, 0.099), 0.002)                                      # latch
    for row in range(2):
        for i in range(25):
            z = 0.058 - i * 0.0092 - row * 0.0046
            if HQ2: g.xcyl('brass', 0.0039, 0.026, (-0.0045, 0.0313 + row * 0.0062, z), 12); g.xcyl('steel', 0.0028, 0.012, (0.0142, 0.0313 + row * 0.0062, z), 10)   # rows touch, bullet seated in the case
    if not HQ2: g.prism('brass', [(-0.02, 0.006), (0.02, 0.006), (0.02, 0.022), (-0.02, 0.022)], -0.165, 0.06, 0.0005, y=0.022)
    g.use('body')
    g.anch = A(hand_r=[0, -0.05, -0.062], hand_l=[0, -0.036, -0.188], len=0.26, sightY=0.12, railY=0.1088, opticZ=-0.145, barrelR=0.0098, underY=-0.05, underZ=-0.19, laser=[0.026, -0.005, -0.19], stockZ=0.24, magStyle='top', magDir=[0, 1, 0], magReach=0.2, bull=1)
    return g.save()

def ump45():
    """HK UMP45 from published sizes: 450 mm folded (receiver hinge 0.15 to muzzle -0.3), 200 mm barrel, stock out to 0.36.
    Polymer receiver with rails on top, both sides and under the front, left cocking handle in its slot, big trigger guard,
    grip with finger swells + stippling, ambi selector, paddle mag catch, hooded front sight and drum rear, 25-round smoked mag,
    side-folding skeleton stock (out) with its hinge and rubber pad."""
    g = Gun('bulwark'); P = 'poly'
    rc = g.prof(P, fillet([(0.15, 0.03), (-0.262, 0.03), (-0.272, 0.018), (-0.272, -0.012), (-0.262, -0.024), (-0.13, -0.026), (-0.124, -0.034),
                           (-0.058, -0.034), (-0.052, -0.026), (0.07, -0.024), (0.15, -0.008)], 0.004, 3), 0.046, bevel=0.003, segs=3)
    if HQ2:
        def rcut(g):
            for sx in (-1, 1):
                g.box('poly', (0.006, 0.008, 0.085), (sx * 0.024, 0.018, -0.16 if sx < 0 else -0.05), 0.001)       # cocking slot (left) / side recess
                for i in range(6): g.box('poly', (0.004, 0.012, 0.006), (sx * 0.0235, -0.012, -0.142 - i * 0.012), 0.0008)   # forend grip grooves
            g.box('poly', (0.06, 0.0012, 0.2), (0, 0.004, 0.04), 0)                                                    # receiver seam
        g.slots(rc, rcut)
    g.rail(0.13, -0.262, 0.03, m='metal')
    g.rail(-0.2, -0.262, 0.002, m='metal', x=0.023, side=1); g.rail(-0.2, -0.262, 0.002, m='metal', x=-0.023, side=-1)
    g.rail(-0.15, -0.255, -0.026, m='metal', side=2)
    for z, y in ((0.1, -0.006), (0.04, -0.012), (-0.03, -0.01), (-0.24, 0.004)): g.xcyl('steel', 0.0028, 0.048, (0, y, z), 12)
    # cocking handle on the left, angled up, in its slot
    g.tube('steel', 0.0035, -0.12, -0.2, x=-0.022, y=0.018, seg=10)
    g.prof(P, fillet([(-0.192, 0.014), (-0.206, 0.014), (-0.212, 0.03), (-0.2, 0.034)], 0.002, 2), 0.012, x=-0.03, bevel=0.0015)
    # grip, trigger guard, trigger, selector, mag catch
    grip_loft(g, P, (0.006, -0.024), 18, 0.1, lambda u: 0.046 + bump(u, 0.055, 0.02, 0.002),
              lambda u: bump(u, 0.025, 0.009, 0.0028) - bump(u, 0.046, 0.008, 0.004) + bump(u, 0.068, 0.01, 0.0024), lambda u: 0.031, -0.024, checker=(0.015, 0.09, 0.0036, 0.0008), cavity=0.012)
    tg = g.prof(P, fillet([(0.006, -0.026), (0.004, -0.058), (-0.046, -0.06), (-0.056, -0.048), (-0.058, -0.03)], 0.005, 3), 0.014, bevel=0.0015)
    if HQ2: g.slots(tg, lambda g: g.prof('poly', fillet([(0.0, -0.03), (-0.002, -0.052), (-0.042, -0.053), (-0.05, -0.044), (-0.051, -0.03)], 0.005, 3), 0.03))
    g.prof('steel', fillet([(-0.014, -0.026), (-0.018, -0.044), (-0.012, -0.049), (-0.008, -0.028)], 0.0012, 2), 0.005, bevel=0.0004)
    for sx in (-1, 1): g.prof('steel', fillet([(0.026, -0.004), (0.046, -0.012), (0.044, -0.017), (0.024, -0.01)], 0.0015, 2), 0.003, x=sx * 0.0245, bevel=0.0004)
    g.prof(P, fillet([(-0.052, -0.034), (-0.06, -0.034), (-0.062, -0.048), (-0.054, -0.05)], 0.0015, 2), 0.02, bevel=0.0008)
    barrel(g, -0.25, -0.3, r=0.0085)
    g.lathe('metal', [(-0.284, 0.0112), (-0.3, 0.0112), (-0.302, 0.0095)], y=BORE, seg=22)                      # thread protector
    # side-folding skeleton stock (out): hinge block, two struts, butt with window, rubber pad
    g.prof(P, fillet([(0.145, 0.03), (0.17, 0.03), (0.17, -0.012), (0.145, -0.012)], 0.003, 2), 0.05, bevel=0.002)
    g.ycyl('steel', 0.004, 0.0438, (0, 0.009, 0.1575), 18)      # pin heads 0.9 mm proud (they used to end inside the rounded edge)
    st = g.prof(P, fillet([(0.168, 0.026), (0.348, 0.028), (0.352, -0.086), (0.336, -0.09), (0.31, -0.03), (0.2, -0.012), (0.168, -0.008)], 0.005, 3), 0.026, bevel=0.003, segs=3)
    if HQ2:
        g.slots(st, lambda g: [g.prof('poly', fillet([(0.19, 0.014), (0.3, 0.016), (0.31, -0.006), (0.29, -0.016), (0.2, 0.002)], 0.005, 3), 0.05),
                               g.prof('poly', fillet([(0.322, 0.014), (0.338, 0.016), (0.338, -0.06), (0.326, -0.04)], 0.004, 3), 0.05)])
    g.prof('rubber', fillet([(0.348, 0.03), (0.362, 0.03), (0.362, -0.092), (0.35, -0.092)], 0.004, 2), 0.03, bevel=0.003)
    # irons: hooded front post, rotary drum rear on the rail
    g.use('irons')
    g.prof('metal', fillet([(-0.236, 0.039), (-0.254, 0.039), (-0.252, 0.046), (-0.238, 0.046)], 0.002, 2), 0.016, bevel=0.0008)
    ho = g.lathe('metal', [(-0.24, 0.0115), (-0.252, 0.0115)], y=0.0545, seg=26)
    if HQ2: g.slots(ho, lambda g: g.lathe('poly', [(-0.236, 0.0092), (-0.256, 0.0092)], y=0.0545, seg=26))
    g.box('steel', (0.0022, 0.012, 0.003), (0, 0.05, -0.246), 0.0002)
    g.prof('metal', fillet([(0.124, 0.039), (0.1, 0.039), (0.102, 0.046), (0.122, 0.046)], 0.002, 2), 0.02, bevel=0.0008)
    dr = g.xcyl('metal', 0.0105, 0.016, (0, 0.0545, 0.112), 24)
    if HQ2: g.slots(dr, lambda g: g.tube('poly', 0.0014, 0.1, 0.124, y=0.0545, seg=10))
    g.use('body')
    # 25-round .45 magazine (smoked polymer), ribs, base, top round
    piv = (0, -0.034, -0.091); g.use('mag', piv); py, pz = piv[1], piv[2]
    g.prof(P, [(pz + z, py + y) for z, y in [(0.031, 0.006), (-0.031, 0.006), (-0.034, -0.124), (0.029, -0.124)]], 0.026, bevel=0.0018)
    for k in range(5): g.box(P, (0.0274, 0.0024, 0.05), (0, py - 0.022 - k * 0.022, pz - 0.001 - k * 0.0005), 0.0006)
    g.prof(P, [(pz + 0.032, py - 0.122), (pz - 0.036, py - 0.122), (pz - 0.037, py - 0.132), (pz + 0.033, py - 0.132)], 0.03, bevel=0.0015)
    if HQ2:
        g.lathe('brass', [(pz + 0.022, 0.0057), (pz - 0.004, 0.006), (pz - 0.01, 0.0045)], y=py + 0.012, seg=16)
        g.lathe('steel', [(pz - 0.01, 0.0045), (pz - 0.016, 0.0034)], y=py + 0.012, seg=14)
    g.use('body')
    g.anch = A(hand_r=[0, -0.078, 0.046], hand_l=[0, -0.03, -0.18], len=0.302, sightY=0.0545, railY=0.0394, opticZ=-0.05, barrelR=0.0095, underY=-0.035, underZ=-0.2, laser=[0.03, 0.002, -0.22], stockZ=0.15, magReach=0.13)
    return g.save()

def mp7():
    """HK MP7A1 from published sizes (340 mm with the stock in, 180 mm barrel, 51 mm wide) and the Commons photos MP7_SMG.jpg /
    MP7_A2_(cropped).jpg for the shapes: polymer body with its side recesses and nose, full-length rail with flip-up sights,
    grip with the magazine in it, big integral guard IN FRONT of the grip, ambi selector, folding foregrip (down),
    retracted stock (two rods + butt plate with the folded pad), T charging handle, slotted flash hider, 30-round mag."""
    g = Gun('hornet'); P = 'poly'
    bd = g.prof(P, fillet([(0.118, 0.034), (-0.168, 0.034), (-0.186, 0.026), (-0.192, 0.006), (-0.188, -0.016), (-0.172, -0.026), (-0.098, -0.026),
                           (-0.042, -0.024), (0.006, -0.024), (0.05, -0.02), (0.102, -0.008), (0.118, 0.006)], 0.005, 3), 0.05, bevel=0.003, segs=3)
    if HQ2:
        def bc(g):
            for sx in (-1, 1):
                g.prof('poly', fillet([(0.08, 0.02), (-0.09, 0.02), (-0.1, 0.004), (-0.09, -0.012), (0.06, -0.012)], 0.004, 3), 0.004, x=sx * 0.025)     # side recess
                for i in range(4): g.box('poly', (0.006, 0.0045, 0.014), (sx * 0.025, 0.01, -0.128 - i * 0.016), 0.001)   # nose vents
        g.slots(bd, bc)
    g.rail(0.115, -0.168, 0.034, m='metal')
    for z in (0.09, -0.14): g.xcyl('steel', 0.0026, 0.052, (0, 0.012, z), 12)
    g.prism('steel', [(-0.017, 0.0), (0.017, 0.0), (0.015, 0.006), (-0.015, 0.006)], 0.118, 0.128, 0.0012, y=0.026)   # T charging handle
    # grip + magazine well, guard, trigger, selectors, mag release
    grip_loft(g, P, (-0.044, -0.024), 12, 0.094, lambda u: 0.046,
              lambda u: bump(u, 0.024, 0.009, 0.0026) - bump(u, 0.044, 0.008, 0.0036) + bump(u, 0.066, 0.01, 0.0022), lambda u: 0.032, -0.024, checker=(0.012, 0.085, 0.0034, 0.0007))
    tg = g.prof(P, fillet([(-0.042, -0.024), (-0.044, -0.054), (-0.084, -0.056), (-0.1, -0.044), (-0.102, -0.026)], 0.006, 3), 0.016, bevel=0.0018)
    if HQ2: g.slots(tg, lambda g: g.prof('poly', fillet([(-0.049, -0.028), (-0.05, -0.048), (-0.082, -0.049), (-0.094, -0.04), (-0.095, -0.028)], 0.005, 3), 0.03))
    g.prof('steel', fillet([(-0.056, -0.024), (-0.06, -0.042), (-0.054, -0.047), (-0.05, -0.026)], 0.0012, 2), 0.005, bevel=0.0004)
    for sx in (-1, 1):
        g.prof('steel', fillet([(-0.01, -0.006), (0.012, -0.012), (0.01, -0.017), (-0.012, -0.011)], 0.0015, 2), 0.003, x=sx * 0.026, bevel=0.0004)
        g.xcyl('steel', 0.004, 0.003, (sx * 0.026, -0.01, -0.008), 14)
    # folding foregrip (down), barrel + slotted flash hider
    g.xcyl('steel', 0.004, 0.03, (0, -0.03, -0.128), 14)
    g.prof(P, fillet([(-0.118, -0.026), (-0.142, -0.026), (-0.146, -0.094), (-0.124, -0.097)], 0.006, 3), 0.024, bevel=0.004, segs=3)
    for k in range(5): g.box(P, (0.0252, 0.0022, 0.02), (0, -0.044 - k * 0.011, -0.134 - k * 0.0006), 0.0006)
    barrel(g, -0.18, -0.2, r=0.0065)
    fh = g.lathe('metal', [(-0.196, 0.0088), (-0.214, 0.0088), (-0.216, 0.0078)], y=BORE, seg=22)
    if HQ2: g.slots(fh, lambda g: [g.lathe('poly', [(-0.218, 0.0055), (-0.19, 0.0055)], y=BORE, seg=18)] + [g.box('poly', (0.0026, 0.008, 0.014), (math.cos(k * 2.094 + 1.57) * 0.0088, BORE + math.sin(k * 2.094 + 1.57) * 0.0088, -0.209), 0, rz=k * 2.094) for k in range(3)])
    # retracted stock: rods along the sides, butt plate with the folded pad
    for sx in (-1, 1): g.tube('steel', 0.0032, 0.05, 0.12, x=sx * 0.0215, y=0.0, seg=10)
    g.prof(P, fillet([(0.118, 0.03), (0.128, 0.03), (0.128, -0.03), (0.118, -0.03)], 0.003, 2), 0.054, bevel=0.002)
    g.prof('rubber', fillet([(0.118, -0.024), (0.132, -0.024), (0.13, -0.088), (0.12, -0.088)], 0.004, 2), 0.05, bevel=0.003)
    buis(g, 0.1, -0.16, 0.0434)
    # 30-round 4.6 mm magazine raked with the grip
    a = math.radians(12); piv = (0, -0.116, -0.0015); g.use('mag', piv); py, pz = piv[1], piv[2]
    R = lambda u, v: (pz + v + math.sin(a) * u, py - math.cos(a) * u)
    g.prof(P, [R(-0.04, 0.017), R(-0.04, -0.017), R(0.05, -0.017), R(0.05, 0.017)], 0.024, bevel=0.0016)
    g.prof(P, [R(0.046, 0.02), R(0.046, -0.02), R(0.056, -0.02), R(0.056, 0.02)], 0.028, bevel=0.0014)
    g.use('body')
    g.anch = A(hand_r=[0, -0.058, -0.02], hand_l=[0, -0.05, -0.132], len=0.216, sightY=0.0434 + 0.034, railY=0.0434, opticZ=-0.04, barrelR=0.0088, underY=-0.026, underZ=-0.12, laser=[0.03, 0.006, -0.15], stockZ=0.05, magStyle='grip', magReach=0.06, magDir=[0, -1, 0.2])
    return g.save()

def m249():
    """M249 SAW / Minimi, from File:FN_Minimi_7.62_Fixed_Stock.jpg (Commons; FLIP=1 ROT=-10.8, levelled), 1041 mm, muzzle z -0.66 (photo y + 0.052).
    Stamped receiver with the feed cover + rail, belt window and STANAG well on the left, drum rear sight, ribbed grip, trigger group,
    checkered handguard, gas cylinder + regulator, silver gas block with the front sight tower, folded bipod, slotted flash hider,
    folded carry handle, fixed buttstock with butt plate + sling loop; 100-round soft pack with the belt up into the tray."""
    g = Gun('anvil')
    # receiver body + feed cover + rail
    rc = g.prof('metal', fillet([(0.09, 0.036), (0.09, -0.033), (-0.19, -0.033), (-0.19, 0.032), (-0.18, 0.036)], 0.0025, 2), 0.048, bevel=0.003, segs=3)
    fc = g.prof('metal', fillet([(0.068, 0.036), (0.068, 0.05), (0.06, 0.054), (-0.168, 0.054), (-0.182, 0.046), (-0.188, 0.036)], 0.002, 2), 0.046, bevel=0.003, segs=3)
    if HQ2:
        def rcut(g):
            g.box('poly', (0.03, 0.022, 0.08), (-0.025, 0.028, -0.125), 0.002)         # belt window (left)
            for z in (-0.02, 0.03): g.box('poly', (0.006, 0.004, 0.035), (0.024, 0.006, z), 0.0005)   # side flutes (right)
            g.box('poly', (0.03, 0.004, 0.24), (0.025, -0.012, -0.05), 0)              # long side groove
            g.box('poly', (0.03, 0.004, 0.24), (-0.025, -0.012, -0.05), 0)
        g.slots(rc, rcut)
        g.box('steel', (0.014, 0.005, 0.075), (-0.016, 0.0185, -0.125), 0.0006)        # feed tray: floor of the window, into the right wall
    g.rail(-0.11, 0.005, 0.054, w=0.022, m='metal')
    g.box('steel', (0.05, 0.006, 0.012), (0, 0.044, 0.062), 0.0015)                     # cover latch
    for sx in (-1, 1): g.xcyl('steel', 0.006, 0.003, (sx * 0.025, 0.044, -0.178), 18)  # cover hinge
    # lower: trigger housing, STANAG well (left), guard, trigger, grip, safety
    g.prof('metal', fillet([(0.075, -0.033), (0.075, -0.042), (0.06, -0.049), (-0.085, -0.049), (-0.09, -0.033)], 0.003, 2), 0.04, bevel=0.0025)
    mw = g.box('metal', (0.02, 0.038, 0.06), (-0.033, -0.012, -0.13), 0.002)
    if HQ2: g.slots(mw, lambda g: g.box('poly', (0.016, 0.03, 0.026), (-0.04, -0.03, -0.13), 0))
    g.box('steel', (0.008, 0.01, 0.014), (-0.044, 0.004, -0.115), 0.001)                # mag catch
    gd = g.prof('steel', fillet([(-0.018, -0.048), (-0.02, -0.08), (-0.031, -0.087), (-0.053, -0.087), (-0.061, -0.079), (-0.063, -0.044)], 0.004, 2), 0.012, bevel=0.0012)
    g.slots(gd, lambda g: g.prof('poly', fillet([(-0.022, -0.048), (-0.024, -0.077), (-0.033, -0.083), (-0.052, -0.083), (-0.057, -0.077), (-0.0585, -0.044)], 0.004, 2), 0.04))
    g.prof('steel', [(-0.037, -0.048), (-0.039, -0.06), (-0.035, -0.072), (-0.04, -0.077), (-0.045, -0.074), (-0.045, -0.06), (-0.044, -0.048)], 0.006, bevel=0.0007)
    a2_grip(g, 'poly', dz=-0.029, dy=-0.0177, top=lambda z: -0.0478)
    for sx in (-1, 1): g.xcyl('steel', 0.0045, 0.002, (sx * 0.0205, -0.04, -0.005), 16)   # push-button safety
    for z in (0.055, -0.07): 
        for sx in (-1, 1): g.xcyl('steel', 0.0035, 0.0016, (sx * 0.0204, -0.04, z), 14)
    for z, y in ((0.075, 0.0), (-0.175, 0.0), (-0.06, 0.02)):
        for sx in (-1, 1): g.xcyl('steel', 0.004, 0.0016, (sx * 0.0242, y, z), 14)
    # charging handle (right) and its slot
    g.box('steel', (0.008, 0.008, 0.02), (0.028, -0.005, -0.16), 0.0015)
    g.xcyl('steel', 0.006, 0.014, (0.036, -0.005, -0.168), 16)
    # handguard: polymer, checkered panel, stepped front
    hg = g.prof('poly', fillet([(-0.19, 0.017), (-0.19, -0.053), (-0.305, -0.053), (-0.315, -0.036), (-0.375, -0.033), (-0.386, -0.02), (-0.386, 0.006), (-0.375, 0.017)], [0.0, 0.006, 0.004, 0.006, 0.004, 0.006, 0.006, 0.004], 3), 0.05, bevel=0.005, segs=3)
    if HQ2:
        def hcut(g):
            for sx in (-1, 1): g.box('poly', (0.004, 0.044, 0.1), (sx * 0.0262, -0.012, -0.258), 0.002)   # checkered panel recess
            g.xcyl('poly', 0.003, 0.08, (0, -0.04, -0.33), 14)                         # pin hole
        g.slots(hg, hcut)
        for sx in (-1, 1):
            for i in range(12):
                for j in range(5): g.box('poly', (0.0012, 0.0062, 0.0062), (sx * 0.0236, 0.0055 - j * 0.0085, -0.214 - i * 0.0083), 0.0004, rx=0.785)
    # barrel, collar, carrying-handle base, gas block + front sight, gas cylinder + regulator, flash hider
    b = g.lathe('metal', [(-0.185, 0.0135), (-0.2, 0.0135), (-0.2, 0.0105), (-0.43, 0.0105), (-0.44, 0.0095), (-0.57, 0.0092), (-0.572, 0.0108), (-0.6, 0.0108), (-0.602, 0.0095), (-0.61, 0.0095)], y=BORE, seg=32)
    g.box('metal', (0.022, 0.018, 0.03), (-0.014, 0.03, -0.205), 0.002)                 # handle base
    g.xcyl('steel', 0.006, 0.03, (-0.02, 0.033, -0.205), 16)
    g.box('steel', (0.006, 0.006, 0.09), (-0.034, 0.03, -0.25), 0.0015)                  # handle arm, folded left
    g.tube('rubber', 0.0095, -0.27, -0.36, x=-0.038, y=0.026, seg=18)
    if HQ2:
        for i in range(5): g.lathe('rubber', [(-0.28 - i * 0.017, 0.0098), (-0.286 - i * 0.017, 0.0103), (-0.292 - i * 0.017, 0.0098)], x=-0.038, y=0.026, seg=18)
    gb = g.prof('grey', fillet([(-0.43, 0.026), (-0.43, -0.03), (-0.462, -0.03), (-0.462, 0.026)], 0.004, 2), 0.03, bevel=0.003)
    g.prof('metal', fillet([(-0.442, 0.024), (-0.442, 0.07), (-0.446, 0.078), (-0.456, 0.078), (-0.46, 0.07), (-0.46, 0.024)], 0.002, 2), 0.022, bevel=0.0015)   # front sight tower
    if HQ2: g.slots(g.find('metal', (0, 0.07, -0.451)), lambda g: g.box('poly', (0.008, 0.026, 0.03), (0, 0.064, -0.451), 0))
    g.box('steel', (0.002, 0.016, 0.003), (0, 0.068, -0.451), 0.0003)                   # post
    g.tube('metal', 0.0082, -0.31, -0.475, y=-0.018, seg=22)                            # gas cylinder
    g.lathe('steel', [(-0.462, 0.0105), (-0.49, 0.0105), (-0.493, 0.008)], y=-0.018, seg=20)   # regulator
    g.box('steel', (0.004, 0.024, 0.008), (0, -0.018, -0.488), 0.001)                   # regulator lever
    fh = g.lathe('metal', [(-0.608, 0.0118), (-0.655, 0.0118), (-0.66, 0.0105)], y=BORE, seg=28)
    if HQ2:
        g.slots(fh, lambda g: [g.box('poly', (0.0034, 0.012, 0.032), (math.cos(k * 1.2566) * 0.0118, BORE + math.sin(k * 1.2566) * 0.0118, -0.638), 0, rz=k * 1.2566 - math.pi / 2) for k in range(5)])
        g.bore(fh, -0.66, 0.0068, 0.06, y=BORE)
        g.bore(b, -0.61, 0.0035, 0.04, y=BORE)
    # bipod: yoke + legs folded forward under the barrel
    g.box('steel', (0.03, 0.014, 0.016), (0, -0.032, -0.42), 0.002)
    for sx in (-1, 1):
        g.prism('steel', [(-0.004, -0.006), (0.004, -0.006), (0.004, 0.006), (-0.004, 0.006)], -0.6, -0.425, 0.001, x=sx * 0.013, y=-0.036)
        g.box('steel', (0.01, 0.004, 0.025), (sx * 0.013, -0.044, -0.6), 0.001)          # feet
    g.xcyl('steel', 0.009, 0.006, (0, -0.061, -0.29), 18)                                 # sling ring
    # buttstock (fixed), butt plate, sling loop
    st = [(0.09, 0.04), (0.14, 0.03), (0.2, 0.004), (0.235, 0.004), (0.28, 0.026), (0.33, 0.034), (0.338, 0.04), (0.338, -0.093), (0.21, -0.091), (0.2, -0.07), (0.17, -0.054), (0.09, -0.034)]
    g.prof('poly', fillet(st, [0.004, 0.02, 0.012, 0.012, 0.02, 0.008, 0.002, 0.002, 0.008, 0.01, 0.02, 0.003], 3), 0.044, bevel=0.007, segs=4)
    bp = g.prof('steel', fillet([(0.336, 0.042), (0.346, 0.042), (0.348, -0.095), (0.336, -0.095)], 0.002, 2), 0.046, bevel=0.002)
    if HQ2: g.slots(bp, lambda g: [g.box('poly', (0.06, 0.0025, 0.004), (0, 0.03 - i * 0.0072, 0.348), 0) for i in range(17)])
    g.prof('steel', [(0.336, 0.04), (0.344, 0.056), (0.33, 0.058), (0.326, 0.044)], 0.004, bevel=0.0006)   # top sling loop
    # rear drum sight
    g.use('irons')
    g.prof('metal', fillet([(0.068, 0.054), (0.068, 0.07), (0.06, 0.08), (0.04, 0.08), (0.03, 0.07), (0.03, 0.054)], 0.004, 2), 0.02, bevel=0.0015)
    for sx in (-1, 1): g.xcyl('metal', 0.008, 0.008, (sx * 0.015, 0.066, 0.048), 22)
    g.use('body')
    # 100-round soft pack (left, under the tray) with the belt rising into the window
    g.use('mag', (-0.028, -0.033, -0.13))
    pk = [(-0.074, -0.035), (-0.19, -0.035), (-0.195, -0.045), (-0.195, -0.14), (-0.185, -0.15), (-0.079, -0.15), (-0.069, -0.14), (-0.069, -0.045)]
    g.prof('od', fillet(pk, 0.008, 2), 0.07, x=-0.028, bevel=0.008, segs=3)
    if HQ2:
        g.box('od', (0.074, 0.006, 0.12), (-0.028, -0.06, -0.132), 0.002)                 # strap
        g.box('steel', (0.02, 0.012, 0.012), (-0.065, -0.06, -0.13), 0.002)              # buckle
        for i in range(6):
            t = i / 5; y = -0.0325 + t * 0.0545; xx = -0.044 + t * 0.016
            round_z(g, -0.098, y, 0.0045, 0.057, x=xx)
            g.prof('steel', [(-0.104, y - 0.0062), (-0.114, y - 0.0062), (-0.114, y + 0.0062), (-0.104, y + 0.0062)], 0.0018, x=xx - 0.0046, bevel=0.0003)   # links overlap: one belt
    g.use('body')
    g.anch = A(hand_r=[0, -0.095, 0.035], hand_l=[0, -0.038, -0.3], len=0.66, sightY=0.0745, railY=0.0625, opticZ=-0.055, adsZ=-0.3, barrelR=0.0105,
               underY=-0.055, underZ=-0.33, laser=[0.03, 0.0, -0.36], stockZ=0.09, stockY=0.0, magStyle='box', magReach=0.2)
    return g.save()

def m240():
    """M240B, from File:M240B_Medium_Machine_Gun_(7414626696).jpg (Commons; ROT=-13.6), 1245 mm. Values are read in that photo's grid and
    mapped by Z()/Y() (the gun spans grid z -0.71..0.40 = 1.11 m, so x 1.1216; bore at grid y -0.052)."""
    g = Gun('titan'); k = 1.1216
    Z = lambda z: -0.78 + (z + 0.71) * k
    Y = lambda y: (y + 0.052) * k + BORE
    P = lambda pts: [(Z(z), Y(y)) for z, y in pts]
    # receiver: side plates, top cover + rail, front trunnion, rivets
    rc = g.prof('metal', fillet(P([(0.18, -0.03), (0.18, -0.105), (0.05, -0.105), (0.05, -0.112), (-0.07, -0.112), (-0.07, -0.105), (-0.17, -0.105), (-0.17, -0.03)]), 0.002, 2), 0.05, bevel=0.003, segs=3)
    g.prof('metal', fillet(P([(0.16, -0.03), (0.16, -0.012), (0.148, -0.008), (-0.06, -0.008), (-0.09, -0.018), (-0.17, -0.02), (-0.17, -0.03)]), 0.002, 2), 0.048, bevel=0.003, segs=3)
    g.rail(Z(-0.05), Z(0.105), Y(-0.008), w=0.022, m='metal')
    g.prof('metal', fillet(P([(-0.17, -0.025), (-0.17, -0.115), (-0.21, -0.11), (-0.285, -0.098), (-0.285, -0.045), (-0.25, -0.038), (-0.2, -0.03)]), 0.003, 2), 0.044, bevel=0.003, segs=3)
    if HQ2:
        def rcut(g):
            g.box('poly', (0.012, 0.022, 0.07), (0.027, Y(-0.06), Z(-0.02)), 0.001)              # ejection port cover recess (right)
            for i in range(3): g.box('poly', (0.006, 0.004, 0.2), (0.0262, Y(-0.075 - i * 0.012), Z(0.07)), 0)
        g.slots(rc, rcut)
        for z in (0.17, 0.13, 0.09, 0.05, 0.01, -0.03, -0.07, -0.11, -0.15):
            for y in (-0.04, -0.097):
                for sx in (-1, 1): g.xcyl('steel', 0.0024, 0.0014, (sx * 0.0256, Y(y), Z(z)), 10)
    for sx in (-1, 1): g.xcyl('steel', 0.0105, 0.004, (sx * 0.0235, Y(-0.098), Z(-0.195)), 22)   # receiver hinge boss
    g.box('steel', (0.008, 0.016, 0.03), (-0.0245, Y(-0.06), Z(-0.215)), 0.002)                     # barrel lock lever
    g.box('grey', (0.014, 0.022, 0.045), (0.026, Y(-0.112), Z(-0.105)), 0.002)                      # charging handle
    g.prof('grey', P([(-0.08, -0.112), (-0.13, -0.112), (-0.14, -0.136), (-0.07, -0.136)]), 0.006, x=0.028, bevel=0.0008)
    # trigger housing, guard, trigger, grip (flat sided, checkered panels)
    g.prof('metal', fillet(P([(0.185, -0.105), (0.185, -0.118), (0.17, -0.125), (0.03, -0.125), (0.02, -0.112), (0.03, -0.105)]), 0.002, 2), 0.036, bevel=0.0025)
    gd = g.prof('metal', fillet(P([(0.03, -0.112), (0.03, -0.14), (0.045, -0.152), (0.08, -0.152), (0.088, -0.14), (0.088, -0.125)]), 0.005, 2), 0.012, bevel=0.0012)
    g.slots(gd, lambda g: g.prof('poly', fillet(P([(0.036, -0.112), (0.036, -0.138), (0.047, -0.146), (0.077, -0.146), (0.082, -0.138), (0.082, -0.12)]), 0.005, 2), 0.04))
    g.prof('steel', P([(0.062, -0.125), (0.064, -0.135), (0.06, -0.143), (0.066, -0.147), (0.072, -0.14), (0.07, -0.125)]), 0.006, bevel=0.0007)
    # 1.2.219: a real rounded grip (it was a flat plank), its top spread into the trigger housing
    grip_loft(g, 'poly', (Z(0.1035), Y(-0.126)), 13, 0.096, lambda u: 0.063 - 0.012 * min(1, u / 0.06) + bump(u, 0.06, 0.02, 0.002),
              lambda u: bump(u, 0.024, 0.009, 0.004) - bump(u, 0.046, 0.009, 0.003) + bump(u, 0.07, 0.01, 0.0028) + bump(u, 0.096, 0.006, 0.0015),
              lambda u: 0.0295 + 0.003 * min(1, u / 0.03) - 0.0015 * max(0, (u - 0.07) / 0.026), Y(-0.1235), checker=(0.02, 0.086, 0.0036, 0.0008), cavity=0.014, up=0.014, flare=(0.02, 0.004, 0.0, 0.002))
    for sx in (-1, 1): g.xcyl('steel', 0.0035, 0.0018, (sx * 0.0158, Y(-0.18), Z(0.142)), 14)   # grip screw
    for sx in (-1, 1): g.prof('steel', P([(0.16, -0.112), (0.175, -0.11), (0.178, -0.118), (0.162, -0.12)]), 0.003, x=sx * 0.0195, bevel=0.0004)   # safety
    # stock with the butt slots and the sling loop
    st = P([(0.18, -0.03), (0.22, -0.042), (0.27, -0.062), (0.31, -0.07), (0.35, -0.045), (0.37, -0.025), (0.398, -0.022), (0.4, -0.128), (0.27, -0.128), (0.255, -0.11), (0.22, -0.098), (0.18, -0.098)])
    so = g.prof('poly', fillet(st, [0.0, 0.03, 0.03, 0.02, 0.02, 0.01, 0.004, 0.004, 0.012, 0.012, 0.01, 0.0], 3), 0.046, bevel=0.007, segs=4)
    if HQ2: g.slots(so, lambda g: [g.box('poly', (0.06, 0.06, 0.0035), (0, Y(-0.087), Z(0.335 + i * 0.012)), 0.0012) for i in range(5)])
    g.prof('rubber', fillet(P([(0.398, -0.022), (0.408, -0.022), (0.41, -0.128), (0.4, -0.128)]), 0.002, 2), 0.048, bevel=0.003)
    g.prof('steel', P([(0.392, -0.022), (0.405, -0.004), (0.395, -0.002), (0.385, -0.018)]), 0.004, bevel=0.0006)
    # handguard (rails: top holes, side + bottom rails), barrel, gas block, gas cylinder + regulator, front sight, flash hider
    hg = g.prof('metal', fillet(P([(-0.23, -0.022), (-0.43, -0.022), (-0.43, -0.108), (-0.3, -0.108), (-0.23, -0.1)]), 0.004, 2), 0.052, bevel=0.004, segs=3)
    if HQ2:
        def hcut(g):
            for i in range(11):
                for sx in (-1, 1): g.xcyl('poly', 0.0042, 0.02, (sx * 0.026, Y(-0.038), Z(-0.25 - i * 0.0168)), 14)
        g.slots(hg, hcut)
        for sx in (-1, 1): g.rail(Z(-0.42), Z(-0.31), sx * 0.026, w=0.02, m='metal', side=1 if sx > 0 else 3) if False else None
        g.rail(Z(-0.42), Z(-0.31), Y(-0.108), w=0.024, m='metal', side=2)
    b = g.lathe('metal', [(Z(-0.2), 0.0145), (Z(-0.445), 0.0135), (Z(-0.445), 0.0145), (Z(-0.49), 0.0145), (Z(-0.49), 0.0098), (Z(-0.63), 0.0088), (Z(-0.66), 0.0088)], y=BORE, seg=32)
    g.prof('grey', fillet(P([(-0.465, -0.03), (-0.465, -0.095), (-0.505, -0.095), (-0.505, -0.045), (-0.49, -0.03)]), 0.003, 2), 0.034, bevel=0.003)
    g.tube('metal', 0.0105, Z(-0.28), Z(-0.465), y=Y(-0.083), seg=24)
    g.lathe('grey', [(Z(-0.505), 0.012), (Z(-0.53), 0.012), (Z(-0.535), 0.008)], y=Y(-0.083), seg=22)
    g.box('steel', (0.005, 0.03, 0.01), (0, Y(-0.083), Z(-0.528)), 0.001)
    g.prof('metal', fillet(P([(-0.61, -0.045), (-0.61, -0.02), (-0.625, -0.002), (-0.64, -0.002), (-0.645, -0.045)]), 0.002, 2), 0.02, bevel=0.0015)   # front sight
    if HQ2: g.slots(g.find('metal', (0, Y(-0.01), Z(-0.627))), lambda g: g.box('poly', (0.008, 0.016, 0.04), (0, Y(-0.012), Z(-0.627)), 0))
    g.box('steel', (0.0024, 0.016, 0.003), (0, Y(-0.012), Z(-0.627)), 0.0003)
    fh = g.lathe('metal', [(Z(-0.66), 0.0105), (Z(-0.705), 0.0105), (Z(-0.71), 0.0095)], y=BORE, seg=28)
    if HQ2:
        g.slots(fh, lambda g: [g.box('poly', (0.003, 0.012, 0.035), (math.cos(k2 * 1.2566 + 0.3) * 0.0105, BORE + math.sin(k2 * 1.2566 + 0.3) * 0.0105, Z(-0.688)), 0, rz=k2 * 1.2566 + 0.3 - math.pi / 2) for k2 in range(5)])
        g.bore(fh, Z(-0.71), 0.0062, 0.06, y=BORE)
        g.bore(b, Z(-0.66), 0.0032, 0.04, y=BORE)
    # bipod folded forward under the gas cylinder
    g.box('steel', (0.034, 0.018, 0.02), (0, Y(-0.1), Z(-0.476)), 0.002)
    for sx in (-1, 1):
        g.prism('steel', [(-0.005, -0.007), (0.005, -0.007), (0.005, 0.007), (-0.005, 0.007)], Z(-0.69), Z(-0.47), 0.0012, x=sx * 0.016, y=Y(-0.11))
        g.box('rubber', (0.014, 0.012, 0.03), (sx * 0.016, Y(-0.112), Z(-0.69)), 0.003)
    # carry handle folded left
    g.box('metal', (0.022, 0.02, 0.03), (-0.02, Y(-0.035), Z(-0.205)), 0.002)
    g.box('steel', (0.006, 0.006, 0.09), (-0.034, Y(-0.04), Z(-0.16)), 0.0015)
    g.tube('rubber', 0.011, Z(-0.1), Z(-0.19), x=-0.04, y=Y(-0.045), seg=18)
    # rear sight (leaf, folded) + front sight are drawn by the game too
    g.use('irons')
    g.prof('metal', fillet(P([(0.165, -0.012), (0.165, 0.0), (0.15, 0.002), (0.14, -0.012)]), 0.002, 2), 0.02, bevel=0.001)
    g.use('body')
    # 100-round soft pack on the left with the belt into the tray
    g.use('mag', (-0.03, Y(-0.105), Z(-0.085)))
    pk = P([(0.0, -0.11), (-0.165, -0.11), (-0.17, -0.12), (-0.17, -0.235), (-0.16, -0.245), (-0.01, -0.245), (0.0, -0.235)])
    g.prof('od', fillet(pk, 0.009, 2), 0.08, x=-0.032, bevel=0.009, segs=3)
    if HQ2:
        g.box('od', (0.084, 0.007, 0.15), (-0.032, Y(-0.14), Z(-0.085)), 0.002)
        g.box('steel', (0.022, 0.014, 0.014), (-0.074, Y(-0.14), Z(-0.085)), 0.002)
        for i in range(6):
            t = i / 5; y = Y(-0.11) + 0.004 + t * 0.06; xx = -0.05 + t * 0.018
            round_z(g, Z(-0.045), y, 0.0058, 0.071, x=xx)
            g.prof('steel', [(Z(-0.053), y - 0.0068), (Z(-0.065), y - 0.0068), (Z(-0.065), y + 0.0068), (Z(-0.053), y + 0.0068)], 0.0018, x=xx - 0.0058, bevel=0.0003)
    g.use('body')
    g.anch = A(hand_r=[0, -0.108, 0.17], hand_l=[0, -0.062, -0.36], len=0.78, sightY=0.068, railY=Y(-0.008) + 0.0085, opticZ=Z(0.03), adsZ=-0.32, barrelR=0.0125,
               underY=-0.06, underZ=-0.4, laser=[0.036, 0.0, -0.4], stockZ=Z(0.18), stockY=0.0, magStyle='box', magReach=0.22)
    return g.save()

def saw(gid, big=False):
    g = Gun(gid)
    s = 1.15 if big else 1.0
    body = 'metal'; furn = 'tan' if big else 'poly'
    g.prof(body, [(0.07, 0.03 * s), (0.07, -0.036 * s), (-0.2, -0.036 * s), (-0.22, -0.02), (-0.22, 0.03 * s)], 0.044 * s, bevel=0.003)
    g.prism(body, [(-0.023 * s, 0.0), (0.023 * s, 0.0), (0.02 * s, 0.014), (-0.02 * s, 0.014)], -0.16, 0.06, 0.002, y=0.03 * s)   # feed tray cover
    g.rail(0.05, -0.15, 0.044 * s, m='metal')
    g.box('steel', (0.006, 0.01, 0.016), (-0.026 * s, 0.024, -0.08), 0.0008)                            # cover latch
    g.prof(furn, [(0.01, -0.034), (0.046, -0.034), (0.07, -0.112), (0.062, -0.122), (0.04, -0.124), (0.022, -0.06)], 0.028, bevel=0.003, segs=3)
    g.prof('steel', [(-0.05, -0.034), (-0.054, -0.052), (0.004, -0.052), (0.012, -0.036), (0.004, -0.043), (-0.044, -0.046), (-0.044, -0.034)], 0.008, bevel=0.0008)
    g.prof('steel', [(-0.02, -0.034), (-0.022, -0.048), (-0.017, -0.049), (-0.014, -0.035)], 0.004, bevel=0.0004)
    # heat shield + barrel + gas cylinder
    L = 0.62 if big else 0.52
    g.prism(furn, [(-0.024, -0.026), (0.024, -0.026), (0.026, 0.0), (0.024, 0.022), (-0.024, 0.022), (-0.026, 0.0)], -0.36, -0.22, 0.003, segs=3, y=BORE)
    g.rail(-0.23, -0.35, BORE - 0.026, m='metal') if False else None
    g.lathe('metal', [(-0.22, 0.012 * s), (-L + 0.06, 0.011 * s), (-L + 0.05, 0.0095 * s), (-L, 0.0095 * s)], y=BORE, seg=18)
    g.prism('metal', [(-0.013, 0.012), (0.013, 0.012), (0.014, 0.028), (0.0, 0.034), (-0.014, 0.028)], -0.42, -0.22, 0.0015, y=BORE)   # perforated shroud top
    for i in range(6): g.box('poly', (0.03, 0.004, 0.012), (0, BORE + 0.03, -0.24 - i * 0.03), 0)
    g.tube('metal', 0.008 * s, -0.36, -0.48 if not big else -0.56, y=BORE - 0.022, seg=14)
    g.lathe('metal', [(-L, 0.013), (-L - 0.05, 0.013), (-L - 0.05, 0.01)], y=BORE, seg=18)                 # flash hider
    for k in range(4): g.box('poly', (0.0035, 0.0035, 0.035), (math.cos(k * 1.57 + 0.6) * 0.0125, BORE + math.sin(k * 1.57 + 0.6) * 0.0125, -L - 0.025), 0)
    g.prof('metal', [(-L + 0.07, 0.0), (-L + 0.07, 0.04), (-L + 0.085, 0.05), (-L + 0.095, 0.05), (-L + 0.1, 0.0)], 0.014, bevel=0.001)   # front sight post base
    for sx in (-0.008, 0.008): g.prism('steel', [(-0.003, -0.003), (0.003, -0.003), (0.003, 0.003), (-0.003, 0.003)], -L + 0.12, -0.38, 0.0008, x=sx, y=BORE - 0.035)   # folded bipod
    g.box('steel', (0.024, 0.016, 0.02), (0, BORE - 0.03, -0.37), 0.001)
    # carry handle
    g.prof('poly', [(-0.2, 0.03), (-0.26, 0.03), (-0.26, 0.07), (-0.2, 0.07), (-0.205, 0.064), (-0.255, 0.064), (-0.255, 0.036), (-0.205, 0.036)], 0.012, bevel=0.0015)
    # stock
    g.prof(furn, [(0.07, 0.026), (0.3, 0.022), (0.305, -0.085), (0.29, -0.09), (0.15, -0.045), (0.07, -0.03)], 0.04, bevel=0.0035, segs=3)
    g.prof('rubber', [(0.3, 0.024), (0.314, 0.024), (0.316, -0.09), (0.302, -0.09)], 0.042, bevel=0.002)
    g.use('irons'); g.prof('metal', [(0.03, 0.044 * s), (0.0, 0.044 * s), (0.006, 0.07), (0.024, 0.07)], 0.02, bevel=0.0012)
    g.box('steel', (0.002, 0.012, 0.002), (0, 0.06, -L + 0.09), 0.0002); g.use('body')
    # box magazine hanging left with belt
    g.use('mag', (-0.018, -0.036 * s, -0.11)); py, pz = -0.036 * s, -0.11
    g.prof('od' if not big else 'tan', [(pz + 0.06, py), (pz - 0.06, py), (pz - 0.065, py - 0.11), (pz + 0.065, py - 0.11)], 0.075, x=-0.018, bevel=0.006, segs=3)
    g.box('brass', (0.02, 0.022, 0.03), (0.01, py + 0.006, pz), 0.002)
    g.use('body')
    g.anch = A(hand_r=[0, -0.082, 0.045], hand_l=[0, -0.008, -0.3], len=L + 0.05, sightY=0.07, railY=0.044 * s + 0.0085, opticZ=-0.06, adsZ=-0.3, barrelR=0.012 * s,
               underY=BORE - 0.03, underZ=-0.32, laser=[0.03, BORE, -0.34], stockZ=0.07, stockY=0.0, magStyle='box', magReach=0.2)
    return g.save()

def rpk():
    # RPK (AKM-pattern stamped receiver, club-foot stock, 40-round magazine), traced one-to-one from
    # File:7.62mm light machine gun RPK.png (Wikimedia Commons). 1040 mm; muzzle at z -0.734, butt at 0.306.
    g = Gun('hailstorm')
    rec = g.prof('metal', [(-0.172, 0.030), (-0.172, -0.0228), (-0.128, -0.0246), (-0.1255, -0.0318), (0.09, -0.0318), (0.09, 0.0083), (0.0846, 0.0083),
                           (0.0805, 0.0188), (0.074, 0.024), (0.068, 0.0285), (0.062, 0.030)], 0.0245, bevel=0.0012)
    if HQ2:
        def cuts(g):
            g.box('poly', (0.006, 0.0095, 0.062), (0.0122, 0.0205, -0.077), 0)                       # ejection port (right)
            g.box('poly', (0.0245, 0.003, 0.012), (0, -0.0318, -0.03), 0)
            for sx in (-1, 1): g.xcyl('poly', 0.0075, 0.0026, (sx * 0.0122, -0.016, -0.098), 22)    # AKM magazine guide dimples
        g.slots(rec, cuts)
        g.prof('steel', [(-0.105, 0.012), (-0.05, 0.012), (-0.05, 0.0245), (-0.105, 0.0245)], 0.0016, x=0.0112, bevel=0.0003)   # bolt in the port
    # stamped AKM dust cover (ribbed)
    g.prof('metal', [(-0.149, 0.0295), (0.06, 0.0295), (0.067, 0.0305), (0.062, 0.0352), (0.0577, 0.0372), (0.0561, 0.0389), (-0.149, 0.0408)], 0.0262, bevel=0.0016, segs=3)
    for z in (-0.14, -0.128, 0.028, 0.04, 0.052):
        g.box('metal', (0.0205, 0.0014, 0.0042), (0, 0.0412 if z < 0 else 0.0396, z), 0.0004)
    g.box('metal', (0.011, 0.0012, 0.16), (0, 0.0409, -0.055), 0.0005)                                  # pressed stiffening rib on top
    g.box('steel', (0.007, 0.006, 0.005), (0, 0.006, 0.0915), 0.0006)                                   # cover latch
    # left side: front trunnion plate with rivets, trigger-pin retaining plate
    g.prof('metal', [(-0.1, 0.0104), (-0.1715, 0.0104), (-0.1715, -0.0196), (-0.1, -0.0196)], 0.0012, x=-0.0128, bevel=0.0004)   # left: trunnion plate
    g.prof('metal', [(-0.107, 0.018), (-0.172, 0.018), (-0.172, 0.011), (-0.107, 0.011)], 0.0018, x=-0.0131, bevel=0.0005)     # left: guide bar
    for z, y in ((-0.144, 0.005), (-0.161, -0.0086), (-0.115, -0.0142), (0.071, 0.0028)):
        for sx in (-1, 1): g.xcyl('steel', 0.0022, 0.0014, (sx * 0.0131, y, z), 14)
    tp = [(0.053, -0.0095), (0.046, -0.0004), (0.035, 0.0004), (-0.061, 0.0004), (-0.074, -0.004), (-0.078, -0.0105), (-0.072, -0.018), (-0.06, -0.0205),
          (-0.01, -0.0256), (0.012, -0.0256), (0.04, -0.021), (0.05, -0.016)]
    g.prof('steel', tp, 0.0015, x=-0.0128, bevel=0.0003)
    if HQ2:
        for z0, z1 in ((0.034, -0.008), (-0.026, -0.06)):
            g.prof('metal', [(z0, -0.0075), (z1, -0.0075), (z1, -0.0135), (z0, -0.0135)], 0.0012, x=-0.0138, bevel=0.0003)   # spring windows
        for z, y in ((0.046, -0.0095), (-0.017, -0.0095), (-0.071, -0.0105), (0.008, -0.018), (-0.038, -0.016)):
            g.xcyl('steel', 0.0024, 0.0025, (-0.0138, y, z), 14)
    # right side: carrier handle, selector lever
    g.prism('steel', [(0.0, -0.003), (0.016, -0.003), (0.016, 0.003), (0.0, 0.003)], -0.113, -0.103, 0.0012, x=0.0125, y=0.026)
    g.xcyl('steel', 0.0036, 0.008, (0.03, 0.026, -0.108), 16)
    g.prof('steel', [(-0.068, 0.0125), (-0.064, 0.0205), (0.06, 0.0255), (0.072, 0.026), (0.075, 0.021), (0.072, 0.016), (0.06, 0.0175), (-0.055, 0.0115)], 0.0024, x=0.0138, bevel=0.0004)
    g.xcyl('steel', 0.0042, 0.003, (0.0142, 0.0205, 0.07), 18)
    # trigger guard, trigger, magazine catch (traced)
    g.prof('steel', [(0.015, -0.0309), (0.015, -0.0559), (0.0116, -0.0573), (0.0108, -0.0609), (0.0068, -0.0631), (0.0014, -0.0648), (-0.0111, -0.0657),
                     (-0.0361, -0.0639), (-0.0407, -0.0621), (-0.043, -0.0578), (-0.043, -0.0309), (-0.0396, -0.0309), (-0.0403, -0.0574), (-0.037, -0.0623),
                     (-0.0299, -0.0632), (-0.0011, -0.0649), (0.0052, -0.0631), (0.0074, -0.0598), (0.0109, -0.0528), (0.0118, -0.0431), (0.0121, -0.0309)], 0.0075, bevel=0.0007)
    g.prof('steel', [(0.0035, -0.0309), (0.0031, -0.0327), (0.0, -0.0377), (0.0, -0.0431), (-0.0018, -0.0476), (-0.0054, -0.0511), (-0.012, -0.0559),
                     (-0.0148, -0.0567), (-0.0138, -0.0542), (-0.0101, -0.0524), (-0.007, -0.0493), (-0.0052, -0.0458), (-0.0042, -0.0386), (-0.0045, -0.0309)], 0.0055, bevel=0.0006)
    g.prof('steel', [(-0.0487, -0.0309), (-0.0487, -0.0568), (-0.0509, -0.0589), (-0.0519, -0.0644), (-0.0524, -0.0692), (-0.0535, -0.0672), (-0.0544, -0.0582),
                     (-0.0596, -0.0531), (-0.0615, -0.0484), (-0.0606, -0.0421), (-0.0647, -0.0407), (-0.067, -0.0429), (-0.0687, -0.0537), (-0.0699, -0.0309)], 0.012, bevel=0.0007)
    g.xcyl('steel', 0.002, 0.0135, (0, -0.045, -0.058), 12)
    # pistol grip (traced: AKM grip with the flared heel)
    gp = g.prof('wood', [(0.0131, -0.0309), (0.0131, -0.0559), (0.0185, -0.0577), (0.0234, -0.0626), (0.0261, -0.0707), (0.0279, -0.0797), (0.0306, -0.0887),
                         (0.035, -0.0992), (0.0386, -0.1099), (0.0413, -0.1188), (0.0413, -0.1244), (0.0395, -0.1296), (0.0395, -0.1333), (0.0425, -0.1363),
                         (0.0443, -0.1372), (0.0523, -0.1381), (0.0614, -0.1354), (0.0721, -0.1309), (0.0749, -0.1309), (0.0796, -0.1271), (0.0814, -0.1244),
                         (0.0814, -0.1179), (0.0787, -0.1082), (0.076, -0.1009), (0.0725, -0.0894), (0.0697, -0.0813), (0.0663, -0.0698), (0.0635, -0.0644),
                         (0.0626, -0.0554), (0.0644, -0.0512), (0.068, -0.0457), (0.0707, -0.0429), (0.0716, -0.0357), (0.0747, -0.0353), (0.0747, -0.0309)], 0.03, bevel=0.0045, segs=4)
    if HQ2:
        gp['grain'] = 1
        g.xcyl('steel', 0.0034, 0.0305, (0, -0.118, 0.06), 16)
        for i in range(9):
            for j in range(4):
                g.box('wood', (0.0306, 0.0024, 0.0024), (0, -0.06 - i * 0.0072, 0.031 + j * 0.0068 + i * 0.0026), 0.0003, rx=0.785)   # diamond checkering
    # rear sight block + leaf
    g.prof('metal', [(-0.15, 0.0172), (-0.15, 0.0505), (-0.1621, 0.0505), (-0.1837, 0.0505), (-0.2, 0.0505), (-0.2134, 0.0505), (-0.218, 0.049), (-0.2189, 0.0456),
                     (-0.2219, 0.0441), (-0.2219, 0.0172)], 0.0255, bevel=0.0015)
    g.use('irons')
    g.prof('metal', [(-0.1478, 0.0589), (-0.1493, 0.0531), (-0.1586, 0.0505), (-0.2059, 0.0502), (-0.2059, 0.0549), (-0.2043, 0.0561), (-0.1999, 0.0565),
                     (-0.1843, 0.0557), (-0.1691, 0.0557), (-0.1528, 0.0545), (-0.1518, 0.0575), (-0.1501, 0.0591)], 0.0165, bevel=0.0006)
    for sx in (-1, 1): g.box('metal', (0.0045, 0.0045, 0.0012), (sx * 0.0055, 0.0592, -0.1488), 0.0002)
    g.prof('steel', [(-0.168, 0.0545), (-0.157, 0.0545), (-0.1581, 0.0569), (-0.1624, 0.0584), (-0.1648, 0.058), (-0.168, 0.0565)], 0.019, bevel=0.0005)
    g.xcyl('steel', 0.0028, 0.0055, (0.0118, 0.0565, -0.1625), 14)
    for k in range(10): g.box('steel', (0.0166, 0.0004, 0.0006), (0, 0.0559, -0.2035 + k * 0.0045), 0)
    g.xcyl('steel', 0.0044, 0.006, (-0.0155, 0.0535, -0.163), 16)                                     # windage knob (RPK leaf)
    g.use('body')
    g.xcyl('steel', 0.0035, 0.028, (0, 0.046, -0.206), 16)
    # gas tube, upper handguard, lower handguard (AKM finger grooves), retainer
    gt = g.tube('metal', 0.0095, -0.2215, -0.412, y=0.033, seg=18)
    if HQ2 and gt:
        def vents(g):
            g.box('poly', (0.03, 0.0048, 0.012), (0, 0.034, -0.374), 0.0015)
            for k in range(3): g.xcyl('poly', 0.002, 0.03, (0, 0.035, -0.386 - k * 0.0065), 12)
        g.slots(gt, vents)
    g.prism('wood', [(-0.0158, 0.0202), (0.0158, 0.0202), (0.0168, 0.032), (0.0135, 0.0445), (0.0072, 0.0503), (-0.0072, 0.0503), (-0.0135, 0.0445), (-0.0168, 0.032)],
            -0.3285, -0.2265, 0.003, segs=3)
    g.lathe('steel', [(-0.2215, 0.0132), (-0.2265, 0.0132)], y=0.0345, seg=20)
    g.lathe('steel', [(-0.3285, 0.0128), (-0.3315, 0.0118)], y=0.034, seg=20)
    lh = g.prof('wood', [(-0.181, 0.0185), (-0.181, -0.0264), (-0.1907, -0.0282), (-0.2006, -0.0291), (-0.2114, -0.0296), (-0.2258, -0.0291), (-0.2339, -0.0263),
                         (-0.2444, -0.0232), (-0.2668, -0.0228), (-0.3052, -0.0226), (-0.315, -0.0246), (-0.3232, -0.0246), (-0.3276, -0.0228), (-0.3305, -0.0211),
                         (-0.3305, 0.0185), (-0.315, 0.0185), (-0.3125, 0.0173), (-0.2864, 0.0173), (-0.2811, 0.0188), (-0.2682, 0.0188), (-0.2624, 0.0173),
                         (-0.2364, 0.0168), (-0.2338, 0.0182), (-0.225, 0.0185)], 0.038, bevel=0.0055, segs=4)
    if HQ2:
        def grooves(g):                                                                                  # finger grooves cut into both sides
            for z in (-0.247, -0.262, -0.277, -0.292):
                for sx in (-1, 1): g.box('poly', (0.006, 0.026, 0.0062), (sx * 0.0195, -0.004, z), 0.0025)
        g.slots(lh, grooves)
        g.prof('steel', [(-0.3335, 0.0), (-0.343, 0.0), (-0.3445, -0.0085), (-0.3355, -0.009)], 0.003, x=0.0155, bevel=0.0004)
        g.xcyl('steel', 0.0024, 0.0405, (-0.0, -0.016, -0.32), 12)                                         # handguard pin (left/right)
    g.prof('steel', [(-0.172, 0.0185), (-0.181, 0.0185), (-0.181, -0.022), (-0.172, -0.022)], 0.031, bevel=0.0008)        # rear ferrule
    g.prof('steel', [(-0.3305, 0.0225), (-0.3395, 0.0225), (-0.3395, -0.0045), (-0.3305, -0.0065)], 0.027, bevel=0.0012)  # front retainer
    # heavy barrel, gas block, barrel band, bipod (folded), front sight (traced), thread protector, cleaning rod
    barrel(g, -0.181, -0.72, r=0.0092)
    gb = g.prof('metal', [(-0.4, 0.0423), (-0.4, -0.004), (-0.4456, -0.0041), (-0.4465, -0.0005), (-0.4699, -0.0005), (-0.4699, 0.0175), (-0.4465, 0.0175),
                          (-0.4449, 0.0199), (-0.4368, 0.0208), (-0.4286, 0.0253), (-0.421, 0.0338), (-0.4175, 0.0391), (-0.4162, 0.0423)], 0.0225, bevel=0.0014)
    if HQ2:
        g.xcyl('steel', 0.0028, 0.0235, (0, 0.008, -0.433), 14); g.xcyl('steel', 0.0024, 0.0235, (0, 0.008, -0.408), 12)
    g.lathe('steel', [(-0.534, 0.0112), (-0.5405, 0.0112)], y=0.0105, seg=20)                       # barrel band
    g.lathe('steel', [(-0.662, 0.0118), (-0.688, 0.0118)], y=0.0105, seg=22)                        # bipod clamp
    g.box('steel', (0.026, 0.012, 0.022), (0, -0.002, -0.675), 0.001)
    for sx in (-0.0075, 0.0075):
        g.prism('steel', [(-0.003, -0.003), (0.003, -0.003), (0.003, 0.003), (-0.003, 0.003)], -0.67, -0.475, 0.0008, x=sx, y=-0.009)
        g.box('steel', (0.006, 0.004, 0.03), (sx * 1.6, -0.0125, -0.482), 0.0006)                 # feet
    g.prof('steel', [(-0.556, 0.0005), (-0.566, 0.0005), (-0.566, -0.014), (-0.556, -0.014)], 0.022, bevel=0.0006)   # leg clip
    fs = g.prof('metal', [(-0.66, 0.0199), (-0.6885, 0.0218), (-0.6885, 0.0249), (-0.6921, 0.0303), (-0.6992, 0.0463), (-0.701, 0.0499), (-0.7019, 0.0636),
                          (-0.7055, 0.0656), (-0.7152, 0.0656), (-0.717, 0.0634), (-0.7179, 0.0249), (-0.7249, 0.0199), (-0.7249, 0.0032), (-0.7161, -0.0037),
                          (-0.7122, -0.0058), (-0.6639, -0.0058), (-0.66, -0.004)], 0.0205, bevel=0.0012)
    if HQ2:
        def fsw(g):
            g.box('poly', (0.03, 0.0135, 0.0208), (0, 0.032, -0.705), 0.002)
            g.box('poly', (0.0112, 0.03, 0.0112), (0, 0.064, -0.71), 0)
        g.slots(fs, fsw)
        g.xcyl('steel', 0.005, 0.0215, (0, 0.0485, -0.709), 18)
    g.box('steel', (0.0024, 0.016, 0.0028), (0, 0.054, -0.71), 0.0003)
    g.lathe('steel', [(-0.72, 0.0086), (-0.7245, 0.0086), (-0.7252, 0.0066), (-0.7298, 0.0066), (-0.732, 0.0076), (-0.7336, 0.0068), (-0.734, 0.0046)], y=0.0125, seg=22)
    g.lathe('steel', [(-0.335, 0.0022), (-0.6605, 0.0022)], x=0, y=-0.0083, seg=10)
    # club-foot stock (traced), butt plate, sling swivel, screws
    g.prof('steel', [(0.09, 0.0083), (0.0965, 0.0078), (0.0965, -0.0392), (0.09, -0.0318)], 0.0285, bevel=0.001)
    g.prof('wood', [(0.0951, 0.0083), (0.1159, 0.0048), (0.1535, 0.0003), (0.2, -0.0065), (0.25, -0.0125), (0.3001, -0.0184), (0.301, -0.0188), (0.2965, -0.0556),
                    (0.2925, -0.0859), (0.2915, -0.1057), (0.2895, -0.1245), (0.2865, -0.1274), (0.2814, -0.1274), (0.258, -0.1247), (0.2178, -0.1193),
                    (0.191, -0.1158), (0.1883, -0.1148), (0.1826, -0.1092), (0.1807, -0.1003), (0.1799, -0.0813), (0.1764, -0.0716), (0.1719, -0.0663),
                    (0.1696, -0.0622), (0.1581, -0.0542), (0.1446, -0.0497), (0.1204, -0.0433), (0.1025, -0.0407), (0.0951, -0.0389)], 0.037, bevel=0.0045, segs=4)
    g.prof('steel', [(0.301, -0.0188), (0.3039, -0.0194), (0.3059, -0.0237), (0.305, -0.03), (0.3005, -0.0556), (0.296, -0.0859), (0.2951, -0.1057),
                     (0.2932, -0.1236), (0.2885, -0.1274), (0.2865, -0.1274), (0.2895, -0.1245), (0.2915, -0.1057), (0.2925, -0.0859), (0.2965, -0.0556)], 0.038, bevel=0.0012)
    if HQ2:
        for z, y in ((0.272, -0.0276), (0.264, -0.1036), (0.096, -0.0156)):
            for sx in (-1, 1): g.xcyl('steel', 0.0018, 0.0012, (sx * 0.0187, y, z), 12)
        g.prof('steel', [(0.208, -0.093), (0.24, -0.093), (0.24, -0.101), (0.208, -0.101)], 0.0015, x=-0.0192, bevel=0.0003)
        g.xcyl('steel', 0.0028, 0.004, (-0.0202, -0.097, 0.236), 12)
        sl = [(0.215 + 0.011 * math.cos(a), -0.105 + 0.016 * math.sin(a)) for a in [k / 16 * math.tau for k in range(16)]]
        for k in range(16):
            a, b = sl[k], sl[(k + 1) % 16]
            g.box('steel', (0.0024, 0.0024, math.dist(a, b) + 0.0008), (-0.0214, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2), 0.0002, rx=math.atan2(b[1] - a[1], -(b[0] - a[0])))
    # 75-round drum (the game's RPK feeds from the drum; real size: ~150 mm across, ~66 mm thick)
    py, pz = -0.031, -0.097
    g.use('mag', (0, py, pz))
    g.prof('metal', [(-0.0665, -0.0289), (-0.1259, -0.0289), (-0.1265, -0.036), (-0.131, -0.06), (-0.12, -0.072), (-0.074, -0.072), (-0.069, -0.05)], 0.026, bevel=0.0018)   # feed tower
    g.prof('metal', [(-0.068, -0.034), (-0.1255, -0.034), (-0.1265, -0.0395), (-0.0692, -0.0395)], 0.0275, bevel=0.0008)
    g.prof('steel', [(-0.1225, -0.0289), (-0.131, -0.0289), (-0.131, -0.036), (-0.1265, -0.036)], 0.012, bevel=0.0006)
    cz, cy = -0.104, -0.138
    circ = lambda r, n: [(cz + math.cos(k / n * math.tau) * r, cy + math.sin(k / n * math.tau) * r) for k in range(n)]
    g.prof('metal', circ(0.075, 48), 0.062, bevel=0.005, segs=3)                 # shell
    g.prof('metal', circ(0.066, 48), 0.0656, bevel=0.0012)                        # face plates (stepped rim)
    g.prof('metal', circ(0.047, 40), 0.0672, bevel=0.0012)                        # pressed inner ring
    g.prof('steel', circ(0.019, 24), 0.0715, bevel=0.0012)                        # hub
    g.prof('steel', [(cz + 0.004, cy + 0.016), (cz - 0.004, cy + 0.016), (cz - 0.004, cy - 0.016), (cz + 0.004, cy - 0.016)], 0.004, x=-0.0375, bevel=0.0006)   # winding key (left)
    if HQ2:
        for k in range(12):
            a = k / 12 * math.tau
            for sx in (-1, 1): g.xcyl('steel', 0.0017, 0.0012, (sx * 0.0331, cy + math.sin(a) * 0.0705, cz + math.cos(a) * 0.0705), 10)   # rim rivets
        for k in range(6):
            a = k / 6 * math.tau + 0.26
            for sx in (-1, 1): g.box('metal', (0.0012, 0.0038, 0.022), (sx * 0.0337, cy + math.sin(a) * 0.0335, cz + math.cos(a) * 0.0335), 0.0003, rx=-a)   # radial pressings
        g.prof('steel', [(cz - 0.073, cy + 0.006), (cz - 0.08, cy + 0.006), (cz - 0.08, cy - 0.012), (cz - 0.073, cy - 0.012)], 0.02, bevel=0.0006)   # latch
        cyr = -0.0205
        for sx in (-1, 1): g.prof('metal', [(-0.068, -0.0255), (-0.122, -0.0255), (-0.118, -0.0215), (-0.072, -0.0215)], 0.003, x=sx * 0.0092, bevel=0.0006)
        g.lathe('brass', [(-0.07, 0.0055), (-0.108, 0.0058), (-0.112, 0.0052), (-0.116, 0.0042), (-0.121, 0.004)], y=cyr, seg=18)
        g.lathe('steel', [(-0.121, 0.004), (-0.132, 0.0036), (-0.139, 0.002), (-0.142, 0.0004)], y=cyr, seg=14)
    g.use('body')
    g.anch = A(hand_r=[0, -0.084, 0.047], hand_l=[0, -0.012, -0.285], len=0.734, sightY=0.056, railY=0.041, opticZ=-0.07, adsZ=-0.32, barrelR=0.011, underY=-0.024,
               underZ=-0.3, laser=[0.03, 0.0, -0.32], stockZ=0.09, stockY=0.0, magStyle='drum', magReach=0.18)
    return g.save()

res = {}
WHICH = globals().get('ONLY', None)
for f, a in ((mp5, ('viper', False)), (mp5, ('whisper', True)), (mac10, ()), (p90, ()), (ump45, ()), (mp7, ()), (m249, ()), (m240, ()), (rpk, ())):
    if WHICH and f.__name__ not in WHICH: continue
    try: res[f.__name__ + str(a)] = f(*a)
    except Exception as e:
        import traceback; traceback.print_exc(); res[f.__name__ + str(a)] = 'ERR ' + str(e)
print('BATCH C', res)
json.dump(res, open(os.path.join(OUT, 'batch_c.json'), 'w'))
