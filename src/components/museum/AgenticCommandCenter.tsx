'use client';

import React, { useEffect, useState } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/types';
import {
  runAgenticCycle,
  triggerMarketShock,
  type LifeSimState,
} from '@/engine/AgenticLifeSimulator';
import { soundEngine } from '@/engine/SoundEngine';
import { M3Dialog } from '@/components/m3/M3Dialog';
import { M3Button } from '@/components/m3/M3Button';
import { M3Chip } from '@/components/m3/M3Chip';
import { M3Icon } from '@/components/m3/M3Icon';

type TabId = 'overview' | 'companies' | 'markets' | 'quantum' | 'family';

export function AgenticCommandCenter({
  open,
  locale,
  dict,
  simState,
  onUpdateSim,
  onStandUp,
}: {
  open: boolean;
  locale: Locale;
  dict: Dictionary;
  simState: LifeSimState;
  onUpdateSim: React.Dispatch<React.SetStateAction<LifeSimState>>;
  onStandUp: () => void;
}) {
  const [tab, setTab] = useState<TabId>('overview');

  // Autonomous Agentic AI background loop when autopilot is enabled & screen is open
  useEffect(() => {
    if (!open || !simState.autopilot) return;
    const timer = window.setInterval(() => {
      onUpdateSim((prev) => runAgenticCycle(prev));
    }, 5200);
    return () => window.clearInterval(timer);
  }, [open, simState.autopilot, onUpdateSim]);

  const handleShock = () => {
    onUpdateSim((prev) => {
      const next = triggerMarketShock(prev);
      soundEngine.playAlert(next.activeNews.impactPct >= 0);
      return next;
    });
  };

  const handleRunAgent = () => {
    soundEngine.playClick();
    onUpdateSim((prev) => runAgenticCycle(prev));
  };

  const handleToggleMode = (companyId: string, mode: 'growth' | 'green' | 'defensive') => {
    soundEngine.playClick();
    onUpdateSim((prev) => ({
      ...prev,
      companies: prev.companies.map((c) =>
        c.id === companyId
          ? {
              ...c,
              mode,
              energyCost: mode === 'green' ? Math.max(8, c.energyCost - 3) : c.energyCost,
              outputPct: mode === 'growth' ? Math.min(99, c.outputPct + 3) : c.outputPct,
            }
          : c,
      ),
    }));
  };

  return (
    <M3Dialog
      open={open}
      onClose={onStandUp}
      title={dict.commandCenter.title}
      closeLabel={dict.commandCenter.standUpBtn}
    >
      <div className="flex flex-col gap-4">
        <p className="m3-body-medium opacity-85 m-0">{dict.commandCenter.subtitle}</p>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <M3Chip
            label={simState.autopilot ? dict.commandCenter.autopilotOn : dict.commandCenter.autopilotOff}
            icon="smart_toy"
            selected={simState.autopilot}
            onClick={() =>
              onUpdateSim((p) => ({ ...p, autopilot: !p.autopilot }))
            }
          />
          <M3Button variant="tonal" icon="trending" onClick={handleShock} className="!min-h-[38px] !px-3.5">
            {dict.commandCenter.triggerEventBtn}
          </M3Button>
          <M3Button variant="filled" icon="bolt" onClick={handleRunAgent} className="!min-h-[38px] !px-3.5">
            {dict.commandCenter.runAgentBtn}
          </M3Button>
        </div>

        {/* Live KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-2xl" style={{ backgroundColor: 'var(--md-sys-color-surface-container-low)' }}>
            <p className="m3-label-medium opacity-70 m-0">{dict.commandCenter.metrics.credits}</p>
            <p className="m3-title-large m-0" style={{ color: 'var(--md-sys-color-tertiary)' }}>
              {simState.credits.toLocaleString()} CR
            </p>
          </div>
          <div className="p-3 rounded-2xl" style={{ backgroundColor: 'var(--md-sys-color-surface-container-low)' }}>
            <p className="m3-label-medium opacity-70 m-0">{dict.commandCenter.metrics.cashflow}</p>
            <p className="m3-title-large m-0" style={{ color: 'var(--md-sys-color-secondary)' }}>
              +{simState.monthlyNet.toLocaleString()}
            </p>
          </div>
          <div className="p-3 rounded-2xl" style={{ backgroundColor: 'var(--md-sys-color-surface-container-low)' }}>
            <p className="m3-label-medium opacity-70 m-0">{dict.commandCenter.metrics.stress}</p>
            <p className="m3-title-large m-0">
              {simState.stressIndex}%
            </p>
          </div>
          <div className="p-3 rounded-2xl" style={{ backgroundColor: 'var(--md-sys-color-surface-container-low)' }}>
            <p className="m3-label-medium opacity-70 m-0">{dict.commandCenter.metrics.qubits}</p>
            <p className="m3-title-large m-0" style={{ color: 'var(--md-sys-color-primary)' }}>
              {simState.quantumJob.qubits} Q
            </p>
          </div>
        </div>

        {/* Breaking Global News Banner */}
        <div
          className="p-3.5 rounded-2xl flex items-center justify-between gap-3"
          style={{
            backgroundColor:
              simState.activeNews.impactPct >= 0
                ? 'var(--md-sys-color-secondary-container)'
                : 'var(--md-sys-color-error-container)',
            color:
              simState.activeNews.impactPct >= 0
                ? 'var(--md-sys-color-on-secondary-container)'
                : 'var(--md-sys-color-on-error-container)',
          }}
        >
          <div className="flex items-center gap-2.5">
            <M3Icon name="tv" size={20} />
            <div>
              <p className="m3-label-medium opacity-80 m-0">{dict.commandCenter.metrics.breakingNews}</p>
              <p className="m3-body-medium font-semibold m-0">{simState.activeNews.headline[locale]}</p>
            </div>
          </div>
          <span className="m3-label-large shrink-0">
            {simState.activeNews.impactPct > 0 ? '+' : ''}
            {simState.activeNews.impactPct}%
          </span>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-1.5" role="tablist">
          {(
            [
              ['overview', dict.commandCenter.tabs.overview, 'smart_toy'],
              ['companies', dict.commandCenter.tabs.companies, 'factory'],
              ['markets', dict.commandCenter.tabs.markets, 'trending'],
              ['quantum', dict.commandCenter.tabs.quantum, 'bolt'],
              ['family', dict.commandCenter.tabs.family, 'school'],
            ] as const
          ).map(([id, label, icon]) => (
            <M3Chip
              key={id}
              label={label}
              icon={icon}
              selected={tab === id}
              onClick={() => setTab(id)}
            />
          ))}
        </div>

        {/* Tab Panels */}
        {tab === 'overview' ? (
          <div className="flex flex-col gap-2">
            <p className="m3-label-large m-0">{dict.commandCenter.metrics.agentLogs}</p>
            <ul className="flex flex-col gap-2 m-0 p-0 list-none">
              {simState.agentLogs.map((log) => (
                <li
                  key={log.id}
                  className="p-3 rounded-2xl m3-body-medium"
                  style={{
                    backgroundColor: 'var(--md-sys-color-surface-container-low)',
                    borderInlineStart: `4px solid ${
                      log.tone === 'shield'
                        ? 'var(--md-sys-color-tertiary)'
                        : log.tone === 'quantum'
                          ? 'var(--md-sys-color-primary)'
                          : 'var(--md-sys-color-secondary)'
                    }`,
                  }}
                >
                  {log.message[locale]}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {tab === 'companies' ? (
          <div className="grid grid-cols-1 gap-3">
            {simState.companies.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-2xl flex flex-col gap-2.5"
                style={{
                  backgroundColor: 'var(--md-sys-color-surface-container-low)',
                  border: '1px solid var(--md-sys-color-outline-variant)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="m3-title-medium m-0">{c.name[locale]}</h2>
                  <span className="m3-label-medium" style={{ color: 'var(--md-sys-color-secondary)' }}>
                    {dict.commandCenter.metrics.margin}: {c.margin}% • {dict.commandCenter.metrics.output}: {c.outputPct}% • {dict.commandCenter.metrics.energyCost}: {c.energyCost}%
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['green', 'growth', 'defensive'] as const).map((m) => (
                    <M3Chip
                      key={m}
                      label={m.toUpperCase()}
                      selected={c.mode === m}
                      onClick={() => handleToggleMode(c.id, m)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {tab === 'markets' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {simState.markets.map((m) => (
              <div
                key={m.id}
                className="p-4 rounded-2xl flex items-center justify-between gap-3"
                style={{
                  backgroundColor: 'var(--md-sys-color-surface-container-low)',
                  border: '1px solid var(--md-sys-color-outline-variant)',
                }}
              >
                <div>
                  <p className="m3-title-medium m-0">{m.ticker}</p>
                  <p className="m3-label-medium opacity-75 m-0">
                    Exposure: {m.exposurePct}%
                  </p>
                </div>
                <div className="text-end">
                  <p className="m3-title-medium m-0">{m.price} CR</p>
                  <p
                    className="m3-label-medium m-0"
                    style={{
                      color:
                        m.changePct >= 0
                          ? 'var(--md-sys-color-secondary)'
                          : 'var(--md-sys-color-error)',
                    }}
                  >
                    {m.changePct >= 0 ? '+' : ''}
                    {m.changePct}%
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {tab === 'quantum' ? (
          <div
            className="p-5 rounded-2xl flex flex-col gap-3"
            style={{
              backgroundColor: 'var(--md-sys-color-surface-container-low)',
              border: '1px solid var(--md-sys-color-primary)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="m3-title-medium m-0">{simState.quantumJob.name[locale]}</h2>
              <span className="m3-label-large" style={{ color: 'var(--md-sys-color-tertiary)' }}>
                {simState.quantumJob.progress}%
              </span>
            </div>
            <progress
              max={100}
              value={simState.quantumJob.progress}
              className="w-full h-3 rounded-full"
            />
            <p className="m3-body-medium opacity-85 m-0">
              {simState.quantumJob.qubits} Qubits • {simState.quantumJob.daysSaved} R&D days saved •{' '}
              {simState.quantumJob.completedCount} breakthroughs solved
            </p>
            <div>
              <M3Button variant="filled" icon="bolt" onClick={handleRunAgent}>
                {dict.commandCenter.quantumSolveBtn}
              </M3Button>
            </div>
          </div>
        ) : null}

        {tab === 'family' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {simState.children.map((ch) => (
              <div
                key={ch.id}
                className="p-4 rounded-2xl flex flex-col gap-2"
                style={{
                  backgroundColor: 'var(--md-sys-color-surface-container-low)',
                  border: '1px solid var(--md-sys-color-outline-variant)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="m3-title-medium m-0">
                    {ch.name} ({ch.age})
                  </h2>
                  <span
                    className="px-2.5 py-0.5 rounded-full m3-label-medium"
                    style={{
                      backgroundColor: 'var(--md-sys-color-secondary-container)',
                      color: 'var(--md-sys-color-on-secondary-container)',
                    }}
                  >
                    {ch.masteryPct}%
                  </span>
                </div>
                <p className="m3-body-medium m-0 opacity-90">
                  {dict.commandCenter.metrics.school}: {ch.school[locale]}
                </p>
                <p className="m3-label-medium m-0 opacity-75">
                  {dict.commandCenter.metrics.mastery}: {ch.tutorSubject[locale]}
                </p>
                <p className="m3-label-medium m-0" style={{ color: 'var(--md-sys-color-tertiary)' }}>
                  {dict.commandCenter.metrics.budget}: {ch.budgetReserved.toLocaleString()} CR
                </p>
              </div>
            ))}
          </div>
        ) : null}

        <div className="flex justify-end pt-2">
          <M3Button variant="outlined" icon="chair" onClick={onStandUp}>
            {dict.commandCenter.standUpBtn}
          </M3Button>
        </div>
      </div>
    </M3Dialog>
  );
}
