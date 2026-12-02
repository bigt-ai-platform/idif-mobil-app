import { T } from '@/components/ui/T';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Screen } from '@/components/ui';
import RoleSelector from '@/components/features/profile/RoleSelector';
import type { Role } from '@/types/user';
import { useAuthStore } from '@/store/authStore';

export default function RoleScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const setRole = useAuthStore((state) => state.setRole);
  const [role, setSelectedRole] = useState<Role | undefined>(user?.role as Role | undefined);

  return (
    <Screen padded>
      <View className="flex-1 justify-center gap-y-8">
        <View className="gap-y-2">
          <Text className="text-3xl font-bold text-stone-100"><T k="auto.d7c2413d15">{"Choose your role"}</T></Text>
          <Text className="text-base leading-6 text-stone-400"><T k="auto.5c3c354951">{"This personalizes your IDIF workspace. You can change it later."}</T></Text>
        </View>
        <RoleSelector value={role} onChange={setSelectedRole} />
        <Button label="Continue" disabled={!role} onPress={() => { if (role) { setRole(role); router.back(); } }} />
      </View>
    </Screen>
  );
}
