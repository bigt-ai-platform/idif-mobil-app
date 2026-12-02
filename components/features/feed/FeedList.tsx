import { T } from '@/components/ui/T';
import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import type { ProjectedPost } from '@/domain/projectors';
import { PostItem } from './PostItem';
import { FeedEmpty } from './FeedEmpty';

interface FeedListProps {
  posts: ProjectedPost[];
  tab: 'for-you' | 'following';
}

const PAGE_SIZE = 20;

export function FeedList({ posts, tab }: FeedListProps) {
  const [displayCount, setDisplayCount] = useState(PAGE_SIZE);

  if (posts.length === 0) {
    return <FeedEmpty tab={tab} />;
  }

  const visiblePosts = posts.slice(0, displayCount);
  const hasMore = posts.length > displayCount;

  return (
    <View className="mt-2">
      {visiblePosts.map((post, idx) => (
        <PostItem
          key={post.txid || post.id}
          post={post}
          last={idx === visiblePosts.length - 1}
        />
      ))}

      {hasMore && (
        <View className="py-4 items-center">
          <Pressable
            onPress={() => setDisplayCount((prev) => prev + PAGE_SIZE)}
            className="px-5 py-2 rounded-xl bg-surface border border-border/80 active:bg-surface/60"
          >
            <Text className="text-xs font-semibold text-text"><T k="auto.dfe60ca92e">{"Load more"}</T></Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
