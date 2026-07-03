"use strict";
Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "MailModule", {
    enumerable: true,
    get: function() {
        return MailModule;
    }
});
const _common = require("@nestjs/common");
const _mailer = require("@nestjs-modules/mailer");
const _mailservice = require("./mail.service");
function _ts_decorate(decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for(var i = decorators.length - 1; i >= 0; i--)if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
}
let MailModule = class MailModule {
};
MailModule = _ts_decorate([
    (0, _common.Global)(),
    (0, _common.Module)({
        imports: [
            _mailer.MailerModule.forRootAsync({
                useFactory: ()=>({
                        transport: {
                            host: process.env.SMTP_HOST ?? 'smtp.gmail.com',
                            port: parseInt(process.env.SMTP_PORT ?? '587', 10),
                            // false = STARTTLS on port 587 (correct for Gmail App Passwords)
                            secure: process.env.SMTP_SECURE === 'true',
                            auth: {
                                user: process.env.SMTP_USER,
                                pass: process.env.SMTP_PASS
                            }
                        },
                        defaults: {
                            from: `"DineAI" <${process.env.SMTP_FROM ?? process.env.SMTP_USER}>`
                        }
                    })
            })
        ],
        providers: [
            _mailservice.MailService
        ],
        exports: [
            _mailservice.MailService
        ]
    })
], MailModule);

//# sourceMappingURL=mail.module.js.map