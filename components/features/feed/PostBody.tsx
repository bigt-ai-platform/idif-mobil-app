import { T } from '@/components/ui/T';
import React, { useState } from "react";
import { View, Text, Pressable } from "react-native";

interface PostBodyProps {
  body: string;
}

export function PostBody({ body }: PostBodyProps) {
  const [expanded, setExpanded] = useState(false);
  const [canExpand, setCanExpand] = useState(false);

  return (
    <View className="mt-1">
      <Text
        numberOfLines={expanded ? undefined : 6}
        onTextLayout={(e) => {
          if (e.nativeEvent.lines.length >= 6) {
            setCanExpand(true);
          }
        }}
        className="text-[15px] leading-[22px] text-text"
      >
        {body}
      </Text>
      {canExpand && !expanded && (
        <Pressable
          onPress={() => setExpanded(true)}
          className="mt-1"
          hitSlop={6}
        >
          <Text className="text-xs text-primary font-medium"><T k="feed.showMore">{"Show more"}</T></Text>
        </Pressable>
      )}
    </View>
  );
}
