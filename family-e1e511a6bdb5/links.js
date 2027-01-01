export const editions = {tilak:'14-15-Feb', haldi:'15-Feb-Full', wedding:'15-Feb-Evening'};

export function guestName(input) {
  const value = input.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, ' ').trim().replace(/\s+/g, ' ');
  // A phone can truncate a pasted name in the middle of a surrogate pair.
  return value.length <= 80 ? value.replace(/[\ud800-\udfff]/gu, '') : '';
}

export function guestLinks(kind, lang, input = '') {
  const base = 'https://paridhi-weds-pranjal.online/utsav-' + kind + '-pranjal/';
  const name = guestName(input);
  const suffix = name ? '?guest=' + encodeURIComponent(name).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16)) : '';
  return {
    base,
    invite: base + (lang === 'hi' ? '#hi' : name ? '#invite' : '') + suffix,
    reply: base + (lang === 'hi' ? '#reply-hi' : '#reply') + suffix,
  };
}
