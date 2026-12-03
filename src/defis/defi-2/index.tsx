'use client';

import React from 'react';
import type { DefiPluginProps } from '../types';
import { DefiSlotPlaceholder } from '../DefiSlotPlaceholder';

export default function Defi2Page(props: DefiPluginProps) {
  return <DefiSlotPlaceholder {...props} slot={2} slug="defi-2" accentColor="#FF6B9D" />;
}
