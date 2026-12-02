import React from 'react';
import { Database } from 'lucide-react-native';
import { useSettingsStore } from '@/store/settingsStore';
import { useLedgerStore } from '@/store/ledgerStore';
import { seedLedger } from '@/data/seedLedger';
import { syncBackendState } from '@/services/backend/sync';
import { useToast } from '@/hooks';
import { useT } from '@/hooks/useT';
import { SettingsGroup } from './SettingsGroup';
import { SwitchRow } from './SwitchRow';

/**
 * Explicit opt-in for the local demo dataset. Production/live starts with an
 * empty ledger; enabling this pauses backend sync and loads the seed records
 * so the app can be explored without mixing demo data into the live account.
 */
export function DemoDataSection() {
  const { t } = useT();
  const toast = useToast();
  const demoDataEnabled = useSettingsStore((s) => s.demoDataEnabled);
  const setDemoDataEnabled = useSettingsStore((s) => s.setDemoDataEnabled);
  const replaceLedger = useLedgerStore((s) => s.replace);

  function handleToggle(value: boolean) {
    setDemoDataEnabled(value);
    if (value) {
      replaceLedger(seedLedger);
      toast.show(
        t(
          'settings.demoDataOn',
          'Demo data loaded. Backend sync is paused until you turn this off.',
        ),
        'success',
      );
      return;
    }

    replaceLedger([]);
    toast.show(
      t('settings.demoDataOff', 'Demo data cleared. Reloading backend data.'),
      'info',
    );
    void syncBackendState().catch(() => undefined);
  }

  return (
    <SettingsGroup title={t('settings.demoDataSection', 'Demo data')}>
      <SwitchRow
        icon={Database}
        label={t('settings.demoDataToggle', 'Use local demo data')}
        subtitle={t(
          'settings.demoDataDesc',
          'Load sample projects, campaigns and records. Backend sync is paused while enabled.',
        )}
        value={demoDataEnabled}
        onValueChange={handleToggle}
      />
    </SettingsGroup>
  );
}
