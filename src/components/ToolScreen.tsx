import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Body, CloseBar, Screen, Title } from './ui';

/** Closes a full-screen page, also when it was opened directly with nothing behind it. */
export const closeScreen = () => (router.canGoBack() ? router.back() : router.replace('/today'));

export function ToolScreen({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <Screen top={<CloseBar onClose={closeScreen} />}>
      <Title>{title}</Title>
      <Body muted>{intro}</Body>
      {children}
    </Screen>
  );
}
