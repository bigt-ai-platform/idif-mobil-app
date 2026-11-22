import React from 'react';
import { View, Text, Alert, Pressable, RefreshControl, ScrollView } from 'react-native';
import { ShieldCheck, ExternalLink } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { ProjectListItem } from './ProjectListItem';
import { ProjectsEmpty } from './ProjectsEmpty';
import { useProjectsStore } from '@/store/projectsStore';
import type { Project } from '@/types';

export interface ProjectListProps {
  projects: Project[];
  refreshing: boolean;
  onRefresh: () => void;
  isSearch: boolean;
  searchQuery: string;
  onClearSearch: () => void;
  showStatsBanner?: boolean;
  totalPublished?: number;
}

export function ProjectList({
  projects,
  refreshing,
  onRefresh,
  isSearch,
  searchQuery,
  onClearSearch,
  showStatsBanner = false,
  totalPublished = 0,
}: ProjectListProps): React.JSX.Element {
  const router = useRouter();
  const { deleteProject } = useProjectsStore();

  function handlePress(id: string) {
    router.push(`/projects/${id}`);
  }

  function handleLongPress(project: Project) {
    if (project.status === 'draft') {
      Alert.alert(
        'Delete Draft',
        'Are you sure you want to delete this draft? This action cannot be undone.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => deleteProject(project.id),
          },
        ]
      );
    }
  }

  if (projects.length === 0) {
    return (
      <View style={{ flex: 1 }}>
        <ProjectsEmpty isSearch={isSearch} searchQuery={searchQuery} onClearSearch={onClearSearch} />
      </View>
    );
  }

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120, gap: 16 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FFBB39" />
      }
    >
      {projects.map((item) => (
        <ProjectListItem
          key={item.id}
          project={item}
          onPress={() => handlePress(item.id)}
          onLongPress={() => handleLongPress(item)}
        />
      ))}

      {/* Summary Stats Banner – matches HTML design */}
      {showStatsBanner && (
        <View
          style={{
            borderRadius: 20,
            backgroundColor: '#1E1B16',
            padding: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            shadowColor: '#000',
            shadowOpacity: 0.2,
            shadowRadius: 16,
            elevation: 4,
            marginTop: 8,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                backgroundColor: 'rgba(224,160,27,0.1)',
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: '#E0A01B',
                shadowOpacity: 0.2,
                shadowRadius: 14,
                elevation: 2,
              }}
            >
              <ShieldCheck size={22} color="#FFBB39" />
            </View>
            <View>
              <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16, color: '#E9E1D8' }}>4.8 GB secured</Text>
              <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 10, color: '#9D8F7A' }}>
                Across {totalPublished} immutable ledger anchors
              </Text>
            </View>
          </View>
          <Pressable
            style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: '#231F1A', alignItems: 'center', justifyContent: 'center' }}
            accessibilityRole="button"
            accessibilityLabel="Open stats"
          >
            <ExternalLink size={16} color="#9D8F7A" />
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}
