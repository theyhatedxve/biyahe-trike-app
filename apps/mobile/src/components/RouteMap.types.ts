import type { FareEstimate, Point } from '@biyahe/shared';

export type RouteMapProps = {
  pickup: Point;
  dropoff: Point;
  geometry?: FareEstimate['geometry'];
  driverPath?: number[][];
  onPick: (point: Point) => void;
};

export const mapStyle =
  process.env.EXPO_PUBLIC_MAP_STYLE || 'https://tiles.openfreemap.org/styles/positron';
