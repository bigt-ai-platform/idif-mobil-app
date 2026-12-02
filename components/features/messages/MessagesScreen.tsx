import { T } from '@/components/ui/T';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, MessageSquare, Send } from 'lucide-react-native';
import { useAuthStore } from '@/store/authStore';
import { useIdifState } from '@/hooks/useIdifState';
import {
  listChats,
  listGroupMessages,
  sendGroupMessage,
  type ChatMessage,
  type ChatSummary,
} from '@/services/chatService';

const colors = {
  bg: '#14110C',
  surface: '#25211B',
  border: '#35302A',
  text: '#E9E1D8',
  muted: '#A39B8F',
  primary: '#E0A01B',
};

function time(ts?: number): string {
  if (!ts) return '';
  return new Date(ts).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function chatTitle(chat: ChatSummary, titles: Map<string, string>): string {
  if (chat.groupId) {
    const local = titles.get(chat.groupId);
    if (local) return local;
  }
  return chat.displayName || (chat.kind === 'group' ? 'Project group' : chat.peer ?? 'Direct message');
}

export default function MessagesScreen(): React.JSX.Element {
  const router = useRouter();
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [selected, setSelected] = useState<ChatSummary | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const activeDid = useAuthStore((s) => s.activeDid);
  const projects = useIdifState((s) => s.projects);
  const projectTitle = new Map(projects.map((project) => [project.id, project.title]));

  const loadChats = useCallback(async () => {
    try {
      setChats(await listChats());
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMessages = useCallback(async (chat: ChatSummary) => {
    if (!chat.groupId) return;
    setMessages(await listGroupMessages(chat.groupId));
  }, []);

  useEffect(() => {
    void loadChats();
  }, [loadChats]);

  async function open(chat: ChatSummary) {
    setSelected(chat);
    setMessages([]);
    await loadMessages(chat);
  }

  async function send() {
    if (!selected?.groupId || !input.trim() || sending) return;
    setSending(true);
    const text = input;
    setInput('');
    // Show the signed message immediately; the indexer projection may land a
    // moment after the event is accepted.
    setMessages((prev) => [
      ...prev,
      { cid: `local-${Date.now()}`, from: activeDid ?? 'you', body: text, ts: Date.now() },
    ]);
    try {
      await sendGroupMessage(selected.groupId, text);
      await loadMessages(selected);
      await loadChats();
    } catch {
      setMessages((prev) => prev.filter((message) => !message.cid.startsWith('local-')));
      setInput(text);
    } finally {
      setSending(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View
        style={{
          height: 64,
          paddingHorizontal: 20,
          flexDirection: 'row',
          alignItems: 'center',
          borderBottomWidth: 1,
          borderBottomColor: 'rgba(80,69,52,0.2)',
        }}
      >
        <Pressable
          onPress={() => (selected ? setSelected(null) : router.back())}
          accessibilityRole="button"
          accessibilityLabel={selected ? 'Back to chats' : 'Go back'}
          style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}
        >
          <ChevronLeft size={22} color={colors.muted} />
        </Pressable>
        <Text style={{ color: colors.text, fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16 }}>
          {selected ? chatTitle(selected, projectTitle) : 'Messages'}
        </Text>
      </View>

      {!selected ? (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
          <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19 }}><T k="auto.0afbd60a2c">{"Signed group conversations for your projects. Direct messages remain read-only until encrypted chat is enabled."}</T></Text>
          {loading ? <ActivityIndicator color={colors.primary} /> : null}
          <View testID="messages-group-list" style={{ gap: 10 }}>
            {chats.map((chat) => (
              <Pressable
                key={`${chat.kind}:${chat.groupId ?? chat.peer}`}
                disabled={chat.kind !== 'group'}
                onPress={() => void open(chat)}
                style={{
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderWidth: 1,
                  borderRadius: 14,
                  padding: 16,
                  opacity: chat.kind === 'group' ? 1 : 0.55,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600', flex: 1 }} numberOfLines={1}>
                    {chatTitle(chat, projectTitle)}
                  </Text>
                  <Text style={{ color: colors.muted, fontSize: 11 }}>{time(chat.lastTs)}</Text>
                </View>
                <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }} numberOfLines={2}>
                  {chat.kind === 'group' ? chat.lastBody || 'No messages yet' : 'Encrypted DM (read-only)'}
                </Text>
                {chat.unread ? (
                  <Text style={{ color: colors.primary, fontSize: 11, marginTop: 6 }}>{chat.unread} unread</Text>
                ) : null}
              </Pressable>
            ))}
            {!loading && chats.length === 0 ? (
              <View style={{ padding: 24, alignItems: 'center', gap: 10 }}>
                <MessageSquare size={28} color={colors.muted} />
                <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}><T k="auto.c9ec9f8e6d">{"No project chats yet"}</T></Text>
                <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center' }}><T k="auto.ec5d0ba51c">{"Publish or join a project to start a signed group conversation."}</T></Text>
              </View>
            ) : null}
          </View>
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
            {messages.map((message) => (
              <View
                key={message.cid}
                style={{
                  alignSelf: message.from === selected.peer ? 'flex-start' : 'flex-start',
                  maxWidth: '90%',
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text style={{ color: colors.muted, fontSize: 10 }} numberOfLines={1}>
                  {message.from.slice(0, 24)}… · {time(message.ts)}
                </Text>
                <Text style={{ color: colors.text, fontSize: 14, marginTop: 4 }}>
                  {message.retracted ? 'Message retracted' : message.body || '[encrypted envelope]'}
                </Text>
              </View>
            ))}
            {messages.length === 0 ? (
              <Text style={{ color: colors.muted, fontSize: 13, textAlign: 'center', marginTop: 32 }}><T k="auto.11e665e3dc">{"No messages yet. Say hello to the project group."}</T></Text>
            ) : null}
          </ScrollView>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              padding: 12,
              borderTopWidth: 1,
              borderTopColor: 'rgba(80,69,52,0.2)',
            }}
          >
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Write a message"
              placeholderTextColor={colors.muted}
              testID="message-input"
              style={{
                flex: 1,
                minHeight: 44,
                borderRadius: 12,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                paddingHorizontal: 12,
                color: colors.text,
              }}
            />
            <Pressable
              onPress={() => void send()}
              disabled={!input.trim() || sending}
              testID="message-send"
              accessibilityRole="button"
              accessibilityLabel="Send message"
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: input.trim() && !sending ? colors.primary : colors.surface,
              }}
            >
              {sending ? <ActivityIndicator size="small" color={colors.bg} /> : <Send size={18} color={colors.bg} />}
            </Pressable>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}
