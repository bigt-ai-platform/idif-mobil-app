import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text, Pressable, ScrollView, Modal } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { RoleBadge } from '@/components/ui/RoleBadge';
import { PERSON_DIRECTORY, type PersonSearchResult } from '@/utils/search';
import { isBackendLive } from '@/services/backend/config';
import { X, Check } from 'lucide-react-native';

interface PersonPickerSheetProps {
  visible: boolean;
  selectedDid?: string;
  excludeDid?: string;
  title?: string;
  onSelect: (person: PersonSearchResult) => void;
  onClose: () => void;
}

export function PersonPickerSheet({
  visible,
  selectedDid,
  excludeDid,
  title = 'Select Licensee',
  onSelect,
  onClose,
}: PersonPickerSheetProps) {
  const availablePeople = isBackendLive
    ? []
    : PERSON_DIRECTORY.filter((p) => p.did !== excludeDid);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/60">
        <View className="bg-surface rounded-t-3xl border-t border-border p-5 max-h-[75%]">
          <View className="flex-row items-center justify-between pb-3 border-b border-border/40">
            <Text className="text-base font-semibold text-text">{title}</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={20} color="#A39B8F" />
            </Pressable>
          </View>

          <ScrollView className="py-2">
            {availablePeople.length === 0 ? (
              <Text className="text-xs text-muted px-3 py-4"><T k="auto.c37105eeda">{"Enter the licensee's did:key manually below."}</T></Text>
            ) : null}
            {availablePeople.map((person) => {
              const isSelected = selectedDid === person.did;
              return (
                <Pressable
                  key={person.did}
                  onPress={() => {
                    onSelect(person);
                    onClose();
                  }}
                  className={`py-3 px-3 rounded-xl flex-row items-center justify-between mb-2 ${
                    isSelected ? 'bg-amber/15 border border-amber/40' : 'bg-background/50 border border-border/30'
                  }`}
                >
                  <View className="flex-row items-center flex-1 mr-2">
                    <Avatar name={person.name} size="md" />
                    <View className="ml-3 flex-1">
                      <View className="flex-row items-center gap-1.5 flex-wrap">
                        <Text className="text-sm font-semibold text-text" numberOfLines={1}>
                          {person.name}
                        </Text>
                        <Text className="text-xs text-muted">{person.handle}</Text>
                        <RoleBadge role={person.role} size="sm" />
                      </View>
                      <Text className="text-xs text-muted mt-0.5" numberOfLines={1}>
                        {person.skills.slice(0, 2).join(' · ')}
                      </Text>
                    </View>
                  </View>
                  {isSelected && <Check size={18} color="#E0A01B" />}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
