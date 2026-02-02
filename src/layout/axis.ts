import type { LayoutContainer, AxisMap } from './types';

export function buildAxisMap(container: LayoutContainer): AxisMap {
  const isRow = container.direction === 'row';

  return {
    isRow,
    getMain: (r) => isRow ? r.x : r.y,
    getCross: (r) => isRow ? r.y : r.x,
    setMain: (r, v) => { if (isRow) r.x = v; else r.y = v; },
    setCross: (r, v) => { if (isRow) r.y = v; else r.x = v; },
    mainSize: (r) => isRow ? r.width : r.height,
    crossSize: (r) => isRow ? r.height : r.width,
    setMainSize: (r, v) => { if (isRow) r.width = v; else r.height = v; },
    setCrossSize: (r, v) => { if (isRow) r.height = v; else r.width = v; },
    containerMainSize: isRow ? container.width : container.height,
    containerCrossSize: isRow ? container.height : container.width,
  };
}
