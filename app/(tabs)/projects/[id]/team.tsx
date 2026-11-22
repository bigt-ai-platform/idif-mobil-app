import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { TeamTabContent } from '@/components/features/projects/TeamTabContent';

export default function ProjectTeamScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  return <TeamTabContent projectId={params.id} />;
}
