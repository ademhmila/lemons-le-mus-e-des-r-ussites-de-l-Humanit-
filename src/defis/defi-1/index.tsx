'use client';

import React from 'react';
import type { DefiPluginProps } from '../types';
import { DefiSlotPlaceholder } from '../DefiSlotPlaceholder';

export default function Defi1Page(props: DefiPluginProps) {
  return <DefiSlotPlaceholder {...props} slot={1} slug="defi-1" accentColor="#00BFA5" />;
}
