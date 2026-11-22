import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Role } from '@/types/user';

const roles: Array<{ value: Role; title: string; description: string }> = [
  { value: 'creator', title: 'Creator', description: 'Protect and publish your ideas.' },
  { value: 'freelancer', title: 'Freelancer', description: 'Find projects and contribute skills.' },
  { value: 'investor', title: 'Investor', description: 'Discover projects and fund progress.' },
  { value: 'supporter', title: 'Supporter', description: 'Support teams and shared spaces.' },
];

export function RoleSelector({ value, onChange }: { value?: Role; onChange: (role: Role) => void }) {
  return (
    <View className="gap-y-3">
      {roles.map((role) => (
        <Pressable key={role.value} onPress={() => onChange(role.value)} className={`rounded-2xl border p-4 ${value === role.value ? 'border-amber-400 bg-amber-400/10' : 'border-stone-700 bg-stone-900'}`} accessibilityRole="radio" accessibilityState={{ checked: value === role.value }}>
          <Text className="font-semibold text-base text-stone-100">{role.title}</Text>
          <Text className="mt-1 text-sm text-stone-400">{role.description}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default RoleSelector;

export const PERSONAS = [
  { name: 'Dr. Ada Okoye', role: 'creator' as Role },
  { name: 'Ben Iro', role: 'freelancer' as Role },
  { name: 'Talia Osei', role: 'investor' as Role },
  { name: 'NimbusWorks GmbH', role: 'supporter' as Role },
];

export function roleLabel(role: Role) {
  return roles.find((item) => item.value === role)?.title ?? 'Creator';
}

export { roles };

// Keep the role catalog in one place so onboarding and profile use identical labels.
void PERSONAS;
void roleLabel;
void roles;
void RoleSelector;
