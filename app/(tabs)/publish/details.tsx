import { T } from '@/components/ui/T';
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { usePublishStore } from '@/store/publishStore';
import { publishDetailsSchema, type PublishDetailsFormData, type PublishDetailsFormInput } from '@/schemas/publish';
import { PublishStepHeader } from '@/components/features/publish/PublishStepHeader';
import { PublishFooter } from '@/components/features/publish/PublishFooter';
import { PublishDetailsIntro } from '@/components/features/publish/PublishDetailsIntro';
import { PublishDetailsFields } from '@/components/features/publish/PublishDetailsFields';
import { useToast } from '@/hooks';
import { Screen, Chip, Input } from '@/components/ui';

export default function PublishDetailsScreen() {
  const { draft, updateDraft } = usePublishStore();
  const { show } = useToast();

  const { control, handleSubmit, setValue, formState: { errors } } = useForm<PublishDetailsFormInput, unknown, PublishDetailsFormData>({
    resolver: zodResolver(publishDetailsSchema),
    mode: 'onChange',
    defaultValues: {
      title: draft.title,
      description: draft.description,
      category: draft.category,
      visibility: draft.visibility,
      license: draft.license,
      jurisdictions: draft.jurisdictions,
      coAuthors: draft.coAuthors,
    },
  });
  const values = useWatch({ control });
  const hasUpload = draft.files.some((file) => file.status === 'done');

  useEffect(() => {
    const timer = setTimeout(() => {
      updateDraft({
        title: values.title ?? '',
        description: values.description ?? '',
        category: values.category ?? 'Ideas',
        visibility: values.visibility ?? 'private',
        license: values.license ?? 'proprietary',
        jurisdictions: values.jurisdictions ?? ['US', 'EP', 'GB'],
        coAuthors: values.coAuthors ?? [],
      });
    }, 350);
    return () => {
      clearTimeout(timer);
    };
  }, [values.title, values.description, values.category, values.visibility, values.license, values.jurisdictions, values.coAuthors, updateDraft]);

  useEffect(() => {
    if (!hasUpload) {
      show('Add a complete file before entering project details.', 'info');
      router.replace('/(tabs)/publish');
    }
  }, [hasUpload, show]);

  function onValid(values: PublishDetailsFormData) {
    updateDraft({
      title: values.title,
      description: values.description,
      category: values.category,
      visibility: values.visibility,
      license: values.license,
      jurisdictions: values.jurisdictions,
      coAuthors: values.coAuthors,
    });
    router.push('/(tabs)/publish/protection');
  }

  function onInvalid() {
    show('Please complete the required title, description, and category.', 'info');
  }

  return (
    <Screen padded={false} className="bg-background">
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 140 }}>
        <PublishStepHeader title="Protect Idea Step 2 Proof Upload" stepIndex={1} onBack={() => router.back()} />

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
            <PublishDetailsIntro draft={draft} />
            <PublishDetailsFields control={control} errors={errors} />
            <View style={{ marginTop: 20, gap: 12 }}>
              <Text className="font-semibold text-text"><T k="legal.license">{"License"}</T></Text>
              <View className="flex-row flex-wrap gap-2">
                {(['proprietary', 'open', 'custom'] as const).map((license) => <Chip key={license} label={license[0].toUpperCase() + license.slice(1)} selected={(values.license ?? draft.license) === license} onPress={() => setValue('license', license, { shouldValidate: true })} />)}
              </View>
              <Text className="font-semibold text-text"><T k="auto.f5c46b8a7a">{"Jurisdictions"}</T></Text>
              <View className="flex-row flex-wrap gap-2">
                {(['US','EP','GB','DE','CN','IN','CA','AU','JP','KR'] as const).map((country) => <Chip key={country} label={country} selected={(values.jurisdictions ?? draft.jurisdictions).includes(country)} onPress={() => { const selected = (values.jurisdictions ?? draft.jurisdictions) as (typeof country)[]; setValue('jurisdictions', (selected.includes(country) ? selected.filter((v) => v !== country) : [...selected, country]) as any, { shouldValidate: true }); }} />)}
              </View>
              <Text className="font-semibold text-text"><T k="auto.2e951821a4">{"Co-authors (handle or DID)"}</T></Text>
              <Input value={(values.coAuthors ?? draft.coAuthors).join(', ')} onChangeText={(text) => setValue('coAuthors', text.split(',').map((v) => v.trim()).filter(Boolean), { shouldValidate: true })} placeholder="@handle, did:idif:..." />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, padding: 12, borderRadius: 10, backgroundColor: '#110E09', marginTop: 18 }}>
              <Text style={{ color: '#E9E1D8', fontFamily: 'Inter_600SemiBold', fontSize: 12, flex: 1 }}><T k="auto.b957e3d61a">{"Visibility is metadata"}</T></Text>
              <Text style={{ color: '#61DE97', fontFamily: 'Inter_600SemiBold', fontSize: 10 }}><T k="auto.794fcc7092">{"Files are not encrypted"}</T></Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>

      <PublishFooter
        label="Continue to Step 3: Protection"
        onPress={handleSubmit(onValid, onInvalid)}
        secondaryLabel="Back to Upload"
        onSecondaryPress={() => router.back()}
      />
    </Screen>
  );
}
