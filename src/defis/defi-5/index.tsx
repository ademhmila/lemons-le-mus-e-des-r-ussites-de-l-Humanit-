'use client';

import React from 'react';
import type { DefiPluginProps } from '../types';
import { DefiSlotPlaceholder } from '../DefiSlotPlaceholder';

export default function Defi5Page(props: DefiPluginProps) {
  return <DefiSlotPlaceholder {...props} slot={5} slug="defi-5" accentColor="#C084FC" />;
}
