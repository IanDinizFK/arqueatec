svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 130" fill="none">
  <defs>
    <linearGradient id="badgeFlameMain" x1="58" y1="230" x2="35" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stopColor="#c2410c" />
      <stop offset="25%" stopColor="#ea580c" />
      <stop offset="60%" stopColor="#f97316" />
      <stop offset="85%" stopColor="#fbbf24" />
      <stop offset="100%" stopColor="#fef08a" />
    </linearGradient>
    <linearGradient id="badgeFlameRight" x1="55" y1="230" x2="95" y2="105" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stopColor="#c2410c" />
      <stop offset="35%" stopColor="#ea580c" />
      <stop offset="70%" stopColor="#f97316" />
      <stop offset="100%" stopColor="#fbbf24" />
    </linearGradient>
  </defs>

  <!-- Top Line: NO -->
  <text x="35" y="58" font-family="'Inter', 'Montserrat', -apple-system, sans-serif" font-weight="900" font-size="60" fill="#ffffff" letter-spacing="2">NO</text>

  <!-- Bottom Line: F -->
  <text x="4" y="125" font-family="'Inter', 'Montserrat', -apple-system, sans-serif" font-weight="900" font-size="58" fill="#ffffff">F</text>

  <!-- Flame rising from baseline y=125 up into space between N and O (y=50) -->
  <g transform="translate(46, 48) scale(0.39, 0.34)">
    <path
      d="M 52 230
         C 32 226, 14 205, 5 168
         C -3 130, 7 88, 18 52
         C 24 34, 30 18, 32 0
         C 35 18, 47 38, 56 65
         C 67 95, 67 128, 58 158
         C 52 178, 46 198, 52 230 Z"
      fill="url(#badgeFlameMain)"
    />
    <path
      d="M 52 230
         C 58 208, 70 182, 84 150
         C 92 132, 97 118, 98 105
         C 95 120, 86 138, 76 154
         C 66 172, 57 195, 52 230 Z"
      fill="url(#badgeFlameRight)"
    />
  </g>

  <!-- Bottom Line: RE -->
  <text x="80" y="125" font-family="'Inter', 'Montserrat', -apple-system, sans-serif" font-weight="900" font-size="58" fill="#ffffff" letter-spacing="1">RE</text>
</svg>"""

with open(r"e:\github\arqueatec\frontend\public\assets\nofire-lockup.svg", "w", encoding="utf-8") as f:
    f.write(svg)

print("Saved nofire-lockup.svg")
