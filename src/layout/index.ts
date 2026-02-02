import type {
  AxisMap,
  LayoutAlignment,
  LayoutContainer,
  LayoutItem,
  LayoutJustification,
  LayoutRectangle,
  SizedItem
} from './types';
import { buildAxisMap } from './axis';

/**
 * Resolves the base size of an item along the main axis.
 * If the item has a declared size, that size is used.
 * If not, a default size of 0 is returned.
 */
function resolveBaseSize(item: LayoutItem, axis: AxisMap): number {
  const declaredValue = axis.isRow ? item.width : item.height;
  return declaredValue ?? 0;
}

/**
 * Resolves the cross size of an item based on its alignment
 * and declared size.
 */
function resolveCrossSize(item: LayoutItem, axis: AxisMap): number {
  const declaredValue = axis.isRow ? item.height : item.width;
  return declaredValue ?? 0;
}

/**
 * Layouts a single line of items within a container using a flexbox-like algorithm.
 * It calculates the position and size of each item based on the container's properties
 * and the items' flex properties (grow, shrink, alignSelf).
 */
function layoutLine(
  items: Array<LayoutItem>,
  axis: AxisMap
): Array<LayoutRectangle> {
  // Step 1: Look up the base values for each item
  const sizedItems: Array<SizedItem> = items.map((item) => {
    const basis = resolveBaseSize(item, axis);
    return {
      item,
      rect: {
        id: item.id,
        x: 0,
        y: 0,
        width: 0,
        height: 0
      },
      basis,
      locked: false
    };
  });

  // Step 2: Determine the used and free space
  let usedSpace = sizedItems.reduce((sum, s) => sum + s.basis, 0);
  let freeSpace = axis.containerMainSize - usedSpace;
  const canGrow = freeSpace > 0;

  // Lock items that can’t grow or shrink under the
  // current conditions of the layout
  sizedItems.forEach((s) => {
    if (canGrow && s.item.grow === 0) s.locked = true;
    if (!canGrow && s.item.shrink === 0) s.locked = true;
  });

  // Step 3: Distribute free space
  const lockedSpace = sizedItems
    .filter((s) => s.locked)
    .reduce((sum, s) => sum + s.basis, 0);
  let remainingFreeSpace = axis.containerMainSize - lockedSpace;

  const unlockedItems = sizedItems.filter((s) => !s.locked);
  const unlockedBasisSum = unlockedItems.reduce((sum, s) => sum + s.basis, 0);
  let distributedSpace = remainingFreeSpace - unlockedBasisSum;

  if (canGrow) {
    const totalGrow = unlockedItems.reduce((sum, s) => sum + s.item.grow, 0);
    unlockedItems.forEach((s) => {
      const share =
        totalGrow > 0 ? (s.item.grow / totalGrow) * distributedSpace : 0;
      axis.setMainSize(s.rect, s.basis + share);
    });
  } else {
    // Shrink: weighted by flexShrink * flexBasis (the spec uses this product)
    const totalShrinkWeight = unlockedItems.reduce(
      (sum, s) => sum + s.item.shrink * s.basis,
      0
    );
    unlockedItems.forEach((s) => {
      const weight = s.item.shrink * s.basis;
      const share =
        totalShrinkWeight > 0
          ? (weight / totalShrinkWeight) * distributedSpace
          : 0;
      axis.setMainSize(s.rect, s.basis + share);
    });
  }

  // Locked items just get their basis size
  sizedItems
    .filter((s) => s.locked)
    .forEach((s) => {
      axis.setMainSize(s.rect, s.basis);
    });

  // Step 4: Resolve cross axis size before alignment
  sizedItems.forEach((s) => {
    const declared = resolveCrossSize(s.item, axis);
    axis.setCrossSize(s.rect, declared);
  });

  // Step 5: Position items along the main axis before justification
  let mainPos = 0;
  sizedItems.forEach((s) => {
    axis.setMain(s.rect, mainPos);
    mainPos += axis.mainSize(s.rect);
  });

  return sizedItems.map((s) => s.rect);
}

/**
 * Applies justification along the main axis to position items
 * within the container.
 */
function applyJustification(
  rects: Array<LayoutRectangle>,
  axis: AxisMap,
  justification: LayoutJustification
) {
  if (rects.length === 0) return;

  const totalUsed = rects.reduce((sum, r) => sum + axis.mainSize(r), 0);
  const free = axis.containerMainSize - totalUsed;
  if (free <= 0) return;

  let startOffset = 0;
  let gap = 0;

  switch (justification) {
    case 'start':
      startOffset = 0;
      break;
    case 'end':
      startOffset = free;
      break;
    case 'center':
      startOffset = free / 2;
      break;
    case 'space-between':
      gap = rects.length > 1 ? free / (rects.length - 1) : 0;
      break;
    case 'space-around':
      gap = free / rects.length;
      startOffset = gap / 2;
      gap = gap;
      break;
  }

  let pos = startOffset;
  rects.forEach((r, i) => {
    axis.setMain(r, pos);
    pos += axis.mainSize(r) + (i < rects.length - 1 ? gap : 0);
  });
}

/**
 * Applies alignment along the cross axis to position items
 * within the container.
 */
function applyAlignment(
  rects: Array<LayoutRectangle>,
  axis: AxisMap,
  alignment: LayoutAlignment,
  crossSize: number
) {
  rects.forEach((r) => {
    const itemCross = axis.crossSize(r);
    switch (alignment) {
      case 'stretch':
        axis.setCrossSize(r, crossSize);
        break;
      case 'start':
        axis.setCross(r, 0);
        break;
      case 'end':
        axis.setCross(r, crossSize - itemCross);
        break;
      case 'center':
        axis.setCross(r, (crossSize - itemCross) / 2);
        break;
    }
  });
}

/**
 * Layouts a container and its children using a flexbox-like algorithm.
 * It calculates the position and size of each child item based on the
 * container's properties and the items' flex properties.
 */
export function solveLayoutForContainer(
  container: LayoutContainer
): Array<LayoutRectangle> {
  const axis = buildAxisMap(container);
  const allRects: Array<LayoutRectangle> = [];

  const rects = layoutLine(container.children, axis);
  applyJustification(rects, axis, container.justifyContent);
  applyAlignment(rects, axis, container.alignItems, axis.containerCrossSize);
  allRects.push(...rects);

  return allRects;
}
