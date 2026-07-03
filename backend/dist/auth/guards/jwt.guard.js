"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "JwtGuard", {
    enumerable: true,
    get: function() {
        return JwtGuard;
    }
});
const _common = require("@nestjs/common");
const _jwt = require("@nestjs/jwt");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
function _ts_metadata(k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
}
let JwtGuard = class JwtGuard {
    canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const token = this.extractToken(request);
        if (!token) throw new _common.UnauthorizedException('No token provided.');
        try {
            const payload = this.jwtService.verify(token);
            // Attach decoded payload to request for use in controllers/services
            request.user = payload;
            return true;
        } catch  {
            throw new _common.UnauthorizedException('Token is invalid or expired.');
        }
    }
    extractToken(request) {
        const auth = request.headers['authorization'];
        if (auth?.startsWith('Bearer ')) return auth.slice(7);
        // Fallback: read dineai_token from the Cookie header (sent automatically by the browser)
        const cookieHeader = request.headers['cookie'];
        if (cookieHeader) {
            const match = cookieHeader.match(/(?:^|;\s*)dineai_token=([^;]+)/);
            if (match) return decodeURIComponent(match[1]);
        }
        return null;
    }
    constructor(jwtService){
        this.jwtService = jwtService;
    }
};
JwtGuard = _ts_decorate([
    (0, _common.Injectable)(),
    _ts_metadata("design:type", Function),
    _ts_metadata("design:paramtypes", [
        typeof _jwt.JwtService === "undefined" ? Object : _jwt.JwtService
    ])
], JwtGuard);

//# sourceMappingURL=jwt.guard.js.map