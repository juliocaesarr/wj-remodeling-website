
(() => {
  const anchor = document.getElementById('leave-review');
  if (!anchor || document.getElementById('google-review-panel')) return;
  anchor.insertAdjacentHTML('beforebegin', "<div id=\"google-review-panel\" style=\"border:1px solid var(--line);padding:18px;border-radius:14px;margin:0 0 18px;background:#fff\" aria-label=\"Google Maps customer reviews\">\n  <div style=\"display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:9px;margin-bottom:10px\">\n    <strong>Google Maps customer reviews</strong><span translate=\"no\" style=\"font-size:14px;font-weight:500;white-space:nowrap;color:#5f6368\">Google Maps</span>\n  </div>\n  <p id=\"google-review-status\" role=\"status\" aria-live=\"polite\" style=\"margin:0;color:var(--muted)\">Reviews load when this section is viewed.</p>\n  <div id=\"google-review-score\" style=\"font-weight:700;margin:0 0 12px\" hidden></div>\n  <div id=\"google-review-list\" class=\"reviews-grid\" hidden></div>\n  <div id=\"google-review-attributions\" style=\"font-size:12px;margin-top:10px\"></div>\n  <small style=\"display:block;margin-top:12px;color:var(--muted)\">Reviews provided by Google Maps. When this section loads, your browser connects to Google Maps to retrieve public reviews. Use of this feature is subject to <a href=\"https://policies.google.com/terms\" target=\"_blank\" rel=\"noopener noreferrer\" style=\"text-decoration:underline\">Google's Terms of Service</a> and <a href=\"https://policies.google.com/privacy\" target=\"_blank\" rel=\"noopener noreferrer\" style=\"text-decoration:underline\">Google's Privacy Policy</a>.</small>\n</div>\n");
  const panel = document.getElementById('google-review-panel');
  if (!panel) return;
  const status = document.getElementById('google-review-status');
  const list = document.getElementById('google-review-list');
  const score = document.getElementById('google-review-score');
  const attributions = document.getElementById('google-review-attributions');
  let started = false;
  function el(tag, text, style) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (style) node.style.cssText = style;
    return node;
  }
  function safeUrl(url) {
    try { const parsed = new URL(url); return parsed.protocol === 'https:' ? parsed.href : null; }
    catch { return null; }
  }
  function link(text, url) {
    const node = el('a', text, 'text-decoration:underline');
    node.href = url; node.target = '_blank'; node.rel = 'noopener noreferrer';
    return node;
  }
  function stars(rating) {
    const value = Number(rating);
    if (!Number.isFinite(value) || value < 0 || value > 5) return '';
    return '★'.repeat(Math.round(value)) + '☆'.repeat(5-Math.round(value)) + ' ' + value.toFixed(1) + '/5';
  }
  function showPlace(place) {
    if (place.rating != null && place.userRatingCount != null) {
      score.textContent = stars(place.rating) + ' · ' + place.userRatingCount + ' Google rating' + (place.userRatingCount === 1 ? '' : 's');
      score.style.color = '#72510a'; score.hidden = false;
    }
    const reviews = Array.isArray(place.reviews) ? place.reviews.slice(0,5) : [];
    for (const review of reviews) {
      const author = review.authorAttribution;
      if (!author?.displayName) continue;
      const card = el('article', undefined, 'border:1px solid var(--line);border-radius:14px;padding:18px;min-width:0;overflow-wrap:anywhere');
      const head = el('div', undefined, 'display:flex;align-items:center;gap:10px;margin-bottom:8px');
      const portrait = safeUrl(author.photoURI);
      if (portrait) { const photo = el('img'); photo.src = portrait; photo.alt = ''; photo.loading = 'lazy'; photo.style.cssText = 'width:36px;height:36px;border-radius:50%;object-fit:cover'; head.append(photo); }
      const name = el('strong'); const profile = safeUrl(author.uri);
      if (profile) name.append(link(author.displayName, profile)); else name.textContent = author.displayName;
      head.append(name); card.append(head);
      const rating = stars(review.rating);
      if (rating) card.append(el('p', rating, 'color:#72510a;font-weight:700;margin:0 0 7px'));
      if (review.relativePublishTimeDescription) card.append(el('p', review.relativePublishTimeDescription, 'font-size:13px;color:var(--muted);margin:0 0 10px'));
      const text = typeof review.text === 'string' ? review.text : '';
      if (text) card.append(el('p', text, 'color:var(--text);white-space:pre-wrap;margin:0 0 10px;line-height:1.5'));
      const reviewUrl = safeUrl(review.googleMapsURI);
      if (reviewUrl) card.append(link('Read on Google Maps', reviewUrl));
      list.append(card);
    }
    for (const attribution of (place.attributions || [])) {
      const name = typeof attribution === 'string' ? attribution : attribution.provider;
      if (!name) continue;
      const url = safeUrl(attribution.providerURI);
      const item = el('div'); item.append(url ? link(name,url) : document.createTextNode(name)); attributions.append(item);
    }
    if (list.childElementCount) { status.hidden = true; list.hidden = false; }
    else status.textContent = 'No Google reviews are available to display yet. You can visit our Google profile or leave your own review below.';
    panel.dataset.reviewState = 'loaded';
  }
  async function init() {
    if (started) return; started = true;
    status.textContent = 'Loading Google reviews…';
    try {
      const response = await fetch('/api/review-config', { cache:'no-store', credentials:'same-origin' });
      if (!response.ok) throw new Error('Review configuration unavailable');
      const { key } = await response.json();
      if (!key) throw new Error('Missing Maps configuration');
      await new Promise((resolve,reject) => {
        let finished = false;
        const finish = (fn, value) => { if (finished) return; finished=true; clearTimeout(timer); delete window.wjGoogleReviewsReady; fn(value); };
        const timer = setTimeout(() => finish(reject,new Error('Maps loading timed out')),15000);
        window.wjGoogleReviewsReady = () => finish(resolve);
        window.gm_authFailure = () => finish(reject,new Error('Google Maps authentication failed'));
        const script = document.createElement('script');
        script.async = true;
        const url = new URL('https://maps.googleapis.com/maps/api/js');
        url.search = new URLSearchParams({key, v:'weekly', loading:'async', callback:'wjGoogleReviewsReady', language:'en'}).toString();
        script.src = url.href;
        script.onerror = () => finish(reject,new Error('Maps script unavailable'));
        document.head.append(script);
      });
      const { Place } = await google.maps.importLibrary('places');
      const place = new Place({id:'ChIJSWVxI8g1W2kRx3dnrV8KBaM'});
      await place.fetchFields({fields:['rating','userRatingCount','reviews']});
      showPlace(place);
    } catch (error) {
      status.textContent = 'Google reviews are temporarily unavailable here. Please use the links below to read or leave a review on Google.';
      panel.dataset.reviewState = 'unavailable';
      console.warn('WJ Google reviews unavailable:', error?.message || 'Unknown error');
    }
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry=>entry.isIntersecting)) { observer.disconnect(); init(); }
    });
    observer.observe(panel);
  } else init();
})();
