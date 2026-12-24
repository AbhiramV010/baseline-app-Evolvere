import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking } from 'react-native';
import { ToolScreen } from '../src/components/ToolScreen';
import { List, ListRow } from '../src/components/ui';
import { loadResources } from '../src/lib/data';
import type { Resource } from '../src/lib/types';
import { colors } from '../src/theme';

export default function Resources() {
  const [resources, setResources] = useState<Resource[] | null>(null);
  useEffect(() => {
    loadResources().then(setResources); // falls back to the bundled list, so it never rejects
  }, []);

  return (
    <ToolScreen title="Resources" intro="People and places that can help. These open in your browser.">
      {resources ? (
        <List>
          {resources.map((r) => (
            <ListRow
              key={r.id}
              title={r.title}
              supporting={r.url.replace(/^https?:\/\//, '')}
              icon="open"
              onPress={() => Linking.openURL(r.url).catch(() => {})}
            />
          ))}
        </List>
      ) : (
        <ActivityIndicator color={colors.primary} />
      )}
    </ToolScreen>
  );
}
