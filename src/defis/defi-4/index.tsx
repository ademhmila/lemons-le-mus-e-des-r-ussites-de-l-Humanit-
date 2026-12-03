'use client';

import React from 'react';
import type { DefiPluginProps } from '../types';
import { DefiSlotPlaceholder } from '../DefiSlotPlaceholder';

export default function Defi4Page(props: DefiPluginProps) {
  return <DefiSlotPlaceholder {...props} slot={4} slug="defi-4" accentColor="#F9AB00" />;
}
