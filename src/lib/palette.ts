export interface PaletteStop {
  color: string;
  position: number;
}

export const SHADER_PALETTE = {
  ground: '#1a1c26',
  stops: [
    { color: '#663be3', position: 0 },
    { color: '#5b8cff', position: 0.5335 },
    { color: '#fff3ea', position: 1 },
  ] as [PaletteStop, PaletteStop, PaletteStop],
};

export const GRADIENT_CSS = [
  `linear-gradient(to bottom, ${SHADER_PALETTE.ground} 42%, transparent 100%)`,
  `linear-gradient(270deg, ${SHADER_PALETTE.stops.map((s) => `${s.color} ${(s.position * 100).toFixed(2)}%`).join(', ')})`,
].join(', ');
