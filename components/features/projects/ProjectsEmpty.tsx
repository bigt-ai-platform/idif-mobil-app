import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Cloud, SearchX } from 'lucide-react-native';
import { useRouter } from 'expo-router';

export interface ProjectsEmptyProps {
  isSearch?: boolean;
  searchQuery?: string;
  onClearSearch?: () => void;
}

export function ProjectsEmpty({ isSearch, searchQuery, onClearSearch }: ProjectsEmptyProps): React.JSX.Element {
  const router = useRouter();

  if (isSearch) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: '#1E1B16', alignItems: 'center', justifyContent: 'center' }}>
          <SearchX size={32} color="#9D8F7A" />
        </View>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 18, color: '#E9E1D8', textAlign: 'center' }}><T k="auto.658e79f9dc">{"No results found"}</T></Text>
          <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 14, color: '#D5C4AE', textAlign: 'center' }}>
            We couldn&apos;t find any projects matching &quot;{searchQuery}&quot;
          </Text>
        </View>
        {onClearSearch && (
          <Pressable
            onPress={onClearSearch}
            style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, backgroundColor: '#231F1A' }}
            accessibilityRole="button"
          >
            <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 14, color: '#FFBB39' }}><T k="auto.67300d0fed">{"Clear search"}</T></Text>
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 24 }}>
      <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,187,57,0.1)', alignItems: 'center', justifyContent: 'center' }}>
        <Cloud size={40} color="#FFBB39" />
      </View>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 20, color: '#E9E1D8', textAlign: 'center' }}><T k="auto.cac330d7f9">{"No projects yet"}</T></Text>
        <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 14, color: '#D5C4AE', textAlign: 'center', maxWidth: 260 }}><T k="auto.f5c1ff164c">{"Your cryptographic vault is empty. Publish your first idea to secure it on the ledger."}</T></Text>
      </View>
      <Pressable
        onPress={() => router.push('/publish')}
        style={{ paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, backgroundColor: '#FFBB39', flexDirection: 'row', alignItems: 'center', gap: 8, shadowColor: '#FFBB39', shadowOpacity: 0.2, shadowRadius: 16, elevation: 4 }}
        accessibilityRole="button"
      >
        <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16, color: '#432C00' }}><T k="auto.abc16563c8">{"Publish an idea"}</T></Text>
      </Pressable>
    </View>
  );
}
