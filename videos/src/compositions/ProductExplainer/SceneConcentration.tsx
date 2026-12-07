/**
 * SceneConcentration — the moat.
 * The Register of Information is a GRAPH, not a list: critical function -> providers ->
 * their shared subprocessor. The shared nth-party lights up as a single point of failure
 * (DORA Art. 28(4)/29) — the cross-vendor question a spreadsheet cannot answer.
 */
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, FONTS, FONT_SIZES, RADIUS } from '../../lib/brand';
import { computeSpring } from '../../lib/spring';
import { SectionTitle } from '../../components/SectionTitle';
import { Icon } from '../../components/Icon';

type Node = { id: string; x: number; y: number; label: string; sub: string; color: string; delay: number };

const FUNCTION: Node = { id: 'fn', x: 960, y: 360, label: 'Core banking', sub: 'Critical function', color: COLORS.blue, delay: 10 };

const PROVIDERS: Node[] = [
  { id: 'p1', x: 620, y: 560, label: 'Datadog', sub: 'Monitoring', color: COLORS.green, delay: 34 },
  { id: 'p2', x: 960, y: 560, label: 'Snowflake', sub: 'Data platform', color: COLORS.green, delay: 46 },
  { id: 'p3', x: 1300, y: 560, label: 'Confluent', sub: 'Event streaming', color: COLORS.green, delay: 58 },
];

const SUBPROCESSOR: Node = { id: 'sub', x: 960, y: 800, label: 'Azure · West EU', sub: 'Shared subprocessor (nth-party)', color: COLORS.red, delay: 96 };

function GraphNode({ node, pulse = 0 }: { node: Node; pulse?: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const o = computeSpring(frame, fps, node.delay, 'smooth', 0, 1);
  const s = computeSpring(frame, fps, node.delay, 'snappy', 0.8, 1);
  const glow = pulse > 0 ? `0 0 ${24 * pulse}px ${8 * pulse}px ${node.color}55` : `0 0 18px 2px ${node.color}33`;
  return (
    <div
      style={{
        position: 'absolute',
        left: node.x,
        top: node.y,
        transform: `translate(-50%, -50%) scale(${s})`,
        opacity: o,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 3,
        padding: '14px 22px',
        background: COLORS.surface,
        border: `1px solid ${node.color}`,
        borderRadius: RADIUS.lg,
        boxShadow: glow,
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{ fontFamily: FONTS.sans, fontSize: FONT_SIZES.md, fontWeight: 700, color: COLORS.text }}>{node.label}</span>
      <span style={{ fontFamily: FONTS.sans, fontSize: 13, color: COLORS.textMuted }}>{node.sub}</span>
    </div>
  );
}

function Edge({ from, to, delay, color }: { from: Node; to: Node; delay: number; color: string }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = computeSpring(frame, fps, delay, 'smooth', 0, 1);
  const x2 = from.x + (to.x - from.x) * p;
  const y2 = from.y + (to.y - from.y) * p;
  return (
    <line
      x1={from.x}
      y1={from.y}
      x2={x2}
      y2={y2}
      stroke={color}
      strokeWidth={2}
      strokeOpacity={0.5}
    />
  );
}

export function SceneConcentration() {
  const frame = useCurrentFrame();
  const spofPulse = 0.6 + Math.sin(frame * 0.2) * 0.4;
  const { fps } = useVideoConfig();
  const badgeO = computeSpring(frame, fps, 120, 'smooth', 0, 1);

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', padding: '32px 80px' }}>
      <SectionTitle
        title="It's a graph, not a list"
        subline="Map critical functions to providers to their shared subprocessors — and see the concentration a spreadsheet never could."
        accentWord="graph"
        accentColor={COLORS.blue}
        delay={0}
        fontSize={FONT_SIZES.xl}
        align="center"
      />

      <div style={{ position: 'relative', flex: 1 }}>
        <svg width="100%" height="100%" viewBox="0 0 1920 980" style={{ position: 'absolute', inset: 0 }}>
          {PROVIDERS.map((p) => (
            <Edge key={`f-${p.id}`} from={FUNCTION} to={p} delay={p.delay + 6} color={COLORS.blue} />
          ))}
          {PROVIDERS.map((p) => (
            <Edge key={`s-${p.id}`} from={p} to={SUBPROCESSOR} delay={70 + 8} color={COLORS.red} />
          ))}
        </svg>

        <GraphNode node={FUNCTION} />
        {PROVIDERS.map((p) => (
          <GraphNode key={p.id} node={p} />
        ))}
        <GraphNode node={SUBPROCESSOR} pulse={spofPulse} />

        {/* Single-point-of-failure callout */}
        <div
          style={{
            position: 'absolute',
            left: 1300,
            top: 800,
            transform: 'translateY(-50%)',
            opacity: badgeO,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 18px',
            background: `${COLORS.red}10`,
            border: `1px solid ${COLORS.red}44`,
            borderRadius: RADIUS.full,
          }}
        >
          <Icon name="alertTriangle" size={18} color={COLORS.red} />
          <span style={{ fontFamily: FONTS.sans, fontSize: 14, color: COLORS.text, fontWeight: 600 }}>
            Single point of failure
            <span style={{ color: COLORS.textMuted, fontWeight: 400 }}> · DORA Art. 28(4)/29</span>
          </span>
        </div>
      </div>
    </div>
  );
}
