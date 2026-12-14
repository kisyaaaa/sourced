import { useState } from 'react';
import { Linking, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

import { searchSuggestionsDocument } from '@/ui/components/searchSuggestionsDocument';

/**
 * Google's Search Suggestions, shown with every Google Search answer as Google's terms for
 * Grounding with Google Search require. Google's HTML is shown unchanged; a tapped suggestion opens
 * in the phone's browser.
 */
export function SearchSuggestions({ html }: { html: string }) {
  const [height, setHeight] = useState(64);
  return (
    <WebView
      originWhitelist={['*']}
      source={{ html: searchSuggestionsDocument(html) }}
      style={[styles.frame, { height }]}
      scrollEnabled={false}
      onMessage={(e) => {
        const h = Number(e.nativeEvent.data);
        if (h > 0) setHeight(Math.min(Math.ceil(h), 320));
      }}
      onShouldStartLoadWithRequest={(request) => {
        if (/^https?:/i.test(request.url)) {
          Linking.openURL(request.url).catch(() => undefined);
          return false;
        }
        return true;
      }}
      accessibilityLabel="Google Search suggestions"
    />
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', backgroundColor: 'transparent' },
});
