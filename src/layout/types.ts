export type LayoutDirection = 'row' | 'column';

export type LayoutJustification = 'start' | 'center' | 'end' | 'space-between' | 'space-around';
export type LayoutAlignment = 'start' | 'center' | 'end' | 'stretch';

export type LayoutItem = {
  id: string;
  width: number | null;
  height: number | null;

  grow: number;
  shrink: number;

  alignSelf?: LayoutAlignment | 'auto';
};

export type LayoutContainer = {
  width: number;
  height: number;
  direction: LayoutDirection;
  justifyContent: LayoutJustification;
  alignItems: LayoutAlignment;
  children: Array<LayoutItem>;
}

export type LayoutRectangle = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type SizedItem = {
  item: LayoutItem;
  rect: LayoutRectangle;
  basis: number;
  locked: boolean;
}

export type AxisMap = {
  isRow: boolean;
  getMain: (rect: LayoutRectangle) => number;
  getCross: (rect: LayoutRectangle) => number;
  setMain: (rect: LayoutRectangle, val: number) => void;
  setCross: (rect: LayoutRectangle, val: number) => void;
  mainSize: (rect: LayoutRectangle) => number;
  crossSize: (rect: LayoutRectangle) => number;
  setMainSize: (rect: LayoutRectangle, val: number) => void;
  setCrossSize: (rect: LayoutRectangle, val: number) => void;
  containerMainSize: number;
  containerCrossSize: number;
}
