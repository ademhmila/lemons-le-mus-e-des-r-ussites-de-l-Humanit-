'use client';

import React from 'react';
import { M3Icon, type M3IconName } from './M3Icon';

interface M3ChipProps {
  label: string;
  selected?: boolean;
  icon?: M3IconName;
  onClick?: () => void;
  className?: string;
}

export function M3Chip({
  label,
  selected = false,
  icon,
  onClick,
  className = '',
}: M3ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`m3-chip m3-label-medium ${className}`}
    >
      {selected ? <M3Icon name="check" size={16} /> : icon ? <M3Icon name={icon} size={16} /> : null}
      <span>{label}</span>
    </button>
  );
}
