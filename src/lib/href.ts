import { type Href } from 'expo-router';

/** Soften strict typedRoutes until expo regenerates route types for new screens. */
export function href(path: string): Href {
  return path as Href;
}
