import { motion } from 'framer-motion'

export default function MedicalCoderIllustration() {
  return (
    <div className="relative w-full max-w-[280px] sm:max-w-[320px] aspect-square flex items-center justify-center select-none">
      <div className="absolute top-4 left-2 h-14 w-14 rounded-2xl bg-accent/15 -rotate-6 pointer-events-none" />
      <div className="absolute -bottom-2 right-4 h-16 w-16 rounded-3xl bg-amber-500/15 rotate-12 pointer-events-none" />

      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ repeat: Infinity, duration: 3.2, ease: 'easeInOut' }}
        className="absolute -top-1 right-2 z-10 rounded-full bg-accent/10 border border-accent/30 px-2.5 py-0.5 text-[10px] font-mono font-bold text-accent shadow-xs flex items-center gap-1"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-accent animate-ping" />
        ICD-10: I21.09
      </motion.div>

      <motion.div
        animate={{ y: [0, 6, 0] }}
        transition={{ repeat: Infinity, duration: 3.8, ease: 'easeInOut', delay: 0.5 }}
        className="absolute top-12 -left-2 z-10 rounded-full bg-emerald-50 border border-emerald-500/30 px-2 py-0.5 text-[9px] font-mono font-bold text-emerald-700 shadow-xs"
      >
        CPT: 92941-LD
      </motion.div>

      <svg
        viewBox="0 0 320 280"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-md"
      >
        <g opacity="0.45">
          <rect x="70" y="30" width="16" height="8" rx="2" fill="#FED7AA" />
          <rect x="92" y="34" width="12" height="6" rx="2" fill="#FFEDD5" />
          <rect x="210" y="40" width="18" height="8" rx="2" fill="#FED7AA" />
          <rect x="234" y="44" width="14" height="6" rx="2" fill="#FFEDD5" />
          <rect x="218" y="70" width="12" height="7" rx="2" fill="#FFEDD5" />
          <rect x="60" y="80" width="16" height="8" rx="2" fill="#FED7AA" />
          <rect x="80" y="84" width="10" height="6" rx="2" fill="#FFEDD5" />
        </g>

        <path
          d="M48 200 C38 170 42 140 54 130 C58 150 56 180 54 200 Z"
          fill="#EA580C"
          opacity="0.75"
        />
        <path
          d="M56 200 C62 165 72 145 84 138 C80 160 74 185 64 200 Z"
          fill="#F97316"
          opacity="0.85"
        />

        <path
          d="M110 200 L115 145 C116 132 128 124 140 124 L180 124 C192 124 204 132 205 145 L210 200 Z"
          fill="#1E293B"
        />
        <path
          d="M142 124 L160 148 L178 124 Z"
          fill="#FF6B00"
        />
        <path
          d="M146 124 L160 144 L174 124 Z"
          fill="#FFF7ED"
        />

        <path
          d="M144 128 C144 145 152 162 160 162 C168 162 176 145 176 128"
          stroke="#475569"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="160" cy="165" r="4.5" fill="#CBD5E1" stroke="#334155" strokeWidth="1.5" />

        <rect x="150" y="112" width="20" height="18" rx="4" fill="#FED7AA" />
        <circle cx="160" cy="94" r="24" fill="#FED7AA" />

        <path
          d="M136 94 C136 74 146 68 160 68 C174 68 184 74 184 94 C184 88 178 84 160 84 C142 84 136 88 136 94 Z"
          fill="#C2410C"
        />
        <circle cx="160" cy="80" r="14" fill="#9A3412" />

        <path
          d="M134 94 C134 76 144 65 160 65 C176 65 186 76 186 94"
          stroke="#FF6B00"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <rect x="130" y="88" width="8" height="18" rx="4" fill="#EA580C" />
        <rect x="182" y="88" width="8" height="18" rx="4" fill="#EA580C" />

        <rect x="55" y="200" width="210" height="12" rx="4" fill="#E2E8F0" />
        <rect x="65" y="212" width="190" height="42" fill="#CBD5E1" />

        <rect x="124" y="162" width="72" height="42" rx="5" fill="#18181B" />
        <rect x="127" y="165" width="66" height="36" rx="3" fill="#09090B" />
        <path
          d="M132 183 L142 183 L146 173 L150 191 L154 179 L158 183 L188 183"
          stroke="#FF6B00"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="160" cy="183" r="3.5" fill="#FF8A33" />
        <path d="M116 204 L204 204 L196 201 L124 201 Z" fill="#71717A" />

        <rect x="74" y="190" width="34" height="14" rx="2" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1" />
        <path d="M74 190 L90 190 L90 204 L74 204 Z" fill="#EA580C" />
        <path d="M82 194 L82 200 M79 197 L85 197" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="94" y1="195" x2="104" y2="195" stroke="#CBD5E1" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="94" y1="199" x2="102" y2="199" stroke="#CBD5E1" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </div>
  )
}
