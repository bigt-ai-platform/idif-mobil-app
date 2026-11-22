import React from 'react';
import { View, Pressable } from 'react-native';
import { SearchBar } from '@/components/ui/SearchBar';
import { FilterTabs, type FilterTab } from '@/components/ui/FilterTabs';
import { SlidersHorizontal } from 'lucide-react-native';

export interface ProjectFiltersProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  filterTabs: FilterTab[];
  activeFilter: string;
  onFilterChange: (key: string) => void;
  onOpenAdvancedFilters?: () => void;
}

export function ProjectFilters({
  searchQuery,
  onSearchChange,
  filterTabs,
  activeFilter,
  onFilterChange,
  onOpenAdvancedFilters,
}: ProjectFiltersProps): React.JSX.Element {
  return (
    <View style={{ gap: 16 }}>
      {/* Search & Secondary Filter Controls */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20 }}>
        <SearchBar
          value={searchQuery}
          onChangeText={onSearchChange}
          placeholder="Search by title, tag..."
          onClear={() => onSearchChange('')}
        />
        <Pressable
          onPress={onOpenAdvancedFilters}
          style={({ pressed }) => ({
            width: 44,
            height: 44,
            borderRadius: 12,
            backgroundColor: '#1E1B16',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.8 : 1,
            shadowColor: '#000',
            shadowOpacity: 0.05,
            shadowRadius: 2,
            elevation: 1,
            position: 'relative',
          })}
          accessibilityRole="button"
          accessibilityLabel="Advanced filters"
        >
          <SlidersHorizontal size={20} color="#D5C4AE" />
          <View style={{ position: 'absolute', top: 10, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: '#FE581B' }} />
        </Pressable>
      </View>

      {/* Filter Pill Bar */}
      <View style={{ marginHorizontal: -20 }}>
        <FilterTabs tabs={filterTabs} activeKey={activeFilter} onSelect={onFilterChange} />
      </View>
    </View>
  );
}
