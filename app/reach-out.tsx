import { useState } from 'react';
import { Linking } from 'react-native';
import { ToolScreen } from '../src/components/ToolScreen';
import { Button, Field, Notice } from '../src/components/ui';
import { smsLink } from '../src/lib/tools';

const STARTER = "Hey, I've had a lot on my mind lately. Do you have time to talk today?";

export default function ReachOut() {
  const [message, setMessage] = useState(STARTER);
  const [failed, setFailed] = useState(false);

  async function openMessages() {
    setFailed(false);
    try {
      await Linking.openURL(smsLink(message.trim()));
    } catch {
      setFailed(true);
    }
  }

  return (
    <ToolScreen title="Reach out" intro="Change this however you like. Your messages app opens next, where you pick who gets it. Nothing sends by itself.">
      <Field label="Your message" value={message} onChangeText={setMessage} multiline maxLength={500} style={{ minHeight: 120, textAlignVertical: 'top' }} />
      {failed && <Notice>Couldn't open a messages app on this device.</Notice>}
      <Button title="Open messages" onPress={openMessages} disabled={!message.trim()} />
    </ToolScreen>
  );
}
