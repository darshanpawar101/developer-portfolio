/**
 * Static CSS black hole for browsers without WebGL2 (or after a lost context).
 * Mirrors the WebGL framing: centred in the hero on desktop, lifted and dimmed on smaller screens.
 */
export function BlackHoleFallback() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute left-1/2 top-[33%] lg:top-1/2 w-[min(92vw,780px)] aspect-[2/1] -translate-x-1/2 -translate-y-1/2 -rotate-[8deg] opacity-55 lg:opacity-100">
        {/* Faint violet-blue ringlets beyond the disk */}
        <div
          className="absolute -inset-x-[14%] inset-y-[22%]"
          style={{
            background:
              "radial-gradient(ellipse 50% 50% at 50% 50%, transparent 66%, rgba(168,112,255,0.16) 70%, transparent 73%, rgba(77,128,255,0.1) 82%, transparent 86%)",
          }}
        />
        {/* Accretion disk, seen nearly edge-on: warm-white core, golden body, deep orange rim */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 50% 12% at 50% 52%, rgba(255,247,233,0.9) 0%, rgba(255,178,88,0.6) 17%, rgba(226,112,44,0.32) 43%, rgba(150,52,18,0.14) 66%, transparent 74%)",
          }}
        />
        {/* Shadow with the lensed far side of the disk wrapped around it */}
        <div
          className="absolute left-1/2 top-1/2 h-[46%] aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background:
              "radial-gradient(circle, #000 0 55%, rgba(255,236,202,0.97) 58%, rgba(255,176,96,0.5) 64%, rgba(150,52,18,0.16) 73%, transparent 80%)",
          }}
        />
        {/* Near side of the disk crossing in front of the shadow */}
        <div
          className="absolute inset-x-[16%] top-1/2 h-[6%] -translate-y-1/2"
          style={{
            background:
              "radial-gradient(ellipse 50% 50% at 50% 50%, rgba(255,228,188,0.8), rgba(226,124,60,0.25) 55%, transparent 75%)",
          }}
        />
      </div>
    </div>
  );
}
