export function parseUserAgent(ua?: string | null) {
  if (!ua) return { device_type: 'unknown', browser: 'unknown', os: 'unknown' };

  const device_type = /bot|crawl|spider|slurp|headless|lighthouse/i.test(ua)
    ? 'bot'
    : /iPad|Tablet|Android(?!.*Mobile)/i.test(ua)
    ? 'tablet'
    : /Mobi|iPhone|iPod|Android/i.test(ua)
    ? 'mobile'
    : 'desktop';

  // El orden importa: Edge y Opera también dicen "Chrome", y Chrome dice "Safari"
  const browser = /Edg\//.test(ua) ? 'Edge'
    : /OPR\/|Opera/.test(ua) ? 'Opera'
    : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
    : /Firefox\/|FxiOS/.test(ua) ? 'Firefox'
    : /Chrome\/|CriOS/.test(ua) ? 'Chrome'
    : /Safari\//.test(ua) ? 'Safari'
    : 'otro';

  const os = /Windows/.test(ua) ? 'Windows'
    : /Android/.test(ua) ? 'Android'
    : /iPhone|iPad|iPod/.test(ua) ? 'iOS'
    : /Mac OS X/.test(ua) ? 'macOS'
    : /CrOS/.test(ua) ? 'ChromeOS'
    : /Linux/.test(ua) ? 'Linux'
    : 'otro';

  return { device_type, browser, os };
}