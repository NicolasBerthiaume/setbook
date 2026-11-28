import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useColors } from '@/lib/theme';
import { H1 } from './ui';

/** A tab screen: big title, optional action on the right, scrolling content. */
export function TabScreen({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const c = useColors();
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
          <H1>{title}</H1>
          {action}
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
