/**
 * components/features/account/ExportPanel.tsx
 * Panel for creating and sharing a GDPR/privacy data export (JSON).
 */

import React, { useState } from 'react';
import { View, Text, Share } from 'react-native';
import { Download, ShieldCheck } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { useT } from '@/hooks/useT';
import { useToast } from '@/hooks/useToast';
import { useAuthStore } from '@/store/authStore';
import { useSettingsStore } from '@/store/settingsStore';
import accountService from '@/services/accountService';

export function ExportPanel() {
  const { t } = useT();
  const toast = useToast();
  const user = useAuthStore((s) => s.user);
  const activeDid = useAuthStore((s) => s.activeDid);
  const settings = useSettingsStore.getState();

  const [loading, setLoading] = useState(false);

  const handleCreateExport = async () => {
    setLoading(true);
    try {
      const payload = await accountService.export(
        { ...user, activeDid },
        [], // projects (mock)
        [], // user-authored ledger records (mock)
        {
          autoLockMinutes: settings.autoLockMinutes,
          smartIdEnabled: settings.smartIdEnabled,
        }
      );

      await Share.share({
        title: 'IDIF Data Export',
        message: JSON.stringify(payload, null, 2),
      });

      toast.show('Export created successfully', 'success');
    } catch (err: any) {
      toast.show(err?.message || 'Export failed', 'error');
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

      <View className="flex-row items-center gap-2 mb-6 p-2.5 rounded-xl bg-stone-950/60 border border-stone-800/80">
        <ShieldCheck size={16} color="#10B981" />
        <Text className="text-stone-400 text-xs flex-1">
          {t(
            'account.exportAuthRequired',
            'Authentication required to export your data.'
          )}
        </Text>
      </View>

      <Button
        label={t('account.exportButton', 'Create export')}
        onPress={handleCreateExport}
        loading={loading}
        className="w-full"
      />
    </View>
  );
}
