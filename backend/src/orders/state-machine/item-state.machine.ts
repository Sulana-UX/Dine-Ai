import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ItemStatus } from '@prisma/client';

// Valid forward transitions in the order lifecycle
const TRANSITIONS = new Map<ItemStatus, ItemStatus[]>([
  [ItemStatus.PENDING, [ItemStatus.COOKING, ItemStatus.READY, ItemStatus.QUEUED]],
  [ItemStatus.QUEUED, [ItemStatus.COOKING, ItemStatus.READY]],
  [ItemStatus.COOKING, [ItemStatus.READY]],
  [ItemStatus.READY, [ItemStatus.SERVED]],
  [ItemStatus.SERVED, []],
]);

// Timestamp field to write when entering each status
const TIMESTAMP_FIELD: Partial<Record<ItemStatus, string>> = {
  [ItemStatus.QUEUED]: 'acceptedAt',
  [ItemStatus.COOKING]: 'cookingAt',
  [ItemStatus.READY]: 'completedAt',
  [ItemStatus.SERVED]: 'servedAt',
};

export function assertTransition(from: ItemStatus, to: ItemStatus): void {
  if (from === to) return;

  const allowed = TRANSITIONS.get(from) ?? [];
  if (allowed.includes(to)) return;

  // Allow any forward lifecycle transition
  const sequence: ItemStatus[] = [
    ItemStatus.PENDING,
    ItemStatus.QUEUED,
    ItemStatus.COOKING,
    ItemStatus.READY,
    ItemStatus.SERVED,
  ];
  const fromIdx = sequence.indexOf(from);
  const toIdx = sequence.indexOf(to);
  if (fromIdx !== -1 && toIdx !== -1 && toIdx > fromIdx) {
    return;
  }

  throw new BadRequestException(
    `Cannot transition ${from} → ${to}. Allowed next: [${allowed.join(', ') || 'none'}]`,
  );
}

// Throws KITCHEN_IN_PROGRESS if any item is past PENDING — order is no longer cancellable
export function assertCancellable(items: { status: ItemStatus }[]): void {
  const blocked = items.find((i) => i.status !== ItemStatus.PENDING);
  if (blocked) {
    throw new ForbiddenException({
      code: 'KITCHEN_IN_PROGRESS',
      message:
        'Kitchen is already preparing this order. Cancellation is no longer possible.',
    });
  }
}

// Throws ITEM_IN_PROGRESS if this specific item is past PENDING
export function assertItemCancellable(status: ItemStatus): void {
  if (status !== ItemStatus.PENDING) {
    throw new ForbiddenException({
      code: 'ITEM_IN_PROGRESS',
      message:
        'The kitchen has already picked up this item. It can no longer be cancelled.',
    });
  }
}

export function getTimestampField(to: ItemStatus): string | null {
  return TIMESTAMP_FIELD[to] ?? null;
}
