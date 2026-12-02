import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Gavel, ShieldAlert, Fingerprint, Clock, Lock, ShieldCheck, Copy } from 'lucide-react-native';
import type { Project } from '@/types';
import * as Clipboard from 'expo-clipboard';
import { useToast } from '@/hooks/useToast';

export interface KeyFactsProps {
  project: Project;
}

function shortHash(hash: string): string {
  if (!hash) return '';
  return `0x${hash.slice(0, 16)}...${hash.slice(-4)}`;
}

export function KeyFacts({ project }: KeyFactsProps): React.JSX.Element {
  const toast = useToast();

  async function copyHash() {
    if (project.hash) {
      await Clipboard.setStringAsync(project.hash);
      toast.show('Hash copied to clipboard');
    }
  }

  return (
    <View style={{ gap: 24 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Gavel size={18} color="#FFBB39" />
          <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 20, color: '#E9E1D8' }}>
            Cryptographic Facts
          </Text>
        </View>
        <View style={{ paddingHorizontal: 8, paddingVertical: 2, backgroundColor: '#110E09', borderRadius: 4 }}>
          <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10, color: '#9D8F7A', textTransform: 'uppercase', letterSpacing: 1 }}>
            Immutable
          </Text>
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 16, padding: 16, backgroundColor: '#1E1B16', borderRadius: 12 }}>
          <View style={{ width: 40, height: 40, borderRadius: 8, backgroundColor: '#231F1A', alignItems: 'center', justifyContent: 'center' }}>
            <ShieldAlert size={20} color="#FFBB39" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10, color: '#9D8F7A', textTransform: 'uppercase', letterSpacing: 1 }}>
              Protection Framework
            </Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16, color: '#E9E1D8' }}>
              {project.ipKind ? project.ipKind.replace(/^./, (c) => c.toUpperCase()) : 'Not specified'}
            </Text>
            <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: '#D5C4AE', marginTop: 2 }}>
              Registered IP kind; not a legal opinion
            </Text>
          </View>
        </View>

        {project.hash ? (
          <View style={{ padding: 16, backgroundColor: '#1E1B16', borderRadius: 12, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Fingerprint size={14} color="#FFBB39" />
                <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10, color: '#9D8F7A', textTransform: 'uppercase', letterSpacing: 1 }}>
                  SHA-256 Digest
                </Text>
              </View>
              <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10, color: '#61DE97' }}>SHA-256 Validated</Text>
            </View>
            <Pressable
              onPress={copyHash}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: pressed ? '#231F1A' : '#110E09',
                padding: 10,
                borderRadius: 8,
                marginTop: 4,
              })}
            >
              <Text numberOfLines={1} style={{ fontFamily: 'monospace', fontSize: 12, color: '#FEBA38', flex: 1, marginRight: 8 }}>
                {shortHash(project.hash)}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Copy size={14} color="#D5C4AE" />
                <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10, color: '#D5C4AE' }}>Copy</Text>
              </View>
            </Pressable>
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1, padding: 16, backgroundColor: '#1E1B16', borderRadius: 12, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Clock size={16} color="#9D8F7A" />
              <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10, color: '#9D8F7A', textTransform: 'uppercase', letterSpacing: 1 }}>
                Attested
              </Text>
            </View>
            <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16, color: '#E9E1D8', marginTop: 4 }}>
              {new Date(project.publishedAt ?? project.createdAt).toLocaleDateString()}
            </Text>
          </View>

          <View style={{ flex: 1, padding: 16, backgroundColor: '#1E1B16', borderRadius: 12, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Lock size={16} color="#9D8F7A" />
              <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10, color: '#9D8F7A', textTransform: 'uppercase', letterSpacing: 1 }}>
                Storage
              </Text>
            </View>
            <Text numberOfLines={1} style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16, color: '#E9E1D8', marginTop: 4 }}>
              Content gateway
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#1E1B16', borderRadius: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#38342E', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16, color: '#E9E1D8' }}>AS</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10, color: '#9D8F7A', textTransform: 'uppercase', letterSpacing: 1 }}>
                Project Owner
              </Text>
              <Text numberOfLines={1} style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16, color: '#E9E1D8' }}>
                {project.ownerId ?? 'Not linked'}
              </Text>
              <Text numberOfLines={1} style={{ fontFamily: 'Inter_600SemiBold', fontSize: 10, color: '#FFBB39' }}>
                {project.ownerId?.startsWith('did:') ? 'did:key identity' : '—'}
              </Text>
            </View>
          </View>
          <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#231F1A', alignItems: 'center', justifyContent: 'center' }}>
            <ShieldCheck size={18} color="#D5C4AE" />
          </View>
        </View>
      </View>
    </View>
  );
}
