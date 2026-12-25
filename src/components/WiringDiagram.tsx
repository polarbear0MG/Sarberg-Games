import { useState } from 'react';

type SetupMode = '7060' | 'laptop' | 'cabinet';

export function WiringDiagram() {
  const [mode, setMode] = useState<SetupMode>('7060');

  const is7060 = mode === '7060';
  const isLaptop = mode === 'laptop';

  return (
    <section className="rounded-xl bg-[#0e1c16] border border-white/10 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 border-b border-white/10 pb-3">
        <div>
          <h3 className="font-display font-bold text-2xl text-[#f2f6f4] leading-none">
            Hardware Connection Diagram
          </h3>
          <p className="text-xs text-[#98b4a5] mt-1">
            {is7060
              ? 'Direct wiring for your Dell OptiPlex 7060 SFF (no USB hub required)'
              : isLaptop
                ? 'Temporary test setup using your Windows laptop with Autodarts v3.0.2'
                : 'General cabinet build with hidden Mini PC and powered USB hub'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#08130e]">
          {(
            [
              ['7060', 'Dell 7060 SFF'],
              ['laptop', 'Laptop Test'],
              ['cabinet', 'Mini PC'],
            ] as Array<[SetupMode, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`min-h-[34px] px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === id ? 'bg-[#17392a] text-[#d8f23a]' : 'text-[#9ab6a7] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Crisp Broadcast Schematic SVG */}
      <div className="rounded-lg bg-[#07120d] border border-white/10 p-2 sm:p-4 overflow-x-auto">
        <svg
          viewBox="0 0 880 420"
          className="w-full min-w-[680px] h-auto select-none"
          aria-label="Darts Tennis hardware connection diagram"
        >
          <defs>
            <marker id="arr-lime" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#d8f23a" />
            </marker>
            <marker id="arr-amber" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#f5b935" />
            </marker>
            <marker id="arr-blue" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#60a5fa" />
            </marker>
          </defs>

          {/* Subtle zone dividers */}
          <rect x="16" y="16" width="235" height="388" rx="10" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.08)" strokeDasharray="4 4" />
          <text x="133" y="38" fill="#8fad9d" fontSize="11" fontWeight="700" textAnchor="middle" style={{ fontFamily: '"Barlow Condensed", sans-serif', letterSpacing: '0.08em' }}>
            DARTBOARD &amp; LIGHT RING
          </text>

          <rect x="275" y="16" width="330" height="388" rx="10" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.08)" strokeDasharray="4 4" />
          <text x="440" y="38" fill="#8fad9d" fontSize="11" fontWeight="700" textAnchor="middle" style={{ fontFamily: '"Barlow Condensed", sans-serif', letterSpacing: '0.08em' }}>
            {is7060 ? 'DELL OPTIPLEX 7060 SFF' : isLaptop ? 'WINDOWS LAPTOP' : 'INSIDE CABINET (HIDDEN)'}
          </text>

          <rect x="629" y="16" width="235" height="388" rx="10" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.08)" strokeDasharray="4 4" />
          <text x="746" y="38" fill="#8fad9d" fontSize="11" fontWeight="700" textAnchor="middle" style={{ fontFamily: '"Barlow Condensed", sans-serif', letterSpacing: '0.08em' }}>
            PLAYER-FACING
          </text>

          {/* === LEFT ZONE: Light Ring + 3 DECXIN Cameras + Wall Power === */}
          <circle cx="133" cy="148" r="76" fill="#0b1f16" stroke="#f2f6f4" strokeWidth="4" />
          <circle cx="133" cy="148" r="56" fill="#07120d" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
          <circle cx="133" cy="148" r="28" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
          <circle cx="133" cy="148" r="5" fill="#dc2626" />
          <text x="133" y="114" fill="#d6e4dd" fontSize="10" fontWeight="700" textAnchor="middle">20</text>
          <text x="176" y="152" fill="#d6e4dd" fontSize="10" fontWeight="700" textAnchor="middle">6</text>
          <text x="90" y="152" fill="#d6e4dd" fontSize="10" fontWeight="700" textAnchor="middle">11</text>
          <text x="133" y="191" fill="#d6e4dd" fontSize="10" fontWeight="700" textAnchor="middle">3</text>

          {/* 3 camera pins at ~120° (14, 18, 3) */}
          <g>
            <circle cx="66" cy="112" r="11" fill="#d8f23a" stroke="#07100c" strokeWidth="2" />
            <text x="66" y="115.5" fill="#07100c" fontSize="8.5" fontWeight="800" textAnchor="middle">C1</text>

            <circle cx="164" cy="79" r="11" fill="#d8f23a" stroke="#07100c" strokeWidth="2" />
            <text x="164" y="82.5" fill="#07100c" fontSize="8.5" fontWeight="800" textAnchor="middle">C2</text>

            <circle cx="133" cy="224" r="11" fill="#d8f23a" stroke="#07100c" strokeWidth="2" />
            <text x="133" y="227.5" fill="#07100c" fontSize="8.5" fontWeight="800" textAnchor="middle">C3</text>
          </g>

          <text x="133" y="256" fill="#f2f6f4" fontSize="11.5" fontWeight="700" textAnchor="middle">3× DECXIN-1M (OV9732)</text>
          <text x="133" y="272" fill="#8fad9d" fontSize="10" textAnchor="middle">USB-A only · ~120° (14 · 18 · 3)</text>

          {/* Power Strip Box */}
          <rect x="44" y="316" width="178" height="62" rx="8" fill="#13211b" stroke="#f5b935" strokeWidth="1.5" />
          <text x="133" y="340" fill="#f5b935" fontSize="12" fontWeight="800" textAnchor="middle">WALL POWER / SURGE STRIP</text>
          <text x="133" y="358" fill="#c7dbd0" fontSize="10" textAnchor="middle">
            {is7060 ? 'LED Ring + 7060 SFF + Screen' : 'LED Ring + USB Hub + PC'}
          </text>

          {/* Power line from strip to LED ring */}
          <path d="M 44 347 L 28 347 L 28 148 L 55 148" fill="none" stroke="#f5b935" strokeWidth="1.8" strokeDasharray="5 3" markerEnd="url(#arr-amber)" />

          {/* === MIDDLE ZONE === */}
          {is7060 ? (
            <>
              {/* Direct Rear Blue USB 3.1 Ports strip */}
              <rect x="305" y="70" width="270" height="72" rx="8" fill="#11241c" stroke="#60a5fa" strokeWidth="1.5" />
              <text x="440" y="94" fill="#93c5fd" fontSize="12.5" fontWeight="800" textAnchor="middle">REAR USB 3.1 PORTS (4× BLUE)</text>
              <text x="440" y="112" fill="#c7dbd0" fontSize="10" textAnchor="middle">No external USB hub required</text>
              <text x="440" y="128" fill="#8fad9d" fontSize="9.5" textAnchor="middle">Port 1: C1 · Port 2: C2 · Port 3: C3 · Port 4: Oche</text>

              {/* 3 direct USB lines from cameras to 7060 rear blue ports */}
              <path d="M 175 79 L 303 92" fill="none" stroke="#d8f23a" strokeWidth="1.8" markerEnd="url(#arr-lime)" />
              <path d="M 77 104 L 222 60 L 303 80" fill="none" stroke="#d8f23a" strokeWidth="1.5" strokeOpacity="0.85" markerEnd="url(#arr-lime)" />
              <path d="M 144 224 L 262 224 L 262 118 L 303 118" fill="none" stroke="#d8f23a" strokeWidth="1.8" markerEnd="url(#arr-lime)" />
              <text x="242" y="54" fill="#d8f23a" fontSize="9.5" fontWeight="700" textAnchor="middle">3× USB-A</text>

              <path d="M 440 142 L 440 184" fill="none" stroke="#60a5fa" strokeWidth="2.2" />
            </>
          ) : (
            <>
              {/* Powered USB Hub */}
              <rect x="305" y="70" width="270" height="72" rx="8" fill="#11241c" stroke="#d8f23a" strokeWidth="1.5" />
              <text x="440" y="96" fill="#d8f23a" fontSize="13" fontWeight="800" textAnchor="middle">POWERED USB 3.0 HUB</text>
              <text x="440" y="114" fill="#c7dbd0" fontSize="10.5" textAnchor="middle">Plugged into wall power (prevents freezes)</text>
              <text x="440" y="129" fill="#8fad9d" fontSize="9.5" textAnchor="middle">Ports: C1 · C2 · C3 {isLaptop ? '(optional if 3+ laptop ports)' : '· Buttons · Oche Cam'}</text>

              {/* 3 USB lines from cameras to USB Hub */}
              <path d="M 175 79 L 303 92" fill="none" stroke="#d8f23a" strokeWidth="1.8" markerEnd="url(#arr-lime)" />
              <path d="M 77 104 L 222 60 L 303 80" fill="none" stroke="#d8f23a" strokeWidth="1.5" strokeOpacity="0.85" markerEnd="url(#arr-lime)" />
              <path d="M 144 224 L 262 224 L 262 118 L 303 118" fill="none" stroke="#d8f23a" strokeWidth="1.8" markerEnd="url(#arr-lime)" />
              <text x="242" y="54" fill="#d8f23a" fontSize="9.5" fontWeight="700" textAnchor="middle">3× USB-A</text>

              {/* Power line from strip to Powered USB Hub */}
              <path d="M 222 336 L 288 336 L 288 132 L 303 132" fill="none" stroke="#f5b935" strokeWidth="1.5" strokeDasharray="5 3" markerEnd="url(#arr-amber)" />

              {/* Single USB uplink from Hub to PC */}
              <path d="M 440 142 L 440 184" fill="none" stroke="#d8f23a" strokeWidth="2.5" markerEnd="url(#arr-lime)" />
              <text x="492" y="168" fill="#d8f23a" fontSize="10" fontWeight="700">1× USB 3.0 Cable</text>
            </>
          )}

          {/* Main Computer Box */}
          <rect x="305" y="186" width="270" height="122" rx="10" fill="#0d2a1f" stroke="#f2f6f4" strokeWidth="2" />
          <text x="440" y="213" fill="#f2f6f4" fontSize="14" fontWeight="800" textAnchor="middle">
            {is7060
              ? 'DELL 7060 SFF (DDR4 · 8–16GB)'
              : isLaptop
                ? 'WINDOWS LAPTOP (WIN 11)'
                : 'MINI PC (WIN 11 · 8–16GB RAM)'}
          </text>

          <rect x="323" y="226" width="234" height="28" rx="5" fill="#061710" stroke="rgba(216,242,58,0.4)" strokeWidth="1" />
          <text x="440" y="244" fill="#d8f23a" fontSize="10.5" fontWeight="700" textAnchor="middle">Autodarts Desktop v3.0.2 (Tray)</text>

          <rect x="323" y="262" width="234" height="28" rx="5" fill="#061710" stroke="rgba(96,165,250,0.4)" strokeWidth="1" />
          <text x="440" y="280" fill="#93c5fd" fontSize="10.5" fontWeight="700" textAnchor="middle">Darts Tennis App (Fullscreen)</text>

          {/* Power line from strip to Computer */}
          <path d="M 222 356 L 440 356 L 440 310" fill="none" stroke="#f5b935" strokeWidth="1.8" strokeDasharray="5 3" markerEnd="url(#arr-amber)" />
          <text x="330" y="349" fill="#f5b935" fontSize="9.5" fontWeight="700" textAnchor="middle">
            {is7060 ? 'C13 Power Cord' : 'Power Charger'}
          </text>

          {/* Internet / Wi-Fi Note */}
          <rect x="305" y="334" width="270" height="44" rx="8" fill="#091510" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
          <text x="440" y="353" fill="#dce8e2" fontSize="10.5" fontWeight="700" textAnchor="middle">
            {is7060 ? 'Ethernet OR Front USB Wi-Fi Dongle' : 'Wi-Fi / Ethernet (Router)'}
          </text>
          <text x="440" y="368" fill="#8fad9d" fontSize="9.5" textAnchor="middle">Required for Autodarts v3 cloud detection</text>

          {/* === RIGHT ZONE: Screen + Oche Cam + Arcade Buttons === */}
          <rect x="654" y="76" width="186" height="114" rx="10" fill="#0d2219" stroke="#60a5fa" strokeWidth="2" />
          <rect x="668" y="90" width="158" height="72" rx="4" fill="#05130d" stroke="rgba(96,165,250,0.35)" strokeWidth="1" />
          <text x="747" y="122" fill="#d8f23a" fontSize="12" fontWeight="800" textAnchor="middle">DARTS TENNIS</text>
          <text x="747" y="138" fill="#b7cfc2" fontSize="9.5" textAnchor="middle">Fullscreen Broadcast UI</text>
          <text x="747" y="179" fill="#93c5fd" fontSize="10.5" fontWeight="700" textAnchor="middle">
            {isLaptop ? 'Laptop Screen or Tablet' : 'Touchscreen Monitor'}
          </text>

          {/* Connection PC -> Display */}
          <path d="M 575 232 L 614 232 L 614 132 L 652 132" fill="none" stroke="#60a5fa" strokeWidth="2.2" markerEnd="url(#arr-blue)" />
          <text x="614" y="114" fill="#93c5fd" fontSize="9" fontWeight="700" textAnchor="middle">
            {is7060 ? 'DP→HDMI + USB 2.0' : isLaptop ? 'Wi-Fi / HDMI' : 'HDMI + USB'}
          </text>

          {/* Player Oche Cam */}
          <rect x="654" y="218" width="186" height="62" rx="8" fill="#11241c" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
          <text x="747" y="244" fill="#f2f6f4" fontSize="11.5" fontWeight="700" textAnchor="middle">Oche Cam (Optional)</text>
          <text x="747" y="261" fill="#8fad9d" fontSize="9.5" textAnchor="middle">
            {is7060 ? '4th Rear Blue USB 3.1' : isLaptop ? 'Tablet / laptop front cam' : '4th USB webcam facing player'}
          </text>

          <path d="M 575 256 L 652 249" fill="none" stroke="#d8f23a" strokeWidth="1.5" strokeDasharray="4 3" markerEnd="url(#arr-lime)" />

          {/* Arcade Buttons (Ledge) */}
          <rect x="654" y="308" width="186" height="70" rx="8" fill="#11241c" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
          <text x="747" y="331" fill="#f2f6f4" fontSize="11.5" fontWeight="700" textAnchor="middle">Cabinet Arcade Buttons</text>
          <text x="747" y="348" fill="#8fad9d" fontSize="9.5" textAnchor="middle">
            {is7060 ? 'Rear Black USB 2.0 port' : 'Optional USB keyboard encoder'}
          </text>
          <text x="747" y="363" fill="#d8f23a" fontSize="9" fontWeight="700" textAnchor="middle">Enter · U (Undo) · M (Mute) · S</text>

          <path d="M 575 282 L 614 282 L 614 343 L 652 343" fill="none" stroke="#d8f23a" strokeWidth="1.5" strokeDasharray="4 3" markerEnd="url(#arr-lime)" />

          {/* Legend strip at bottom */}
          <g transform="translate(26, 400)">
            <line x1="0" y1="0" x2="18" y2="0" stroke="#d8f23a" strokeWidth="2.2" />
            <text x="24" y="3.5" fill="#9ab6a7" fontSize="9.5">USB Data</text>
            <line x1="88" y1="0" x2="106" y2="0" stroke="#60a5fa" strokeWidth="2.2" />
            <text x="112" y="3.5" fill="#9ab6a7" fontSize="9.5">Video / Touch Display</text>
            <line x1="230" y1="0" x2="248" y2="0" stroke="#f5b935" strokeWidth="2" strokeDasharray="4 2" />
            <text x="254" y="3.5" fill="#9ab6a7" fontSize="9.5">Power (Wall Outlet)</text>
          </g>
        </svg>
      </div>
    </section>
  );
}
