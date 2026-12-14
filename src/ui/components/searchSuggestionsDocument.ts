/**
 * The page that shows Google's Search Suggestions: Google's own HTML (searchEntryPoint.renderedContent),
 * unchanged, in a blank page. A small script reports the height so the frame fits the chips.
 */
export function searchSuggestionsDocument(googleHtml: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><base target="_blank"><style>html,body{margin:0;padding:0;background:transparent}</style></head><body>${googleHtml}<script>(function(){function h(){var n=document.documentElement.scrollHeight;if(window.ReactNativeWebView){window.ReactNativeWebView.postMessage(String(n))}}window.addEventListener('load',h);setTimeout(h,300)})();</script></body></html>`;
}
