const DEFS_COMMON = (p, c1, c2, glow) => `
  <radialGradient id="${p}-bg" cx="50%" cy="36%" r="72%">
    <stop offset="0%" stop-color="${c1}" stop-opacity="0.55"/>
    <stop offset="52%" stop-color="${c2}" stop-opacity="0.85"/>
    <stop offset="100%" stop-color="#070b14"/>
  </radialGradient>
  <linearGradient id="${p}-rim" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="#ffe7ad"/><stop offset="45%" stop-color="#b88a44"/><stop offset="100%" stop-color="#5b3d1b"/>
  </linearGradient>
  <filter id="${p}-glow" x="-40%" y="-40%" width="180%" height="180%">
    <feGaussianBlur stdDeviation="3.2" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <linearGradient id="${p}-metal" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="${glow}" stop-opacity="0.9"/>
    <stop offset="45%" stop-color="${c2}"/>
    <stop offset="100%" stop-color="#101624"/>
  </linearGradient>`;

const FRAME = (p, accent) => `
  <rect x="3" y="3" width="194" height="194" rx="24" fill="url(#${p}-bg)" stroke="url(#${p}-rim)" stroke-width="3.5"/>
  <rect x="9" y="9" width="182" height="182" rx="19" fill="none" stroke="${accent}" stroke-opacity="0.32" stroke-width="1"/>
  <circle cx="100" cy="88" r="74" fill="none" stroke="${accent}" stroke-opacity="0.22" stroke-width="1.2" stroke-dasharray="4 5"/>
  <path d="M18 46 V18 H46 M154 18 H182 V46 M182 154 V182 H154 M46 182 H18 V154" fill="none" stroke="url(#${p}-rim)" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M0 150 Q100 118 200 150 L200 200 L0 200 Z" fill="#050912" fill-opacity="0.38"/>`;

const wrap = (p, title, body, extraDefs = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${body.replace('<defs>__DEFS__</defs>', `<defs>${extraDefs}</defs>`).replace('__TITLE__', title)}</svg>`;

const titan = wrap('titan', '重岳', `
  <defs>__DEFS__</defs>
  <title>__TITLE__</title>
  ${FRAME('titan', '#58ffe0')}
  <g opacity="0.45" stroke="#58ffe0" fill="none">
    <polygon points="100,22 155,53 155,114 100,145 45,114 45,53" stroke-width="1.2"/>
    <circle cx="100" cy="84" r="56" stroke-width="1" stroke-dasharray="10 6"/>
  </g>
  <!-- Warhammer shaft and head behind right shoulder -->
  <g transform="rotate(-24 150 120)">
    <rect x="146" y="22" width="9" height="160" rx="3" fill="#3a2c22" stroke="#8a6b42" stroke-width="1.5"/>
    <polygon points="112,16 172,10 182,24 178,50 116,54 108,40" fill="url(#titan-metal)" stroke="#58ffe0" stroke-opacity="0.55" stroke-width="1.5"/>
    <rect x="122" y="22" width="46" height="7" fill="#58ffe0" opacity="0.8" filter="url(#titan-glow)"/>
  </g>
  <!-- Cape and back rock armor -->
  <path d="M46 118 L24 192 L74 192 L88 124 Z" fill="#12353a" stroke="#2d6b6c" stroke-width="1.5"/>
  <path d="M152 118 L178 192 L126 192 L112 124 Z" fill="#12353a" stroke="#2d6b6c" stroke-width="1.5"/>
  <polygon points="54,108 40,86 62,72 78,96" fill="#2b3f52" stroke="#5b768d" stroke-width="1.4"/>
  <polygon points="146,108 160,86 138,72 122,96" fill="#2b3f52" stroke="#5b768d" stroke-width="1.4"/>
  <!-- Massive layered shoulders and torso -->
  <polygon points="24,144 32,110 58,96 88,108 90,146 62,168 30,164" fill="url(#titan-armor)" stroke="#1b2734" stroke-width="2"/>
  <polygon points="32,110 58,96 88,108 72,120 44,126" fill="#58748a" opacity="0.55"/>
  <polygon points="28,146 44,126 76,124 90,146 62,168 30,164" fill="#273849" stroke="#d5ad5d" stroke-width="1.6"/>
  <polygon points="176,144 168,110 142,96 112,108 110,146 138,168 170,164" fill="url(#titan-armor)" stroke="#1b2734" stroke-width="2"/>
  <polygon points="168,110 142,96 112,108 128,120 156,126" fill="#58748a" opacity="0.55"/>
  <polygon points="172,146 156,126 124,124 110,146 138,168 170,164" fill="#273849" stroke="#d5ad5d" stroke-width="1.6"/>
  <polygon points="60,118 100,108 140,118 136,176 100,192 64,176" fill="url(#titan-chest)" stroke="#d5ad5d" stroke-width="2"/>
  <path d="M68 126 L100 118 L132 126" fill="none" stroke="#8aa6bc" stroke-width="3" opacity="0.7"/>
  <polygon points="100,126 114,142 100,158 86,142" fill="#58ffe0" filter="url(#titan-glow)"/>
  <polygon points="100,126 114,142 100,158 86,142" fill="none" stroke="#e6fff9" stroke-width="1.5"/>
  <!-- Gorget and horned greathelm -->
  <path d="M74 108 Q100 122 126 108 L122 122 Q100 134 78 122 Z" fill="#d5ad5d" stroke="#5e441c" stroke-width="1.5"/>
  <path d="M70 52 Q100 28 130 52 L132 86 L120 110 L100 116 L80 110 L68 86 Z" fill="url(#titan-helm)" stroke="#182330" stroke-width="2.2"/>
  <path d="M70 54 Q100 36 130 54" fill="none" stroke="#8ba9c0" stroke-width="3" opacity="0.7"/>
  <path d="M100 30 L108 46 L104 76 L100 84 L96 76 L92 46 Z" fill="#d5ad5d" stroke="#6c4f22" stroke-width="1"/>
  <path d="M72 62 L92 68 L90 76 L74 72 Z M128 62 L108 68 L110 76 L126 72 Z" fill="#58ffe0" filter="url(#titan-glow)"/>
  <path d="M98 64 L102 64 L102 96 L98 96 Z" fill="#58ffe0" filter="url(#titan-glow)"/>
  <path d="M78 82 L96 86 M122 82 L104 86" stroke="#162230" stroke-width="3" stroke-linecap="round"/>
  <!-- Curved helm horns -->
  <path d="M72 56 C50 52 38 36 44 18 C48 32 58 40 76 42 Z" fill="url(#titan-horn)" stroke="#5b4423" stroke-width="1.5"/>
  <path d="M128 56 C150 52 162 36 156 18 C152 32 142 40 124 42 Z" fill="url(#titan-horn)" stroke="#5b4423" stroke-width="1.5"/>
  <!-- Foreground chamfered rune tower shield -->
  <polygon points="12,120 52,112 68,128 64,180 38,196 14,182" fill="#2b4257" stroke="#d5ad5d" stroke-width="2.5"/>
  <polygon points="20,128 50,122 59,133 56,174 38,186 22,175" fill="#162636" stroke="#58ffe0" stroke-opacity="0.55" stroke-width="1.2"/>
  <path d="M30 138 L38 148 L46 138 M38 148 L38 168" fill="none" stroke="#58ffe0" stroke-width="2.2" filter="url(#titan-glow)"/>
  <polygon points="38,146 46,158 38,170 30,158" fill="#58ffe0" filter="url(#titan-glow)"/>
`,
  `${DEFS_COMMON('titan', '#58ffe0', '#1b3a4d', '#6de6dc')}
  <linearGradient id="titan-armor" x1="0" y1="0" x2="0.8" y2="1"><stop offset="0%" stop-color="#6d8ba3"/><stop offset="50%" stop-color="#34495e"/><stop offset="100%" stop-color="#1a2736"/></linearGradient>
  <linearGradient id="titan-chest" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#527086"/><stop offset="55%" stop-color="#2a3d50"/><stop offset="100%" stop-color="#16212e"/></linearGradient>
  <linearGradient id="titan-helm" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8ca7ba"/><stop offset="40%" stop-color="#465f75"/><stop offset="100%" stop-color="#1e2c3b"/></linearGradient>
  <linearGradient id="titan-horn" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f4dfaa"/><stop offset="60%" stop-color="#b8914e"/><stop offset="100%" stop-color="#6b4e24"/></linearGradient>`);

const warrior = wrap('warrior', '赤霄', `
  <defs>__DEFS__</defs>
  <title>__TITLE__</title>
  ${FRAME('warrior', '#ff6a2b')}
  <!-- Flame ring aura -->
  <circle cx="100" cy="84" r="62" fill="none" stroke="#ff5a1f" stroke-width="3" stroke-opacity="0.4" filter="url(#warrior-glow)"/>
  <path d="M48 62 Q36 30 62 18 M152 62 Q164 30 138 18" fill="none" stroke="#ffb347" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
  <!-- Split crimson cape -->
  <path d="M52 110 L18 192 L82 192 L92 122 Z" fill="url(#warrior-cape)" stroke="#ff6a2b" stroke-opacity="0.5" stroke-width="1.5"/>
  <path d="M148 110 L182 192 L118 192 L108 122 Z" fill="url(#warrior-cape)" stroke="#ff6a2b" stroke-opacity="0.5" stroke-width="1.5"/>
  <!-- Greatsword diagonal behind right shoulder -->
  <g transform="rotate(28 136 120)">
    <polygon points="122,6 138,0 154,6 150,116 138,134 126,116" fill="url(#warrior-blade)" stroke="#ff6a2b" stroke-width="2"/>
    <path d="M138 10 L138 122" stroke="#ffd27a" stroke-width="3" filter="url(#warrior-glow)"/>
    <path d="M126 12 L126 112 M150 12 L150 112" stroke="#fff0d0" stroke-width="1.4" opacity="0.85"/>
    <path d="M96 128 Q120 112 138 120 Q156 112 180 128 L172 140 Q152 130 138 136 Q124 130 104 140 Z" fill="url(#warrior-gold)" stroke="#5a3312" stroke-width="1.5"/>
    <rect x="132" y="134" width="12" height="38" rx="3" fill="#4a1d18"/>
    <circle cx="138" cy="176" r="9" fill="url(#warrior-gold)"/>
  </g>
  <!-- Dragon wing layered pauldrons -->
  <path d="M24 140 L20 110 L46 92 L40 110 L66 96 L62 114 L88 108 L90 146 L56 164 Z" fill="url(#warrior-armor)" stroke="#3b0f16" stroke-width="2"/>
  <path d="M28 124 L48 108 M42 132 L64 116 M58 138 L80 122" stroke="#f3c969" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M176 140 L180 110 L154 92 L160 110 L134 96 L138 114 L112 108 L110 146 L144 164 Z" fill="url(#warrior-armor)" stroke="#3b0f16" stroke-width="2"/>
  <path d="M172 124 L152 108 M158 132 L136 116 M142 138 L120 122" stroke="#f3c969" stroke-width="2.2" stroke-linecap="round"/>
  <polygon points="62,118 100,108 138,118 134,178 100,192 66,178" fill="url(#warrior-armor)" stroke="#e3b558" stroke-width="2"/>
  <path d="M74 124 L100 116 L126 124" fill="none" stroke="#ff7b3a" stroke-width="2.5"/>
  <polygon points="100,126 113,141 100,158 87,141" fill="#ff5a1f" stroke="#ffd27a" stroke-width="2" filter="url(#warrior-glow)"/>
  <!-- Neck and face -->
  <path d="M88 100 L112 100 L114 116 L100 124 L86 116 Z" fill="#e8b895"/>
  <path d="M80 58 Q100 44 120 58 L118 92 Q112 108 100 110 Q88 108 82 92 Z" fill="url(#warrior-skin)" stroke="#b67c5d" stroke-width="1"/>
  <!-- Hair locks and fierce brows -->
  <path d="M76 62 Q72 90 80 102 L84 84 L86 66 Z M124 62 Q128 90 120 102 L116 84 L114 66 Z" fill="#3a1b1b"/>
  <path d="M86 76 L96 79 M114 76 L104 79" stroke="#3a1b1b" stroke-width="3" stroke-linecap="round"/>
  <polygon points="87,82 95,82 91,86" fill="#ff6a2b" filter="url(#warrior-glow)"/>
  <polygon points="113,82 105,82 109,86" fill="#ff6a2b" filter="url(#warrior-glow)"/>
  <path d="M95 98 L105 98" stroke="#9c5b4c" stroke-width="2" stroke-linecap="round"/>
  <!-- Dragon crown and crimson plume -->
  <path d="M74 66 C68 46 82 34 80 20 C92 32 96 26 100 12 C106 28 112 30 120 22 C120 38 132 46 126 66 Z" fill="#b81f2d" opacity="0.92"/>
  <path d="M70 64 Q100 50 130 64 L126 48 Q100 34 74 48 Z" fill="url(#warrior-gold)" stroke="#5a3312" stroke-width="1.6"/>
  <polygon points="100,32 110,50 100,62 90,50" fill="#ff4d1c" stroke="#ffd27a" stroke-width="1.5" filter="url(#warrior-glow)"/>
  <path d="M74 52 C58 42 54 26 62 12 C64 28 74 32 84 44 Z" fill="url(#warrior-gold)" stroke="#5a3312" stroke-width="1.5"/>
  <path d="M126 52 C142 42 146 26 138 12 C136 28 126 32 116 44 Z" fill="url(#warrior-gold)" stroke="#5a3312" stroke-width="1.5"/>
  <!-- Embers -->
  <g fill="#ffb347" filter="url(#warrior-glow)">
    <circle cx="36" cy="64" r="2.4"/><circle cx="164" cy="56" r="2.8"/><circle cx="48" cy="34" r="1.8"/><circle cx="158" cy="146" r="2.2"/><circle cx="88" cy="26" r="2"/>
  </g>
`,
  `${DEFS_COMMON('warrior', '#ff6a2b', '#4d1522', '#ff9d5c')}
  <linearGradient id="warrior-cape" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#9e1c2f"/><stop offset="100%" stop-color="#3b0a14"/></linearGradient>
  <linearGradient id="warrior-armor" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#d63b3b"/><stop offset="48%" stop-color="#8f1f2d"/><stop offset="100%" stop-color="#3e0e18"/></linearGradient>
  <linearGradient id="warrior-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffe39c"/><stop offset="50%" stop-color="#d5a84b"/><stop offset="100%" stop-color="#7c521c"/></linearGradient>
  <linearGradient id="warrior-blade" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#ff8a3d"/><stop offset="35%" stop-color="#fff1d6"/><stop offset="65%" stop-color="#e9eef5"/><stop offset="100%" stop-color="#b33b2a"/></linearGradient>
  <linearGradient id="warrior-skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f8d7bd"/><stop offset="100%" stop-color="#e3aa85"/></linearGradient>`);

const assassin = wrap('assassin', '影刹', `
  <defs>__DEFS__</defs>
  <title>__TITLE__</title>
  ${FRAME('assassin', '#c26bff')}
  <!-- Dark moon and crescent behind -->
  <circle cx="100" cy="82" r="56" fill="#6d28d9" opacity="0.16"/>
  <path d="M132 32 A56 56 0 1 0 152 116 A46 46 0 1 1 132 32 Z" fill="#b44cff" opacity="0.24"/>
  <!-- Continuous flowing purple scarf ribbons -->
  <path d="M72 110 C46 106 30 122 34 146 C38 164 22 176 14 170 C24 184 48 178 50 156 C52 134 64 130 82 126 Z" fill="url(#assassin-scarf)" stroke="#c26bff" stroke-opacity="0.6" stroke-width="1.4"/>
  <path d="M124 108 C150 96 174 112 168 136 C164 154 182 160 190 150 C186 174 156 174 152 148 C148 128 136 126 118 124 Z" fill="url(#assassin-scarf)" stroke="#d896ff" stroke-width="1.5"/>
  <path d="M128 114 C152 108 164 120 160 138" fill="none" stroke="#e0b3ff" stroke-width="1.5" opacity="0.7"/>
  <!-- Crossed curved blades behind and in front -->
  <g filter="url(#assassin-glow)">
    <path d="M32 182 C56 150 96 140 132 146 C104 154 74 164 44 190 Z" fill="#c26bff" opacity="0.32"/>
  </g>
  <path d="M28 184 C56 150 96 138 134 146 C104 152 72 164 40 192 Z" fill="url(#assassin-blade)" stroke="#e9c4ff" stroke-width="1.3"/>
  <path d="M168 178 C140 146 108 134 76 140 C104 148 130 160 156 190 Z" fill="url(#assassin-blade)" stroke="#e9c4ff" stroke-width="1.3"/>
  <!-- Slim ninja torso and shoulder plates -->
  <polygon points="56,122 100,112 144,122 132,184 100,192 68,184" fill="url(#assassin-armor)" stroke="#5b4b8a" stroke-width="1.6"/>
  <path d="M70 130 L130 130 M74 140 L126 140" stroke="#7a5cc0" stroke-width="2" opacity="0.7"/>
  <polygon points="46,132 60,108 86,112 76,136" fill="#2c2448" stroke="#8d6fd1" stroke-width="1.5"/>
  <polygon points="154,132 140,108 114,112 124,136" fill="#2c2448" stroke="#8d6fd1" stroke-width="1.5"/>
  <polygon points="100,136 108,146 100,158 92,146" fill="#c26bff" filter="url(#assassin-glow)"/>
  <!-- Pointed folded hood with deep shadow interior -->
  <path d="M58 106 C52 72 70 42 108 26 C128 40 146 68 142 104 L122 122 L78 122 Z" fill="url(#assassin-hood)" stroke="#7c5bb5" stroke-width="1.8"/>
  <path d="M108 26 L102 62 L122 108 L142 104 C146 68 128 40 108 26 Z" fill="#2a164a" opacity="0.75"/>
  <path d="M72 66 Q102 48 130 70 L126 102 L100 116 L74 102 Z" fill="#120d1e"/>
  <!-- Mask and glowing violet eyes -->
  <polygon points="76,88 124,88 120,106 100,118 80,106" fill="#1d1930" stroke="#5b4b8a" stroke-width="1"/>
  <path d="M82 98 L118 98" stroke="#c26bff" stroke-width="1.2" opacity="0.6"/>
  <polygon points="82,79 96,82 92,88 81,85" fill="#e9b8ff" filter="url(#assassin-glow)"/>
  <polygon points="118,79 104,82 108,88 119,85" fill="#e9b8ff" filter="url(#assassin-glow)"/>
  <!-- Silver hair strands at temple -->
  <path d="M76 68 L80 88 L84 70 Z M124 70 L120 88 L126 72 Z" fill="#cfc4e8" opacity="0.8"/>
  <!-- Neck scarf wrap -->
  <path d="M64 108 Q100 122 136 106 L138 118 Q100 136 62 120 Z" fill="url(#assassin-scarf)" stroke="#d896ff" stroke-width="1.2"/>
  <!-- Foreground right kama blade gleam -->
  <path d="M146 190 C156 160 174 136 190 126 C180 146 170 168 164 192 Z" fill="#f4e6ff" opacity="0.85"/>
  <g fill="#d896ff" filter="url(#assassin-glow)"><circle cx="42" cy="62" r="2"/><circle cx="160" cy="42" r="2.2"/><circle cx="154" cy="152" r="1.8"/></g>
`,
  `${DEFS_COMMON('assassin', '#b44cff', '#1c1433', '#c26bff')}
  <linearGradient id="assassin-scarf" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8b2be2"/><stop offset="50%" stop-color="#5c1d99"/><stop offset="100%" stop-color="#2c0e52"/></linearGradient>
  <linearGradient id="assassin-armor" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3d3262"/><stop offset="100%" stop-color="#161226"/></linearGradient>
  <linearGradient id="assassin-hood" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#6e44b8"/><stop offset="45%" stop-color="#3d206e"/><stop offset="100%" stop-color="#1a0f33"/></linearGradient>
  <linearGradient id="assassin-blade" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="55%" stop-color="#c26bff"/><stop offset="100%" stop-color="#5b1fa8"/></linearGradient>`);

const mage = wrap('mage', '星璇', `
  <defs>__DEFS__</defs>
  <title>__TITLE__</title>
  ${FRAME('mage', '#7cf6ff')}
  <!-- Double astrolabe star rings with star spikes -->
  <g fill="none" stroke="#7cf6ff" filter="url(#mage-glow)">
    <circle cx="100" cy="80" r="64" stroke-width="1.8" opacity="0.7"/>
    <circle cx="100" cy="80" r="50" stroke="#f0d58c" stroke-width="1.3" opacity="0.85"/>
  </g>
  <g fill="#7cf6ff" opacity="0.85">
    <polygon points="100,12 104,22 100,26 96,22"/><polygon points="100,148 104,138 100,134 96,138"/>
    <polygon points="32,80 42,76 46,80 42,84"/><polygon points="168,80 158,76 154,80 158,84"/>
    <polygon points="52,32 61,35 61,39"/><polygon points="148,32 139,35 139,39"/>
  </g>
  <!-- Long flowing silver-blue hair behind shoulders -->
  <path d="M68 64 C52 94 48 134 40 168 L64 180 L78 134 L122 134 L136 180 L160 168 C152 134 148 94 132 64 Z" fill="url(#mage-hair)" stroke="#78b7ff" stroke-width="1.2"/>
  <!-- Starry robe and shoulder drapes -->
  <path d="M44 136 L72 114 L100 120 L128 114 L156 136 L166 192 L34 192 Z" fill="url(#mage-robe)" stroke="#78b7ff" stroke-opacity="0.6" stroke-width="1.5"/>
  <polygon points="38,142 56,112 86,118 76,152" fill="#2b3d8f" stroke="#f0d58c" stroke-width="1.6"/>
  <polygon points="162,142 144,112 114,118 124,152" fill="#2b3d8f" stroke="#f0d58c" stroke-width="1.6"/>
  <path d="M72 122 L100 150 L128 122" fill="none" stroke="#f0d58c" stroke-width="4"/>
  <polygon points="100,140 112,156 100,172 88,156" fill="#7cf6ff" stroke="#ffffff" stroke-width="1.2" filter="url(#mage-glow)"/>
  <g fill="#7cf6ff" opacity="0.85"><circle cx="62" cy="160" r="1.8"/><circle cx="82" cy="174" r="1.4"/><circle cx="126" cy="164" r="1.8"/><circle cx="142" cy="178" r="1.4"/></g>
  <!-- Neck and face (soft warm skin shading, not blown out) -->
  <path d="M90 102 L110 102 L112 118 L100 124 L88 118 Z" fill="#e3b9c6"/>
  <ellipse cx="100" cy="79" rx="23" ry="28" fill="url(#mage-skin)" stroke="#d5a6bc" stroke-width="0.8"/>
  <ellipse cx="88" cy="88" rx="5" ry="2.6" fill="#f29cb8" opacity="0.38"/>
  <ellipse cx="112" cy="88" rx="5" ry="2.6" fill="#f29cb8" opacity="0.38"/>
  <!-- Eyes with iris gradient and catchlight -->
  <ellipse cx="91" cy="80" rx="4.4" ry="3.4" fill="#1b245e"/>
  <ellipse cx="109" cy="80" rx="4.4" ry="3.4" fill="#1b245e"/>
  <circle cx="91" cy="80" r="2.3" fill="#38bdf8"/><circle cx="109" cy="80" r="2.3" fill="#38bdf8"/>
  <circle cx="92" cy="79" r="1" fill="#ffffff"/><circle cx="110" cy="79" r="1" fill="#ffffff"/>
  <path d="M85 73 Q91 70 96 73 M104 73 Q109 70 115 73" fill="none" stroke="#8ba4d6" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M95 95 Q100 98 105 95" fill="none" stroke="#c47d95" stroke-width="1.6" stroke-linecap="round"/>
  <!-- Bangs and side locks -->
  <path d="M75 76 C72 52 88 42 102 44 C118 44 130 56 125 78 C120 64 114 60 108 56 C102 64 90 64 80 62 Z" fill="url(#mage-hair)" stroke="#a9d0ff" stroke-width="1"/>
  <path d="M77 66 C72 86 74 106 80 120 C82 104 82 86 84 70 Z" fill="#d8e7ff"/>
  <path d="M123 66 C128 86 126 106 120 120 C118 104 118 86 116 70 Z" fill="#c6dcff"/>
  <!-- Astrologer crown -->
  <path d="M76 58 Q100 48 124 58" fill="none" stroke="#f0d58c" stroke-width="4" stroke-linecap="round"/>
  <path d="M80 54 L82 40 L90 50 L100 32 L110 50 L118 40 L120 54" fill="url(#mage-gold)" stroke="#9c7429" stroke-width="1"/>
  <polygon points="100,40 106,48 100,56 94,48" fill="#7cf6ff" filter="url(#mage-glow)"/>
  <!-- Staff with armillary sphere on right -->
  <rect x="163" y="66" width="6" height="126" rx="3" fill="#f0d58c" stroke="#8a6524" stroke-width="1"/>
  <g transform="rotate(-18 166 52)" fill="none" stroke="#f0d58c" stroke-width="3">
    <circle cx="166" cy="52" r="24"/>
    <ellipse cx="166" cy="52" rx="25" ry="11" transform="rotate(35 166 52)"/>
    <ellipse cx="166" cy="52" rx="11" ry="25" transform="rotate(35 166 52)"/>
  </g>
  <polygon points="166,34 177,52 166,70 155,52" fill="#7cf6ff" filter="url(#mage-glow)"/>
  <g fill="#fff7d6" filter="url(#mage-glow)"><circle cx="42" cy="42" r="2.2"/><circle cx="152" cy="26" r="2"/><circle cx="36" cy="98" r="1.8"/></g>
`,
  `${DEFS_COMMON('mage', '#68e8ff', '#1d245c', '#9cf8ff')}
  <linearGradient id="mage-hair" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f4f8ff"/><stop offset="50%" stop-color="#c4dcff"/><stop offset="100%" stop-color="#769bd9"/></linearGradient>
  <linearGradient id="mage-robe" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3d54b8"/><stop offset="60%" stop-color="#232d73"/><stop offset="100%" stop-color="#131842"/></linearGradient>
  <linearGradient id="mage-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff1c2"/><stop offset="55%" stop-color="#e5c06b"/><stop offset="100%" stop-color="#9a722c"/></linearGradient>
  <linearGradient id="mage-skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f6dfe6"/><stop offset="100%" stop-color="#e6bdcb"/></linearGradient>`);

const marksman = wrap('marksman', '翎羽', `
  <defs>__DEFS__</defs>
  <title>__TITLE__</title>
  ${FRAME('marksman', '#b9ff66')}
  <!-- Wind arcs -->
  <path d="M24 70 Q66 34 124 48 Q160 56 176 38" fill="none" stroke="#b9ff66" stroke-width="2" stroke-opacity="0.35"/>
  <path d="M20 84 Q70 52 128 64" fill="none" stroke="#b9ff66" stroke-width="1.4" stroke-opacity="0.25"/>
  <!-- Mechanical glider wings behind shoulders -->
  <g fill="url(#marksman-mech)" stroke="#d8f7c2" stroke-width="1">
    <polygon points="62,122 14,84 22,108 52,136"/><polygon points="66,132 20,112 30,132 60,146"/><polygon points="68,142 30,132 40,148 66,154"/>
    <polygon points="132,122 158,94 166,114 144,136" opacity="0.85"/>
  </g>
  <!-- Cape and layered leather armor -->
  <path d="M52 116 L30 192 L84 192 L92 124 Z" fill="#123f37"/>
  <path d="M148 116 L166 192 L116 192 L108 124 Z" fill="#123f37"/>
  <path d="M58 120 L100 110 L142 120 L138 184 L100 192 L62 184 Z" fill="url(#marksman-leather)" stroke="#b6d89a" stroke-width="1.6"/>
  <path d="M74 122 L118 178 M126 122 L82 178" stroke="#6b452b" stroke-width="7" opacity="0.9"/>
  <path d="M74 122 L118 178 M126 122 L82 178" stroke="#d9b66c" stroke-width="1.4" stroke-dasharray="3 3"/>
  <polygon points="100,138 109,150 100,162 91,150" fill="#b9ff66" filter="url(#marksman-glow)"/>
  <!-- Quiver fletching peeking behind left shoulder -->
  <g transform="rotate(-22 48 116)">
    <rect x="42" y="94" width="16" height="54" rx="3" fill="#5b3d28" stroke="#d9b66c" stroke-width="1.4"/>
    <g fill="#b9ff66"><polygon points="44,92 40,70 48,86"/><polygon points="50,92 50,66 55,86"/><polygon points="56,92 62,72 60,90"/></g>
  </g>
  <path d="M40 138 Q44 112 66 108 L74 128 Z" fill="#1f6b5c" stroke="#b6d89a" stroke-width="1.6"/>
  <path d="M160 138 Q156 112 134 108 L126 128 Z" fill="#1f6b5c" stroke="#b6d89a" stroke-width="1.6"/>
  <!-- Neck, face and hair -->
  <path d="M90 102 L110 102 L112 118 L100 124 L88 118 Z" fill="#ddb28f"/>
  <ellipse cx="100" cy="80" rx="22" ry="27" fill="url(#marksman-skin)"/>
  <path d="M78 76 C74 54 88 46 102 46 C118 46 128 58 122 78 C116 64 104 62 94 58 C90 66 84 68 78 76 Z" fill="#5b3a24"/>
  <path d="M78 70 L76 96 L82 86 L82 68 Z M122 70 L124 96 L118 86 L118 68 Z" fill="#4b2f1d"/>
  <path d="M86 76 L95 78 M114 76 L105 78" stroke="#4b2f1d" stroke-width="2.2" stroke-linecap="round"/>
  <ellipse cx="91" cy="83" rx="3.4" ry="2.8" fill="#1d4d3b"/><ellipse cx="109" cy="83" rx="3.4" ry="2.8" fill="#1d4d3b"/>
  <circle cx="92" cy="82" r="1" fill="#ffffff"/><circle cx="110" cy="82" r="1" fill="#ffffff"/>
  <path d="M95 96 L105 96" stroke="#b77f65" stroke-width="1.8" stroke-linecap="round"/>
  <!-- Leaf headband and feather crest -->
  <path d="M77 66 Q100 56 123 66" fill="none" stroke="#d9b66c" stroke-width="3.5"/>
  <path d="M84 64 Q90 54 96 62 Q88 68 84 64 Z M104 62 Q110 54 116 64 Q110 68 104 62 Z" fill="#b9ff66"/>
  <path d="M78 62 C68 44 58 38 52 28 C66 32 78 42 84 58 Z" fill="#b9ff66" stroke="#2f7a4f" stroke-width="1"/>
  <path d="M82 60 C78 42 74 34 72 22 C82 32 88 44 88 58 Z" fill="#f2c879" stroke="#7a5322" stroke-width="1"/>
  <!-- Compound recurve bow with pulleys and nocked glowing arrow -->
  <path d="M150 18 C118 46 116 154 150 182 C136 148 136 52 150 18 Z" fill="#6b4a2f" stroke="#d8f7c2" stroke-width="1.4"/>
  <path d="M148 26 C126 54 124 146 148 174" fill="none" stroke="#b6d89a" stroke-width="3"/>
  <circle cx="149" cy="24" r="7" fill="none" stroke="#d9b66c" stroke-width="3"/>
  <circle cx="149" cy="176" r="7" fill="none" stroke="#d9b66c" stroke-width="3"/>
  <path d="M155 22 L148 100 L155 178" fill="none" stroke="#d8f7c2" stroke-width="1.4"/>
  <line x1="66" y1="100" x2="172" y2="100" stroke="#e8ffe0" stroke-width="2.4"/>
  <polygon points="182,100 164,93 168,100 164,107" fill="#b9ff66" filter="url(#marksman-glow)"/>
  <polygon points="74,100 60,92 64,100 60,108" fill="#b6d89a"/>
  <rect x="132" y="90" width="14" height="20" rx="3" fill="#1f6b5c" stroke="#d9b66c" stroke-width="1.5"/>
`,
  `${DEFS_COMMON('marksman', '#b9ff66', '#143f38', '#c8ff8a')}
  <linearGradient id="marksman-leather" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#2f8a74"/><stop offset="60%" stop-color="#1b5a4c"/><stop offset="100%" stop-color="#0e332c"/></linearGradient>
  <linearGradient id="marksman-mech" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#d6ecc8"/><stop offset="55%" stop-color="#7ea896"/><stop offset="100%" stop-color="#3c6259"/></linearGradient>
  <linearGradient id="marksman-skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f6d8bf"/><stop offset="100%" stop-color="#e6b895"/></linearGradient>`);

const support = wrap('support', '灵汐', `
  <defs>__DEFS__</defs>
  <title>__TITLE__</title>
  ${FRAME('support', '#7dffb3')}
  <!-- Soft vine wreath halo -->
  <circle cx="100" cy="84" r="62" fill="none" stroke="#7dffb3" stroke-opacity="0.3" stroke-width="2" stroke-dasharray="18 6"/>
  <!-- Translucent fairy wings -->
  <g fill="url(#support-wing)" stroke="#b8ffd6" stroke-width="1.2" opacity="0.78">
    <path d="M80 128 C40 96 26 66 42 60 C62 54 80 88 86 120 Z"/>
    <path d="M78 138 C46 132 32 152 44 162 C56 170 74 154 84 142 Z"/>
    <path d="M120 128 C160 96 174 66 158 60 C138 54 120 88 114 120 Z"/>
    <path d="M122 138 C154 132 168 152 156 162 C144 170 126 154 116 142 Z"/>
  </g>
  <!-- Branching antlers with leaves and buds -->
  <g fill="none" stroke="#efe4c4" stroke-linecap="round">
    <path d="M80 52 C72 34 62 24 56 10 M70 32 C56 30 46 22 42 14 M64 22 C66 12 64 6 62 2" stroke-width="5"/>
    <path d="M120 52 C128 34 138 24 144 10 M130 32 C144 30 154 22 158 14 M136 22 C134 12 136 6 138 2" stroke-width="5"/>
    <path d="M74 40 C64 42 54 48 50 56 M126 40 C136 42 146 48 150 56" stroke-width="3.5"/>
  </g>
  <g fill="#8ee8a8">
    <ellipse cx="46" cy="18" rx="5" ry="2.8" transform="rotate(30 46 18)"/><ellipse cx="62" cy="8" rx="4.5" ry="2.4" transform="rotate(60 62 8)"/>
    <ellipse cx="154" cy="18" rx="5" ry="2.8" transform="rotate(-30 154 18)"/><ellipse cx="138" cy="8" rx="4.5" ry="2.4" transform="rotate(-60 138 8)"/>
    <ellipse cx="52" cy="52" rx="5" ry="2.8" transform="rotate(-20 52 52)"/><ellipse cx="148" cy="52" rx="5" ry="2.8" transform="rotate(20 148 52)"/>
  </g>
  <!-- Hair back and petal dress -->
  <path d="M70 62 C58 96 54 130 48 158 L76 168 L124 168 L152 158 C146 130 142 96 130 62 Z" fill="url(#support-hair)"/>
  <path d="M54 134 Q100 110 146 134 L158 192 L42 192 Z" fill="url(#support-dress)" stroke="#7dffb3" stroke-opacity="0.5" stroke-width="1.2"/>
  <g fill="url(#support-petal)" stroke="#e9e2c7" stroke-width="1">
    <path d="M100 118 C84 130 78 152 84 176 C96 164 102 142 100 118 Z"/>
    <path d="M100 118 C116 130 122 152 116 176 C104 164 98 142 100 118 Z"/>
    <path d="M88 120 C68 128 58 148 60 172 C76 162 86 142 88 120 Z"/>
    <path d="M112 120 C132 128 142 148 140 172 C124 162 114 142 112 120 Z"/>
    <path d="M76 122 C56 124 44 140 42 162 C60 156 72 140 76 122 Z"/>
    <path d="M124 122 C144 124 156 140 158 162 C140 156 128 140 124 122 Z"/>
  </g>
  <!-- Neck and serene face -->
  <path d="M90 102 L110 102 L112 118 L100 124 L88 118 Z" fill="#e8c7b4"/>
  <ellipse cx="100" cy="80" rx="22" ry="27" fill="url(#support-skin)"/>
  <ellipse cx="89" cy="89" rx="5" ry="2.5" fill="#f4a6b0" opacity="0.4"/><ellipse cx="111" cy="89" rx="5" ry="2.5" fill="#f4a6b0" opacity="0.4"/>
  <path d="M86 80 Q91 85 96 80" fill="none" stroke="#2d6b62" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M104 80 Q109 85 114 80" fill="none" stroke="#2d6b62" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="92" cy="82" r="1.5" fill="#5cffb0"/><circle cx="108" cy="82" r="1.5" fill="#5cffb0"/>
  <path d="M95 95 Q100 99 105 95" fill="none" stroke="#cf8691" stroke-width="1.8" stroke-linecap="round"/>
  <!-- Bangs and blossom circlet -->
  <path d="M77 72 C74 50 88 42 100 42 C114 42 126 50 123 72 C116 62 108 56 100 56 C94 62 86 62 77 72 Z" fill="url(#support-hair)" stroke="#e9f5e4" stroke-width="1"/>
  <path d="M76 64 Q100 52 124 64" fill="none" stroke="#d9b66c" stroke-width="2.6"/>
  <g fill="#fff6d6" stroke="#7dffb3" stroke-width="0.8">
    <circle cx="82" cy="59" r="4"/><circle cx="100" cy="54" r="5"/><circle cx="118" cy="59" r="4"/>
  </g>
  <g fill="#5cffb0"><circle cx="82" cy="59" r="1.4"/><circle cx="100" cy="54" r="1.8"/><circle cx="118" cy="59" r="1.4"/></g>
  <!-- Vine staff and spirit pearl -->
  <path d="M164 192 Q160 140 166 92 Q170 74 164 62" fill="none" stroke="#7a5a36" stroke-width="7" stroke-linecap="round"/>
  <path d="M164 176 C174 162 154 150 166 136 C176 124 158 114 166 102" fill="none" stroke="#4f9d8b" stroke-width="2.4"/>
  <path d="M154 70 Q164 54 176 70" fill="none" stroke="#efe4c4" stroke-width="4" stroke-linecap="round"/>
  <circle cx="165" cy="66" r="13" fill="#5cffb0" filter="url(#support-glow)"/>
  <circle cx="162" cy="62" r="4" fill="#eafff4"/>
  <!-- Spirit butterflies -->
  <g filter="url(#support-glow)" fill="#b8ffd6">
    <path d="M36 98 Q24 86 28 80 Q36 80 38 92 Q42 80 50 82 Q52 88 40 98 Q44 108 36 108 Q30 106 36 98 Z"/>
    <path d="M56 44 Q48 36 52 32 Q58 32 58 40 Q62 32 68 34 Q68 40 60 44 Z" opacity="0.85"/>
  </g>
`,
  `${DEFS_COMMON('support', '#7dffb3', '#1c4d46', '#a6ffcb')}
  <linearGradient id="support-wing" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#eafff2" stop-opacity="0.75"/><stop offset="100%" stop-color="#5cffb0" stop-opacity="0.25"/></linearGradient>
  <linearGradient id="support-hair" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fbfbef"/><stop offset="55%" stop-color="#d8ecd6"/><stop offset="100%" stop-color="#8fc4ab"/></linearGradient>
  <linearGradient id="support-dress" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#6cc4ad"/><stop offset="60%" stop-color="#3d8b79"/><stop offset="100%" stop-color="#1d5449"/></linearGradient>
  <linearGradient id="support-petal" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f7f4e4"/><stop offset="60%" stop-color="#bfe6cc"/><stop offset="100%" stop-color="#6dbf9b"/></linearGradient>
  <linearGradient id="support-skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#faeadf"/><stop offset="100%" stop-color="#f0d3c2"/></linearGradient>`);

export const HERO_PORTRAITS = { titan, warrior, assassin, mage, marksman, support };
