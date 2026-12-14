import { growthConsent } from '../../../shared/growth-context';

type Pixel = ((...args: unknown[]) => void) & { queue?: unknown[][]; callMethod?: (...args: unknown[]) => void; push?: Pixel; loaded?: boolean; version?: string };
type PixelWindow = Window & { fbq?: Pixel; _fbq?: Pixel };

const initialized = new Set<string>();

export function sendBrowserMeta(event: { name: 'PageView' | 'ViewContent'; pixelId: string; eventId: string }) {
  if (growthConsent(document.cookie) !== 'marketing' || !/^\d{5,24}$/.test(event.pixelId)) return;
  const page = window as PixelWindow;
  if (!page.fbq) {
    const queue: unknown[][] = [];
    const pixel: Pixel = (...args) => pixel.callMethod ? pixel.callMethod(...args) : queue.push(args);
    pixel.queue = queue;
    pixel.push = pixel;
    pixel.loaded = true;
    pixel.version = '2.0';
    page.fbq = page._fbq = pixel;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.append(script);
  }
  if (!initialized.has(event.pixelId)) {
    page.fbq('set', 'autoConfig', false, event.pixelId);
    page.fbq('init', event.pixelId);
    initialized.add(event.pixelId);
  }
  page.fbq('consent','grant');
  page.fbq('trackSingle', event.pixelId, event.name, {}, { eventID:event.eventId });
}
