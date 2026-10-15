export interface OpmlFeed {
  title: string;
  xmlUrl: string;
  htmlUrl?: string;
  category?: string;
}

export function parseOpml(xmlText: string): OpmlFeed[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'text/xml');
  const feeds: OpmlFeed[] = [];

  const outlines = doc.getElementsByTagName
    ? Array.from(doc.getElementsByTagName('outline'))
    : Array.from(doc.querySelectorAll('outline'));
  outlines.forEach((outline) => {
    const xmlUrl = outline.getAttribute('xmlUrl') || outline.getAttribute('xmlurl');
    if (xmlUrl) {
      const title =
        outline.getAttribute('text') ||
        outline.getAttribute('title') ||
        outline.getAttribute('description') ||
        new URL(xmlUrl).hostname;
      const htmlUrl = outline.getAttribute('htmlUrl') || outline.getAttribute('htmlurl') || undefined;
      
      // Check parent category if outline is nested
      const parent = outline.parentElement;
      const category =
        parent && parent.tagName.toLowerCase() === 'outline'
          ? parent.getAttribute('text') || parent.getAttribute('title') || undefined
          : undefined;

      feeds.push({
        title,
        xmlUrl,
        htmlUrl,
        category,
      });
    }
  });

  return feeds;
}
