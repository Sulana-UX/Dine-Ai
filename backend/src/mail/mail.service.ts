import { Injectable, Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';

const SECTION_LABEL: Record<string, string> = {
  HOT: 'Hot Kitchen',
  COLD: 'Cold Kitchen',
  PASTRY: 'Pastry',
};

const ROLE_LABEL: Record<string, string> = {
  MANAGER: 'Manager',
  CHEF: 'Chef',
  WAITER: 'Waiter',
};

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly mailer: MailerService) {}

  async sendStaffWelcome(
    to: string,
    name: string,
    tempPassword: string,
    role: string,
    kitchenSection?: string | null,
  ): Promise<void> {
    const frontendUrl =
      process.env.FRONTEND_URL?.split(',')[0]?.trim().replace(/\/$/, '') ||
      'https://dine-ai-sandy.vercel.app';
    const loginUrl = `${frontendUrl}/login`;

    try {
      await this.mailer.sendMail({
        to,
        subject: 'Welcome to AURA Luxury Dining — Your Account Is Ready',
        html: this.buildHtml(
          name,
          to,
          tempPassword,
          loginUrl,
          role,
          kitchenSection,
        ),
      });
      this.logger.log(`Welcome email delivered to ${to}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`SMTP failure for ${to}: ${msg}`);
    }
  }

  async sendPasswordReset(
    to: string,
    name: string,
    resetUrl: string,
  ): Promise<void> {
    try {
      await this.mailer.sendMail({
        to,
        subject: 'Reset Your AURA Luxury Dining Password',
        html: this.buildResetHtml(name, to, resetUrl),
      });
      this.logger.log(`Password reset email delivered to ${to}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`SMTP failure for ${to}: ${msg}`);
    }
  }

  private buildResetHtml(name: string, to: string, resetUrl: string): string {
    const logoUrl =
      process.env.AURA_LOGO_URL ??
      'https://res.cloudinary.com/dr1sdqxoj/image/upload/v1781635859/Gemini_Generated_Image_zbm5eizbm5eizbm5-removebg-preview_o2waxu.png';

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>Reset Your Password</title>
</head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;-webkit-text-size-adjust:100%;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;">
    <tr>
      <td align="center" style="padding:48px 16px 64px;">
        <table role="presentation" width="580" cellpadding="0" cellspacing="0"
               style="max-width:580px;width:100%;background:#111008;border-radius:20px;overflow:hidden;border:1px solid #2a2010;box-shadow:0 0 60px rgba(201,168,76,0.08);">
          <tr>
            <td style="height:3px;background:linear-gradient(90deg,#8a6a20 0%,#C9A84C 35%,#e8c870 50%,#C9A84C 65%,#8a6a20 100%);"></td>
          </tr>
          <tr>
            <td style="background:#0d0d06;padding:36px 44px 32px;border-bottom:1px solid #1e1a08;">
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td style="vertical-align:middle;">
                    <img src="${logoUrl}" alt="AURA" width="60" height="60"
                         style="display:block;" />
                   </td>
                  <td style="padding-left:16px;vertical-align:middle;">
                    <div style="font-size:26px;font-weight:900;color:#C9A84C;letter-spacing:0.15em;line-height:1;">AURA</div>
                    <div style="font-size:10px;font-weight:600;color:#6a5a38;letter-spacing:0.32em;text-transform:uppercase;margin-top:3px;">Luxury Dining</div>
                  </td>
                  <td style="text-align:right;vertical-align:middle;">
                    <div style="font-size:9px;font-weight:700;color:#4a4030;letter-spacing:0.28em;text-transform:uppercase;">Staff Portal</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:44px 44px 40px;">
              <h1 style="font-size:28px;font-weight:900;color:#f5ead8;margin:0 0 6px;letter-spacing:-0.4px;">Hi, ${name}.</h1>
              <p style="font-size:14px;color:#6a5a38;line-height:1.75;margin:0 0 10px;">
                We received a request to reset your AURA staff account password. Click the button below to choose a new one.
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0;">
                <tr><td style="height:1px;background:linear-gradient(90deg,#C9A84C,transparent);"></td></tr>
              </table>
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
                <tr>
                  <td style="border-radius:12px;background:linear-gradient(135deg,#8a6a20 0%,#C9A84C 50%,#a07830 100%);box-shadow:0 4px 24px rgba(201,168,76,0.25);">
                    <a href="${resetUrl}"
                       style="display:inline-block;padding:15px 40px;font-size:13px;font-weight:800;color:#0a0800;text-decoration:none;letter-spacing:0.08em;white-space:nowrap;">
                      RESET PASSWORD &rarr;
                    </a>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
                     style="background:#100d00;border-radius:10px;border-left:3px solid #8a6a20;">
                <tr>
                  <td style="padding:14px 18px;">
                    <p style="font-size:12px;color:#8a7a5a;margin:0;line-height:1.7;">
                      <strong style="color:#C9A84C;">Security notice:</strong>&nbsp; This link expires in 30 minutes and can only be used once.
                      If you did not request a password reset, you can safely ignore this email.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background:#0d0d06;border-top:1px solid #1e1a08;padding:22px 44px;">
              <div style="width:32px;height:2px;background:linear-gradient(90deg,#C9A84C,transparent);margin-bottom:12px;"></div>
              <p style="font-size:11px;color:#4a4030;margin:0;line-height:1.9;">
                <strong style="color:#6a5a38;">AURA Luxury Dining</strong><br />
                This email was sent to <a href="mailto:${to}" style="color:#8a6a20;text-decoration:none;">${to}</a><br />
                If you did not expect this message, contact your manager immediately.
              </p>
            </td>
          </tr>
          <tr>
            <td style="height:3px;background:linear-gradient(90deg,transparent,#C9A84C 50%,transparent);"></td>
          </tr>
        </table>
        <p style="font-size:10px;color:#2a2010;text-align:center;margin:20px 0 0;letter-spacing:0.12em;">&copy; 2026 AURA LUXURY DINING &middot; ALL RIGHTS RESERVED</p>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  private buildHtml(
    name: string,
    email: string,
    password: string,
    loginUrl: string,
    role: string,
    kitchenSection?: string | null,
  ): string {
    const logoUrl =
      process.env.AURA_LOGO_URL ??
      'https://res.cloudinary.com/dr1sdqxoj/image/upload/v1781635859/Gemini_Generated_Image_zbm5eizbm5eizbm5-removebg-preview_o2waxu.png';
    const roleLabel = ROLE_LABEL[role] ?? role;
    const sectionLabel = kitchenSection
      ? (SECTION_LABEL[kitchenSection] ?? kitchenSection)
      : null;

    const roleRow = `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:14px;">
        <tr>
          <td width="108" style="font-size:11px;font-weight:700;color:#8a7a5a;text-transform:uppercase;letter-spacing:0.12em;padding-top:2px;">Role</td>
          <td>
            <span style="display:inline-block;background:#1a1400;border:1px solid #C9A84C;border-radius:6px;padding:3px 12px;font-size:12px;font-weight:700;color:#C9A84C;letter-spacing:0.08em;">${roleLabel}</span>
            ${sectionLabel ? `<span style="display:inline-block;margin-left:6px;background:#0f0f0f;border:1px solid #4a4030;border-radius:6px;padding:3px 12px;font-size:12px;font-weight:600;color:#a08050;letter-spacing:0.08em;">${sectionLabel}</span>` : ''}
          </td>
        </tr>
      </table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:14px;">
        <tr><td style="height:1px;background:#2a2010;"></td></tr>
      </table>`;

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>Welcome to AURA Luxury Dining</title>
</head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;-webkit-text-size-adjust:100%;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;">
    <tr>
      <td align="center" style="padding:48px 16px 64px;">
        <table role="presentation" width="580" cellpadding="0" cellspacing="0"
               style="max-width:580px;width:100%;background:#111008;border-radius:20px;overflow:hidden;border:1px solid #2a2010;box-shadow:0 0 60px rgba(201,168,76,0.08);">
          <tr>
            <td style="height:3px;background:linear-gradient(90deg,#8a6a20 0%,#C9A84C 35%,#e8c870 50%,#C9A84C 65%,#8a6a20 100%);"></td>
          </tr>
          <tr>
            <td style="background:#0d0d06;padding:36px 44px 32px;border-bottom:1px solid #1e1a08;">
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td style="vertical-align:middle;">
                    <img src="${logoUrl}" alt="AURA" width="60" height="60"
                         style="display:block;" />
                   </td>
                  <td style="padding-left:16px;vertical-align:middle;">
                    <div style="font-size:26px;font-weight:900;color:#C9A84C;letter-spacing:0.15em;line-height:1;">AURA</div>
                    <div style="font-size:10px;font-weight:600;color:#6a5a38;letter-spacing:0.32em;text-transform:uppercase;margin-top:3px;">Luxury Dining</div>
                  </td>
                  <td style="text-align:right;vertical-align:middle;">
                    <div style="font-size:9px;font-weight:700;color:#4a4030;letter-spacing:0.28em;text-transform:uppercase;">Staff Portal</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:44px 44px 40px;">
              <h1 style="font-size:28px;font-weight:900;color:#f5ead8;margin:0 0 6px;letter-spacing:-0.4px;">Welcome, ${name}.</h1>
              <p style="font-size:14px;color:#6a5a38;line-height:1.75;margin:0 0 10px;">
                Your AURA staff account has been created. You may now access the management portal using the credentials below.
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0;">
                <tr><td style="height:1px;background:linear-gradient(90deg,#C9A84C,transparent);"></td></tr>
              </table>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
                     style="background:#0a0a00;border-radius:14px;border:1px solid #2a2010;margin-bottom:24px;">
                <tr>
                  <td style="padding:28px 30px;">
                    <p style="font-size:9px;font-weight:800;color:#4a4030;letter-spacing:0.28em;text-transform:uppercase;margin:0 0 20px;">Login Credentials</p>
                    ${roleRow}
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:14px;">
                      <tr>
                        <td width="108" style="font-size:11px;font-weight:700;color:#8a7a5a;text-transform:uppercase;letter-spacing:0.12em;padding-top:2px;">Email</td>
                        <td style="font-size:13px;font-weight:600;color:#d4c4a0;">${email}</td>
                      </tr>
                    </table>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:14px;">
                      <tr><td style="height:1px;background:#2a2010;"></td></tr>
                    </table>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="108" style="font-size:11px;font-weight:700;color:#8a7a5a;text-transform:uppercase;letter-spacing:0.12em;padding-top:10px;">Password</td>
                        <td>
                          <span style="display:inline-block;background:#1a1400;border:1.5px solid #C9A84C;border-radius:9px;padding:8px 18px;font-family:'Courier New',Courier,monospace;font-size:16px;font-weight:700;color:#C9A84C;letter-spacing:0.18em;">${password}</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
                     style="background:#100d00;border-radius:10px;border-left:3px solid #8a6a20;margin-bottom:36px;">
                <tr>
                  <td style="padding:14px 18px;">
                    <p style="font-size:12px;color:#8a7a5a;margin:0;line-height:1.7;">
                      <strong style="color:#C9A84C;">Security notice:</strong>&nbsp; This is a one-time temporary password.
                      Please change it immediately after your first sign-in. Never share these credentials with anyone.
                    </p>
                  </td>
                </tr>
              </table>
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="border-radius:12px;background:linear-gradient(135deg,#8a6a20 0%,#C9A84C 50%,#a07830 100%);box-shadow:0 4px 24px rgba(201,168,76,0.25);">
                    <a href="${loginUrl}"
                       style="display:inline-block;padding:15px 40px;font-size:13px;font-weight:800;color:#0a0800;text-decoration:none;letter-spacing:0.08em;white-space:nowrap;">
                      ACCESS STAFF PORTAL &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background:#0d0d06;border-top:1px solid #1e1a08;padding:22px 44px;">
              <div style="width:32px;height:2px;background:linear-gradient(90deg,#C9A84C,transparent);margin-bottom:12px;"></div>
              <p style="font-size:11px;color:#4a4030;margin:0;line-height:1.9;">
                <strong style="color:#6a5a38;">AURA Luxury Dining</strong><br />
                This email was sent to <a href="mailto:${email}" style="color:#8a6a20;text-decoration:none;">${email}</a><br />
                If you did not expect this message, contact your manager immediately.
              </p>
            </td>
          </tr>
          <tr>
            <td style="height:3px;background:linear-gradient(90deg,transparent,#C9A84C 50%,transparent);"></td>
          </tr>
        </table>
        <p style="font-size:10px;color:#2a2010;text-align:center;margin:20px 0 0;letter-spacing:0.12em;">&copy; 2026 AURA LUXURY DINING &middot; ALL RIGHTS RESERVED</p>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }
}
