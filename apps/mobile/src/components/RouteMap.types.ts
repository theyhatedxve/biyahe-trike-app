import type { FareEstimate, Point } from '@biyahe/shared';

export type RouteMapProps = {
  pickup?: Point;
  dropoff?: Point;
  center?: { lat: number; lng: number };
  geometry?: FareEstimate['geometry'];
  driverPath?: number[][];
  animateRoute?: boolean;
  onPick: (point: Point) => void;
};

export const mapStyle =
  process.env.EXPO_PUBLIC_MAP_STYLE || 'https://tiles.openfreemap.org/styles/positron';
