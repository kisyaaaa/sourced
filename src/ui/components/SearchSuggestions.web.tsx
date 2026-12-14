import { searchSuggestionsDocument } from '@/ui/components/searchSuggestionsDocument';

/** Web build (development): Google's Search Suggestions in a sandboxed frame; links open a new tab. */
export function SearchSuggestions({ html }: { html: string }) {
  return (
    <iframe
      title="Google Search suggestions"
      srcDoc={searchSuggestionsDocument(html)}
      sandbox="allow-popups allow-popups-to-escape-sandbox"
      style={{ border: 0, width: '100%', height: 88, background: 'transparent' }}
    />
  );
}
