import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Check, ChevronRight, Globe } from 'lucide-react-native';
import { APP_LOCALES, LOCALE_META, type AppLocale } from '@/constants/config';
import { useSettingsStore } from '@/store/settingsStore';
import { useT } from '@/hooks/useT';

const colors = {
  backdrop: 'rgba(0, 0, 0, 0.65)',
  surface: '#231F1A',
  surfaceHigh: '#2D2924',
  border: '#38342E',
  text: '#E9E1D8',
  muted: '#D5C4AE',
  outline: '#9D8F7A',
  primary: '#FFBB39',
};

function LanguageSheet({ visible, onClose }: { visible: boolean; onClose: () => void }): React.JSX.Element {
  const locale = useSettingsStore((s) => s.locale);
  const setLocale = useSettingsStore((s) => s.setLocale);
  const { t } = useT();

  function choose(next: AppLocale) {
    setLocale(next);
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={{ flex: 1, backgroundColor: colors.backdrop, justifyContent: 'flex-end' }}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={t('common.close', 'Close')}
      >
        <Pressable
          onPress={(event) => event.stopPropagation()}
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            borderWidth: 1,
            borderColor: colors.border,
            paddingTop: 12,
            paddingBottom: 28,
            maxHeight: '78%',
          }}
        >
          <View style={{ alignItems: 'center', paddingBottom: 12 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
          </View>
          <Text
            style={{
              color: colors.text,
              fontFamily: 'PlusJakartaSans_600SemiBold',
              fontSize: 18,
              paddingHorizontal: 20,
              paddingBottom: 12,
            }}
          >
            {t('settings.language', 'Language')}
          </Text>
          <ScrollView showsVerticalScrollIndicator={false}>
            {APP_LOCALES.map((code) => {
              const meta = LOCALE_META[code];
              const selected = locale === code;
              return (
                <Pressable
                  key={code}
                  onPress={() => choose(code)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={meta.name}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    paddingHorizontal: 20,
                    paddingVertical: 14,
                    minHeight: 48,
                    backgroundColor: selected ? `${colors.primary}14` : 'transparent',
                  }}
                >
                  <Globe size={18} color={selected ? colors.primary : colors.outline} strokeWidth={2} />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        color: selected ? colors.primary : colors.text,
                        fontFamily: 'Inter_600SemiBold',
                        fontSize: 15,
                      }}
                    >
                      {meta.nativeName}
                    </Text>
                    <Text style={{ color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 12 }}>
                      {meta.name} · {code.toUpperCase()}
                    </Text>
                  </View>
                  {selected ? <Check size={18} color={colors.primary} strokeWidth={2.5} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** Compact pill used in auth/onboarding headers. Opens the full language sheet. */
export function LanguageSwitch({ className }: { className?: string }): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const { locale } = useT();
  const meta = LOCALE_META[locale];

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Switch language, currently ${meta.name}`}
        className={`flex-row items-center bg-[#231F1A] border border-[#38342E] rounded-full px-3 py-1.5 ${className ?? ''}`}
        style={{ gap: 6 }}
      >
        <Globe size={13} color={colors.primary} strokeWidth={2} />
        <Text style={{ fontSize: 11, fontFamily: 'Inter_600SemiBold', color: colors.primary }}>
          {locale.toUpperCase()}
        </Text>
      </Pressable>
      <LanguageSheet visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Settings row: shows the current language and opens the same sheet. */
export function LanguageSelectRow({
  label,
  description,
}: {
  label: string;
  description?: string;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const { locale } = useT();
  const meta = LOCALE_META[locale];

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 16,
          paddingVertical: 14,
          minHeight: 48,
          borderBottomWidth: 1,
          borderBottomColor: `${colors.border}66`,
        }}
      >
        <Globe size={18} color={colors.outline} strokeWidth={2} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontFamily: 'Inter_500Medium', fontSize: 15 }}>{label}</Text>
          {description ? (
            <Text style={{ color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2 }}>
              {description}
            </Text>
          ) : null}
        </View>
        <Text style={{ color: colors.muted, fontSize: 13 }}>{meta.nativeName}</Text>
        <ChevronRight size={16} color={colors.outline} />
      </Pressable>
      <LanguageSheet visible={open} onClose={() => setOpen(false)} />
    </>
  );
}
