import { useEffect } from 'react';

export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | crochet.designer` : 'crochet.designer | Handmade crochet clothing';
  }, [title]);
}
