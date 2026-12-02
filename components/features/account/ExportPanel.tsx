/**
 * components/features/account/ExportPanel.tsx
 * Panel for creating and sharing a GDPR/privacy data export (JSON).
 */

import React, { useMemo, useState } from 'react';
import { View, Text, Platform } from 'react-native';
import { Download, ShieldCheck } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { useT } from '@/hooks/useT';
import { useToast } from '@/hooks/useToast';
import { useIdifState } from '@/hooks/useIdifState';
import { useAuthStore } from '@/store/authStore';
import { useLedgerStore } from '@/store/ledgerStore';
import { useSettingsStore } from '@/store/settingsStore';
import accountService from '@/services/accountService';
import {
  accountExportFileName,
  selectAccountExportData,
} from '@/services/accountExport';
import { deliverAccountExport } from '@/services/accountExportFile';
import { authenticateDevice } from '@/services/deviceAuth';
import { getIdentity } from '@/services/backend/identity';
import { getServerAccountExport } from '@/services/backend/api';
import { isBackendLive } from '@/services/backend/config';

export function ExportPanel() {
  const { t } = useT();
  const toast = useToast();
  const user = useAuthStore((s) => s.user);
  const activeDid = useAuthStore((s) => s.activeDid);
  const records = useLedgerStore((s) => s.records);
  const state = useIdifState();

  const selection = useMemo(
    () => selectAccountExportData({ did: activeDid, records, state }),
    [activeDid, records, state],
  );

  const [loading, setLoading] = useState(false);

  const handleCreateExport = async () => {
    setLoading(true);
    try {
      if (Platform.OS !== 'web') {
        const approved = await authenticateDevice(
          t(
            'account.exportAuthRequired',
            'Authentication required to export your data.',
          ),
        );
        if (!approved) {
          toast.show(t('account.exportCancelled', 'Export cancelled'), 'info');
          return;
        }
      }

      const identity = await getIdentity().catch(() => null);
      const profile: Record<string, unknown> = {
        ...(user ?? {}),
        ...(identity?.profile ?? {}),
        did: activeDid,
      };

      // Include rows that only exist on the server (projections, campaigns,
      // pledges and the synced preference blobs). A failed server read must not
      // silently produce a partial export, so surface it as an error.
      const serverData = isBackendLive
        ? await getServerAccountExport()
        : undefined;

      const payload = await accountService.export({
        did: activeDid,
        profile,
        settings: useSettingsStore.getState() as unknown as Record<
          string,
          unknown
        >,
        selection,
        serverData,
      });
      // Use the payload timestamp so the file name and `exportedAt` agree even
      // if building the payload took noticeable time.
      const fileName = accountExportFileName(
        activeDid,
        new Date(payload.exportedAt),
      );
      const delivery = await deliverAccountExport(payload, fileName);

      toast.show(
        t('account.exportSuccess', 'Export ready: {{file}}', {
          file: delivery.fileName,
        }),
        'success',
      );
    } catch {
      toast.show(
        t(
          'account.exportFailed',
          'Could not create the export. Try again.',
        ),
        'error',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="p-4 rounded-2xl bg-stone-900 border border-stone-800">
      <View className="flex-row items-center gap-3 mb-3">
        <View className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/20 items-center justify-center">
          <Download size={20} color="#FFBB39" />
        </View>
        <Text className="text-white text-lg font-bold">
          {t('account.exportTitle', 'Export my data')}
        </Text>
      </View>

      <Text className="text-stone-300 text-sm leading-6 mb-4">
        {t(
          'account.exportBody',
          'Creates a JSON file with your profile, projects, ledger records, and settings. Secrets and recovery phrases are never included.'
        )}
      </Text>

      {/* Web deliberately relies on the signed-in session instead of a device
          credential, so the native-only notice would be misleading there. */}
      {Platform.OS !== 'web' ? (
        <View className="flex-row items-center gap-2 mb-3 p-2.5 rounded-xl bg-stone-950/60 border border-stone-800/80">
          <ShieldCheck size={16} color="#10B981" />
          <Text className="text-stone-400 text-xs flex-1">
            {t(
              'account.exportAuthRequired',
              'Authentication required to export your data.'
            )}
          </Text>
        </View>
      ) : null}

      <Text
        testID="account-export-counts"
        className="text-stone-400 text-xs mb-6"
      >
        {t(
          'account.exportCounts',
          '{{projects}} projects · {{records}} ledger records',
          {
            projects: selection.counts.projects,
            records: selection.counts.records,
          },
        )}
      </Text>

      <Button
        testID="account-export-btn"
        label={t('account.exportButton', 'Create export')}
        onPress={handleCreateExport}
        loading={loading}
        className="w-full"
      />
    </View>
  );
}
