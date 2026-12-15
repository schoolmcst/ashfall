# Packs the scanned gun surfaces into game/src/gunscan.js (run after changing hq/gunscan_*.jpg).
# Scans by polyhaven.com, CC0: Rosewood Veneer1 (Jenelle van Heerden), Green Metal Rust + Leather White (Rob Tuytel).
# gunscan_w.jpg = wood colour; gunscan_d.jpg = R wood height, G metal roughness (scratches, rubs), B polymer grain height.
import base64, os
H = os.path.dirname(os.path.abspath(__file__))
b = lambda f: base64.b64encode(open(os.path.join(H, f), 'rb').read()).decode()
open(os.path.join(H, '..', 'game', 'src', 'gunscan.js'), 'w').write(
  '/* scanned surfaces for the guns (polyhaven.com, CC0): made by hq/gunscan.py */\n'
  "const GSCAN_W = 'data:image/jpeg;base64," + b('gunscan_w.jpg') + "';\n"
  "const GSCAN_D = 'data:image/jpeg;base64," + b('gunscan_d.jpg') + "';\n")
