"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
const _core = require("@nestjs/core");
const _common = require("@nestjs/common");
const _platformsocketio = require("@nestjs/platform-socket.io");
const _appmodule = require("./app.module");
async function bootstrap() {
    const app = await _core.NestFactory.create(_appmodule.AppModule);
    // Required so socket.io-client (Engine.io protocol, EIO=4) connects correctly.
    // Without this NestJS uses the raw `ws` adapter which speaks a different protocol.
    app.useWebSocketAdapter(new _platformsocketio.IoAdapter(app));
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new _common.ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true
    }));
    const allowedOrigins = (process.env.FRONTEND_URL ?? 'http://localhost:3000').split(',').map((s)=>s.trim());
    app.enableCors({
        origin: allowedOrigins,
        credentials: true
    });
    await app.listen(process.env.PORT ?? 3001);
}
bootstrap();

//# sourceMappingURL=main.js.map