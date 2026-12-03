'use client';

import React from 'react';
import type { DefiPluginProps } from '../types';
import { DefiSlotPlaceholder } from '../DefiSlotPlaceholder';

export default function Defi3Page(props: DefiPluginProps) {
  return <DefiSlotPlaceholder {...props} slot={3} slug="defi-3" accentColor="#7C9EFF" />;
}
