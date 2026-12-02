import { T } from '@/components/ui/T';
import React from 'react';
import { Controller, type Control, type FieldErrors } from 'react-hook-form';
import { Text, TextInput, View } from 'react-native';
import { CategoryChips } from '@/components/features/publish/CategoryChips';
import { VisibilitySelector } from '@/components/features/publish/VisibilitySelector';
import type { PublishDetailsFormData, PublishDetailsFormInput } from '@/schemas/publish';

interface PublishDetailsFieldsProps {
  control: Control<PublishDetailsFormInput, unknown, PublishDetailsFormData>;
  errors: FieldErrors<PublishDetailsFormInput>;
}

const labelStyle = { color: '#E9E1D8', fontFamily: 'PlusJakartaSans_600SemiBold' as const, fontSize: 14 };
const hintStyle = { color: '#D5C4AE', fontFamily: 'Inter_400Regular' as const, fontSize: 10 };
const inputStyle = { color: '#E9E1D8', fontFamily: 'Inter_400Regular' as const, fontSize: 13 };

export function PublishDetailsFields({ control, errors }: PublishDetailsFieldsProps): React.JSX.Element {
  return (
    <View style={{ gap: 18 }}>
      <View style={{ gap: 7 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={labelStyle}>Project / Idea Title <Text style={{ color: '#FE581B' }}>*</Text></Text>
          <Controller control={control} name="title" render={({ field: { value } }) => (
            <Text style={hintStyle}>{value.length}/80</Text>
          )} />
        </View>
        <Controller control={control} name="title" render={({ field: { value, onChange, onBlur } }) => (
          <TextInput
            accessibilityLabel="Project or idea title"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            maxLength={80}
            placeholder="Give your idea a clear, descriptive name"
            placeholderTextColor="#9D8F7A"
            style={[inputStyle, { minHeight: 48, paddingHorizontal: 14, borderRadius: 12, backgroundColor: '#231F1A', borderWidth: 1, borderColor: errors.title ? '#FFB4AB' : 'rgba(157,143,122,0.2)' }]}
          />
        )} />
        {errors.title ? <Text style={{ color: '#FFB4AB', fontFamily: 'Inter_400Regular', fontSize: 10 }}>{errors.title.message}</Text> : <Text style={hintStyle}><T k="auto.d680c333d7">{"A concise, descriptive name for your intellectual property."}</T></Text>}
      </View>

      <View style={{ gap: 7 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={labelStyle}>Summary &amp; Abstract <Text style={{ color: '#FE581B' }}>*</Text></Text>
          <Controller control={control} name="description" render={({ field: { value } }) => (
            <Text style={[hintStyle, { fontFamily: 'monospace', color: value.length >= 20 ? '#FFBB39' : '#D5C4AE' }]}>{value.length}/400</Text>
          )} />
        </View>
        <Controller control={control} name="description" render={({ field: { value, onChange, onBlur } }) => (
          <TextInput
            accessibilityLabel="Summary and abstract"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            maxLength={400}
            multiline
            numberOfLines={4}
            placeholder="Describe your work, its purpose, and what makes it unique."
            placeholderTextColor="#9D8F7A"
            style={[inputStyle, { minHeight: 104, padding: 14, borderRadius: 12, backgroundColor: '#231F1A', borderWidth: 1, borderColor: errors.description ? '#FFB4AB' : 'rgba(157,143,122,0.2)', textAlignVertical: 'top', lineHeight: 19 }]}
          />
        )} />
        {errors.description ? <Text style={{ color: '#FFB4AB', fontFamily: 'Inter_400Regular', fontSize: 10 }}>{errors.description.message}</Text> : <Text style={hintStyle}><T k="auto.d6418d11b9">{"This summary is stored with the cryptographic record."}</T></Text>}
      </View>

      <View style={{ gap: 9 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={labelStyle}><T k="auto.a79822b2a7">{"Primary Category"}</T></Text>
          <Text style={hintStyle}><T k="auto.7ee045b7df">{"Select dominant domain"}</T></Text>
        </View>
        <Controller control={control} name="category" render={({ field: { value, onChange } }) => (
          <CategoryChips value={value} onChange={onChange} />
        )} />
        {errors.category ? <Text style={{ color: '#FFB4AB', fontFamily: 'Inter_400Regular', fontSize: 10 }}>{errors.category.message}</Text> : null}
      </View>

      <View style={{ gap: 9 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <Text style={labelStyle}><T k="auto.3876e82456">{"Vault Visibility"}</T></Text>
          <Text numberOfLines={1} style={{ color: '#FFBB39', fontFamily: 'Inter_600SemiBold', fontSize: 9, flexShrink: 1 }}><T k="auto.2524cf14f8">{"Signed Metadata"}</T></Text>
        </View>
        <Controller control={control} name="visibility" render={({ field: { value, onChange } }) => (
          <VisibilitySelector value={value ?? 'private'} onChange={onChange} />
        )} />
      </View>
    </View>
  );
}
