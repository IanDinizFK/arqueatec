import re

# ViewBox 0 0 100 230
# Matching nofire_crop.png exactly:
# Left flame: S-curved, rising from base (50, 230) up to tip (32, 0)
# Right flame: rising from base (52, 230) up to tip (98, 105)

svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 230" fill="none">
  <defs>
    <linearGradient id="flameMainGrad" x1="25" y1="230" x2="35" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stopColor="#c2410c" />
      <stop offset="25%" stopColor="#ea580c" />
      <stop offset="60%" stopColor="#f97316" />
      <stop offset="85%" stopColor="#fbbf24" />
      <stop offset="100%" stopColor="#fef08a" />
    </linearGradient>
    <linearGradient id="flameRightGrad" x1="55" y1="230" x2="95" y2="105" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stopColor="#c2410c" />
      <stop offset="35%" stopColor="#ea580c" />
      <stop offset="70%" stopColor="#f97316" />
      <stop offset="100%" stopColor="#fbbf24" />
    </linearGradient>
  </defs>
  <!-- Chama principal (esquerda, corpo esguio em S) -->
  <path
    d="M 52 230
       C 32 226, 14 205, 5 168
       C -3 130, 7 88, 18 52
       C 24 34, 30 18, 32 0
       C 35 18, 47 38, 56 65
       C 67 95, 67 128, 58 158
       C 52 178, 46 198, 52 230 Z"
    fill="url(#flameMainGrad)"
  />
  <!-- Chama secundária (direita, língua menor que se desgarra do corpo) -->
  <path
    d="M 52 230
       C 58 208, 70 182, 84 150
       C 92 132, 97 118, 98 105
       C 95 120, 86 138, 76 154
       C 66 172, 57 195, 52 230 Z"
    fill="url(#flameRightGrad)"
  />
</svg>"""

with open(r"C:\Users\Ian Diniz\.gemini\antigravity-ide\brain\6dfea0b5-8e38-43a5-9781-5c903fc03cfc\flame_test.svg", "w", encoding="utf-8") as f:
    f.write(svg)

print("Saved flame_test.svg")
