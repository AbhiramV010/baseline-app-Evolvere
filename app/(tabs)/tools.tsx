import { router } from 'expo-router';
import { Body, List, ListRow, Screen, Title } from '../../src/components/ui';
import { ROUTES } from '../../src/config/routes';

export default function Tools() {
  return (
    <Screen edges={['top']}>
      <Title>Tools</Title>
      <Body muted>Small things you can do right now.</Body>
      <List>
        {ROUTES.map((r) => (
          <ListRow key={r.id} title={r.title} supporting={r.description} onPress={() => router.push(r.screen)} />
        ))}
      </List>
    </Screen>
  );
}
