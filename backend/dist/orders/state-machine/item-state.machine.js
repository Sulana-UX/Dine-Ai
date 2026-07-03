"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
function _export(target, all) {
    for(var name in all)Object.defineProperty(target, name, {
        enumerable: true,
        get: Object.getOwnPropertyDescriptor(all, name).get
    });
}
_export(exports, {
    get assertCancellable () {
        return assertCancellable;
    },
    get assertItemCancellable () {
        return assertItemCancellable;
    },
    get assertTransition () {
        return assertTransition;
    },
    get getTimestampField () {
        return getTimestampField;
    }
});
const _common = require("@nestjs/common");
const _client = require("@prisma/client");
// Valid forward transitions in the order lifecycle
const TRANSITIONS = new Map([
    [
        _client.ItemStatus.PENDING,
        [
            _client.ItemStatus.QUEUED
        ]
    ],
    [
        _client.ItemStatus.QUEUED,
        [
            _client.ItemStatus.COOKING
        ]
    ],
    [
        _client.ItemStatus.COOKING,
        [
            _client.ItemStatus.READY
        ]
    ],
    [
        _client.ItemStatus.READY,
        [
            _client.ItemStatus.SERVED
        ]
    ],
    [
        _client.ItemStatus.SERVED,
        []
    ]
]);
// Timestamp field to write when entering each status
const TIMESTAMP_FIELD = {
    [_client.ItemStatus.QUEUED]: 'acceptedAt',
    [_client.ItemStatus.COOKING]: 'cookingAt',
    [_client.ItemStatus.READY]: 'completedAt',
    [_client.ItemStatus.SERVED]: 'servedAt'
};
function assertTransition(from, to) {
    const allowed = TRANSITIONS.get(from) ?? [];
    if (!allowed.includes(to)) {
        throw new _common.BadRequestException(`Cannot transition ${from} → ${to}. Allowed next: [${allowed.join(', ') || 'none'}]`);
    }
}
function assertCancellable(items) {
    const blocked = items.find((i)=>i.status !== _client.ItemStatus.PENDING);
    if (blocked) {
        throw new _common.ForbiddenException({
            code: 'KITCHEN_IN_PROGRESS',
            message: 'Kitchen is already preparing this order. Cancellation is no longer possible.'
        });
    }
}
function assertItemCancellable(status) {
    if (status !== _client.ItemStatus.PENDING) {
        throw new _common.ForbiddenException({
            code: 'ITEM_IN_PROGRESS',
            message: 'The kitchen has already picked up this item. It can no longer be cancelled.'
        });
    }
}
function getTimestampField(to) {
    return TIMESTAMP_FIELD[to] ?? null;
}

//# sourceMappingURL=item-state.machine.js.map