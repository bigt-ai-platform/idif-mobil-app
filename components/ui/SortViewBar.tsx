import { T } from '@/components/ui/T';
import React, { useRef, useCallback } from 'react';
import { View, Text, Pressable } from 'react-native';
import { BottomSheetModal, BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import { ArrowUpDown, ArrowDownAZ, Calendar, HardDrive, LayoutList, Grid2X2 } from 'lucide-react-native';
import type { SortKey, ViewMode } from '@/types/files';

export interface SortViewBarProps {
  sortKey: SortKey;
  viewMode: ViewMode;
  onSortChange: (key: SortKey) => void;
  onViewModeChange: (mode: ViewMode) => void;
  label?: string;
}

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'date', label: 'Recently Modified' },
  { key: 'name', label: 'Name (A–Z)' },
  { key: 'size', label: 'Largest First' },
];

const SORT_LABELS: Record<SortKey, string> = {
  date: 'Recently Modified',
  name: 'Name (A–Z)',
  size: 'Largest First',
};

export function SortViewBar({
  sortKey,
  viewMode,
  onSortChange,
  onViewModeChange,
  label = 'Vault Explorer',
}: SortViewBarProps): React.JSX.Element {
  const sheetRef = useRef<BottomSheetModal>(null);

  const renderBackdrop = useCallback(
    (props: any) => <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.6} />,
    []
  );

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 }}>
        <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10, letterSpacing: 0.5, textTransform: 'uppercase', color: '#9D8F7A' }}>
          {label}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable
            onPress={() => sheetRef.current?.present()}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#231F1A', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}
            accessibilityRole="button"
            accessibilityLabel={`Sort by: ${SORT_LABELS[sortKey]}`}
          >
            <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 11, color: '#9D8F7A' }}><T k="auto.8b335a234e">{"Sort:"}</T></Text>
            <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 11, color: '#E9E1D8' }}>{SORT_LABELS[sortKey]}</Text>
            <ArrowUpDown size={12} color="#FFBB39" />
          </Pressable>
          <View style={{ flexDirection: 'row', backgroundColor: '#1E1B16', borderRadius: 12, padding: 4, gap: 2 }}>
            <Pressable
              onPress={() => onViewModeChange('list')}
              style={{ width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: viewMode === 'list' ? '#2D2924' : 'transparent' }}
              accessibilityRole="button"
              accessibilityLabel="List view"
            >
              <LayoutList size={16} color={viewMode === 'list' ? '#FFBB39' : '#9D8F7A'} />
            </Pressable>
            <Pressable
              onPress={() => onViewModeChange('grid')}
              style={{ width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: viewMode === 'grid' ? '#2D2924' : 'transparent' }}
              accessibilityRole="button"
              accessibilityLabel="Grid view"
            >
              <Grid2X2 size={16} color={viewMode === 'grid' ? '#FFBB39' : '#9D8F7A'} />
            </Pressable>
          </View>
        </View>
      </View>

      <BottomSheetModal
        ref={sheetRef}
        snapPoints={['35%']}
        backgroundStyle={{ backgroundColor: '#1E1B16' }}
        handleIndicatorStyle={{ backgroundColor: '#504534' }}
        backdropComponent={renderBackdrop}
      >
        <BottomSheetView style={{ padding: 20, gap: 4 }}>
          <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16, color: '#E9E1D8', marginBottom: 12 }}><T k="auto.0251b8991d">{"Sort Files"}</T></Text>
          {SORT_OPTIONS.map((option) => (
            <Pressable
              key={option.key}
              onPress={() => { onSortChange(option.key); sheetRef.current?.dismiss(); }}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#231F1A' }}
              accessibilityRole="radio"
              accessibilityState={{ checked: sortKey === option.key }}
            >
              <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 14, color: sortKey === option.key ? '#FFBB39' : '#E9E1D8' }}>
                {option.label}
              </Text>
              {sortKey === option.key && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFBB39' }} />}
            </Pressable>
          ))}
        </BottomSheetView>
      </BottomSheetModal>
    </>
  );
}
