
export enum ExperienceMode {
  TREE = 'TREE',
  SCATTER = 'SCATTER',
  FOCUS = 'FOCUS'
}

export interface HandData {
  isOpen: boolean;
  isFist: boolean;
  isPinching: boolean;
  palmX: number;
  palmY: number;
}

export interface State {
  mode: ExperienceMode;
  hand: HandData;
  uiHidden: boolean;
  focusIndex: number | null;
}
