import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { History, Copy, Fingerprint, ArrowRight, PenLine } from 'lucide-react-native';
import type { Project } from '@/types';
import * as Clipboard from 'expo-clipboard';

export interface ProjectListItemProps {
  project: Project;
  onPress: () => void;
  onLongPress?: () => void;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function shortHash(hash: string): string {
  if (!hash) return '';
  return `0x${hash.slice(0, 6)}...${hash.slice(-4)}`;
}

/** Returns status badge colours / label consistent with HTML design */
function getStatusConfig(status: string): { bg: string; dot: string; text: string; label: string } {
  switch (status) {
    case 'published':
      return { bg: 'rgba(66,194,126,0.15)', dot: '#61DE97', text: '#61DE97', label: 'Published & Sealed' };
    case 'protected':
    case 'pending':
      return { bg: 'rgba(126,251,176,0.10)', dot: '#7EFBB0', text: '#7EFBB0', label: 'Protected (Timestamp)' };
    default:
      return { bg: '#2D2924', dot: '#9D8F7A', text: '#9D8F7A', label: 'Draft' };
  }
}

/** Category dot colour – cycles through a few accent colours */
function getCategoryColor(category: string): string {
  const map: Record<string, string> = {
    'AI & Robotics': '#FFBB39',
    'CleanTech': '#E0A01B',
    'Software': '#FE581B',
    'Hardware': '#61DE97',
  };
  return map[category] ?? '#FFBB39';
}

export const ProjectListItem = React.memo(function ProjectListItem({
  project,
  onPress,
  onLongPress,
}: ProjectListItemProps): React.JSX.Element {
  const isPublished = project.status === 'published';
  const isProtected = (project.status as any) === 'protected' || project.status === 'pending';
  const isDraft = project.status === 'draft';
  const statusCfg = getStatusConfig(project.status);
  const categoryColor = getCategoryColor(project.category);

  async function copyHash() {
    if (project.hash) await Clipboard.setStringAsync(project.hash);
  }

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={`Project: ${project.title}`}
      style={({ pressed }) => ({
        backgroundColor: pressed ? '#231F1A' : '#1E1B16',
        borderRadius: 20,
        padding: 16,
        gap: 12,
        shadowColor: '#000',
        shadowOpacity: 0.12,
        shadowRadius: 8,
        elevation: 2,
      })}
    >
      {/* Row 1: Status badges + date */}
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, flex: 1 }}>
          {/* Status pill */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: statusCfg.bg,
            }}
          >
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: statusCfg.dot,
                shadowColor: statusCfg.dot,
                shadowOpacity: 0.8,
                shadowRadius: 6,
                elevation: 2,
              }}
            />
            <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 12, color: statusCfg.text }}>
              {statusCfg.label}
            </Text>
          </View>
          {/* Category chip */}
          <View style={{ backgroundColor: '#2D2924', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }}>
            <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10, color: '#D5C4AE' }}>
              {project.category}
            </Text>
          </View>
        </View>

        {/* Date */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          <History size={14} color="#9D8F7A" />
          <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 10, color: '#9D8F7A' }}>
            {formatDate(project.publishedAt ?? project.createdAt)}
          </Text>
        </View>
      </View>

      {/* Row 2: Category dot + title */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View
          style={{
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: categoryColor,
            shadowColor: categoryColor,
            shadowOpacity: 0.7,
            shadowRadius: 8,
            elevation: 4,
            flexShrink: 0,
          }}
        />
        <Text
          numberOfLines={1}
          style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16, color: '#E9E1D8', flex: 1 }}
        >
          {project.title}
        </Text>
      </View>

      {/* Row 3: Data strip – Merkle Root (published) / ZK (protected) / Awaiting (draft) */}
      {(isPublished || isProtected) && project.hash ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#110E09',
            borderRadius: 8,
            padding: 10,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
            <Fingerprint size={16} color={isPublished ? '#FFBB39' : '#7EFBB0'} />
            <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10, color: '#D5C4AE', flexShrink: 0 }}><T k="auto.8d8c090f37">{"SHA-256 Digest"}</T></Text>
            <Text numberOfLines={1} style={{ fontFamily: 'Inter_400Regular', fontSize: 11, color: '#E9E1D8', flex: 1 }}>
              {shortHash(project.hash)}
            </Text>
          </View>
          <Pressable
            onPress={copyHash}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Copy hash"
            style={{ padding: 4, borderRadius: 4 }}
          >
            <Copy size={16} color="#9D8F7A" />
          </Pressable>
        </View>
      ) : isDraft ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#110E09',
            borderRadius: 8,
            padding: 10,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
            <History size={16} color="#FE581B" />
            <Text numberOfLines={1} style={{ fontFamily: 'Inter_400Regular', fontSize: 10, color: '#D5C4AE', flex: 1 }}><T k="auto.a7500c597e">{"Awaiting signature attestation (1/2)"}</T></Text>
          </View>
          <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10, color: '#FFBB39' }}><T k="auto.1f5a1abf2f">{"Complete"}</T></Text>
        </View>
      ) : null}

      {/* Row 4: Collaborators + CTA */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 2 }}>
        {/* Avatar stack placeholder + member count */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {project.collaborators.length > 0 ? (
            <>
              {/* Overlapping avatar circles */}
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {project.collaborators.slice(0, 2).map((_, idx) => (
                  <View
                    key={idx}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: '#231F1A',
                      borderWidth: 2,
                      borderColor: '#1E1B16',
                      marginLeft: idx === 0 ? 0 : -8,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10, color: '#9D8F7A' }}>
                      {project.collaborators[idx]?.charAt(0) ?? '?'}
                    </Text>
                  </View>
                ))}
                {project.collaborators.length > 2 && (
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: '#2D2924',
                      borderWidth: 2,
                      borderColor: '#1E1B16',
                      marginLeft: -8,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10, color: '#FFBB39' }}>
                      +{project.collaborators.length - 2}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 10, color: '#D5C4AE' }}>
                {project.collaborators.length + 1} members
              </Text>
            </>
          ) : (
            <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 10, color: '#9D8F7A' }}><T k="auto.64fe846abb">{"Only you"}</T></Text>
          )}
        </View>

        {/* CTA */}
        {(isPublished || isProtected) ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 12, color: '#FFBB39' }}>
              {isPublished ? 'Vault Ledger' : 'Open Escrow'}
            </Text>
            <ArrowRight size={16} color="#FFBB39" />
          </View>
        ) : (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: '#231F1A',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 8,
            }}
          >
            <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 12, color: '#FFBB39' }}><T k="auto.30aa17741e">{"Resume Seal"}</T></Text>
            <PenLine size={14} color="#FFBB39" />
          </View>
        )}
      </View>
    </Pressable>
  );
});
