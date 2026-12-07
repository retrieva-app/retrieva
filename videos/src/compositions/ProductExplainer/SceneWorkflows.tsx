/**
 * SceneWorkflows — "wherever you are in the DORA third-party lifecycle".
 * The four jobs the product runs: new provider, existing estate, change monitoring, exit planning.
 * Lets the buyer locate their own situation (vs. one linear happy-path).
 */
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SHADOWS } from '../../lib/brand';
import { computeSpring } from '../../lib/spring';
import { SectionTitle } from '../../components/SectionTitle';
import { Icon, type IconName } from '../../components/Icon';

const WORKFLOWS: { icon: IconName; color: string; tag: string; title: string; desc: string }[] = [
  {
    icon: 'filePen',
    color: COLORS.blue,
    tag: 'New ICT provider',
    title: 'Due diligence before you onboard',
    desc: 'Gap-check the draft contract against Art. 30, run vendor due diligence, give your officer a go/no-go.',
  },
  {
    icon: 'layers',
    color: COLORS.green,
    tag: 'Existing ICT provider',
    title: 'Find gaps, manage remediation',
    desc: 'Assess the estate you already run against DORA and work every finding through a remediation loop.',
  },
  {
    icon: 'activity',
    color: COLORS.purple,
    tag: 'Change monitoring',
    title: 'Detect material change, reassess',
    desc: 'Surveillance watches incidents and CVEs; a material change reopens the assessment automatically.',
  },
  {
    icon: 'doorOpen',
    color: COLORS.orange,
    tag: 'Exit planning',
    title: 'Plan the exit before you need it',
    desc: 'Produce the documented exit strategy DORA Art. 28(8) requires for every critical-or-important provider.',
  },
];

export function SceneWorkflows() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', gap: 36, padding: '32px 80px', justifyContent: 'center' }}>
      <SectionTitle
        title="Across the whole DORA third-party lifecycle"
        subline="New provider, existing estate, ongoing change, or exit — Retrieva runs the workflow you're in."
        accentWord="lifecycle"
        accentColor={COLORS.blue}
        delay={0}
        fontSize={FONT_SIZES.xl}
        align="center"
      />

      <div style={{ display: 'flex', gap: 22, width: '100%' }}>
        {WORKFLOWS.map((w, i) => {
          const delay = 24 + i * 22;
          const o = computeSpring(frame, fps, delay, 'smooth', 0, 1);
          const y = computeSpring(frame, fps, delay, 'smooth', 34, 0);
          return (
            <div
              key={w.tag}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
                padding: '26px 22px',
                background: COLORS.surface,
                borderRadius: RADIUS.xl,
                border: `1px solid ${COLORS.border}`,
                borderTop: `3px solid ${w.color}`,
                boxShadow: SHADOWS.card,
                opacity: o,
                transform: `translateY(${y}px)`,
              }}
            >
              <span
                style={{
                  width: 52,
                  height: 52,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: `${w.color}14`,
                  border: `1px solid ${w.color}33`,
                  borderRadius: RADIUS.lg,
                }}
              >
                <Icon name={w.icon} size={26} color={w.color} />
              </span>
              <span style={{ fontFamily: FONTS.mono, fontSize: 12, fontWeight: 700, color: w.color, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                {w.tag}
              </span>
              <span style={{ fontFamily: FONTS.sans, fontSize: FONT_SIZES.base, fontWeight: 700, color: COLORS.text, lineHeight: 1.25 }}>
                {w.title}
              </span>
              <span style={{ fontFamily: FONTS.sans, fontSize: 13, color: COLORS.textMuted, lineHeight: 1.55 }}>
                {w.desc}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
