import type { CriterionKey } from '../types/ielts';

interface BandRadarChartProps {
  scores: Record<CriterionKey, number>;
}

const AXES: Array<{ key: CriterionKey; label: string; sub: string; angle: number }> = [
  { key: 'FC', label: 'FC', sub: '流利连贯', angle: -Math.PI / 2 },
  { key: 'LR', label: 'LR', sub: '词汇丰富', angle: 0 },
  { key: 'GRA', label: 'GRA', sub: '语法准确', angle: Math.PI / 2 },
  { key: 'P', label: 'P', sub: '发音表现', angle: Math.PI },
];

export function BandRadarChart({ scores }: BandRadarChartProps) {
  const width = 320;
  const height = 276;
  const cx = width / 2;
  const cy = height / 2;
  const maxRadius = 76;
  const rings = [3, 5, 7, 9];

  const getPoint = (value: number, angle: number) => {
    const r = (Math.max(0, Math.min(9, value)) / 9) * maxRadius;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const polygonPoints = AXES.map((axis) => {
    const pt = getPoint(scores[axis.key], axis.angle);
    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
  }).join(' ');

  const getLabelLayout = (key: CriterionKey) => {
    switch (key) {
      case 'FC':
        return { x: cx, y: cy - maxRadius - 24, anchor: 'middle' as const };
      case 'LR':
        return { x: cx + maxRadius + 14, y: cy - 3, anchor: 'start' as const };
      case 'GRA':
        return { x: cx, y: cy + maxRadius + 22, anchor: 'middle' as const };
      case 'P':
        return { x: cx - maxRadius - 14, y: cy - 3, anchor: 'end' as const };
    }
  };

  return (
    <div className="flex flex-col items-center justify-center">
      <svg
        role="img"
        aria-label={`雅思口语四项得分雷达图：FC ${scores.FC}，LR ${scores.LR}，GRA ${scores.GRA}，P ${scores.P}`}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full max-w-[300px] h-auto overflow-visible"
      >
        {/* Reference concentric polygons */}
        {rings.map((ring) => {
          const pts = AXES.map((axis) => {
            const p = getPoint(ring, axis.angle);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          }).join(' ');
          return (
            <polygon
              key={ring}
              points={pts}
              fill="none"
              stroke={ring === 7 ? '#94A3B8' : '#E2E8F0'}
              strokeDasharray={ring === 7 ? '3 3' : undefined}
              strokeWidth={1}
            />
          );
        })}

        {/* Axis lines */}
        {AXES.map((axis) => {
          const end = getPoint(9, axis.angle);
          return (
            <line
              key={axis.key}
              x1={cx}
              y1={cy}
              x2={end.x}
              y2={end.y}
              stroke="#CBD5E1"
              strokeWidth={1}
            />
          );
        })}

        {/* Ring scale numbers */}
        {rings.map((ring) => (
          <text
            key={`lbl-${ring}`}
            x={cx + 5}
            y={cy - (ring / 9) * maxRadius + 3}
            fill="#64748B"
            fontSize="9"
            fontFamily="IBM Plex Mono, monospace"
          >
            {ring}
          </text>
        ))}

        {/* Score polygon */}
        <polygon
          points={polygonPoints}
          fill="rgba(30, 58, 138, 0.14)"
          stroke="#1E3A8A"
          strokeWidth={2}
        />

        {/* Data points */}
        {AXES.map((axis) => {
          const pt = getPoint(scores[axis.key], axis.angle);
          return (
            <circle
              key={`pt-${axis.key}`}
              cx={pt.x}
              cy={pt.y}
              r={4}
              fill="#B91C1C"
              stroke="#FFFFFF"
              strokeWidth={1.5}
            />
          );
        })}

        {/* Axis labels with generous clearance */}
        {AXES.map((axis) => {
          const pos = getLabelLayout(axis.key);
          return (
            <g key={`txt-${axis.key}`}>
              <text
                x={pos.x}
                y={pos.y}
                textAnchor={pos.anchor}
                fill="#0F172A"
                fontSize="11.5"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
              >
                {axis.label} {scores[axis.key].toFixed(1)}
              </text>
              <text
                x={pos.x}
                y={pos.y + 13}
                textAnchor={pos.anchor}
                fill="#64748B"
                fontSize="10.5"
              >
                {axis.sub}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
