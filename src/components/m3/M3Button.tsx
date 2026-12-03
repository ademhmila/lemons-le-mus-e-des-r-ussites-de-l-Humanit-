'use client';

import React from 'react';
import { M3Icon, type M3IconName } from './M3Icon';

export type M3ButtonVariant =
  | 'filled'
  | 'tonal'
  | 'tertiary'
  | 'outlined'
  | 'text'
  | 'elevated'
  | 'fab'
  | 'extended-fab'
  | 'icon';

interface M3ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: M3ButtonVariant;
  icon?: M3IconName;
  iconSize?: number;
  children?: React.ReactNode;
}

export function M3Button({
  variant = 'filled',
  icon,
  iconSize = 20,
  className = '',
  children,
  type = 'button',
  ...rest
}: M3ButtonProps) {
  return (
    <button
      type={type}
      className={`m3-btn m3-btn--${variant} m3-label-large ${className}`}
      {...rest}
    >
      {icon ? <M3Icon name={icon} size={iconSize} /> : null}
      {children}
    </button>
  );
}
