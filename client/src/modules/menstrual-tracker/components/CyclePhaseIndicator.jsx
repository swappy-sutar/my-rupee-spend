const PHASE_STYLES = {
  menstrual: {
    bg: 'rgba(251, 113, 133, 0.16)',
    border: 'rgba(251, 113, 133, 0.4)',
    text: '#FB7185',
  },
  follicular: {
    bg: 'rgba(167, 139, 250, 0.18)',
    border: 'rgba(167, 139, 250, 0.45)',
    text: '#8B5CF6',
  },
  ovulation: {
    bg: 'rgba(244, 114, 182, 0.18)',
    border: 'rgba(244, 114, 182, 0.45)',
    text: '#EC4899',
  },
  luteal: {
    bg: 'rgba(139, 92, 246, 0.16)',
    border: 'rgba(139, 92, 246, 0.4)',
    text: '#7C3AED',
  },
  tracking: {
    bg: 'var(--mc-lavender)',
    border: 'var(--mc-border)',
    text: 'var(--mc-primary)',
  },
};

export function CyclePhaseIndicator({ phase }) {
  if (!phase) {
    return (
      <span
        className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium"
        style={{
          backgroundColor: 'var(--mc-lavender)',
          borderColor: 'var(--mc-border)',
          color: 'var(--mc-muted)',
        }}
      >
        Not started yet
      </span>
    );
  }

  const style = PHASE_STYLES[phase.key] || PHASE_STYLES.tracking;

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
      style={{
        backgroundColor: style.bg,
        borderColor: style.border,
        color: style.text,
      }}
    >
      <span
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: style.text }}
      />
      <span>{phase.label}</span>
    </span>
  );
}
