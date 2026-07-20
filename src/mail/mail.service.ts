import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';

export interface RequisitionMailData {
  requisitionId: number;
  requisitionDate: Date | string;
  requesterName: string;
  requesterDesignation?: string;
  items: { name: string; quantity: number }[];
  status?: string;
  remarks?: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;

  private getTransporter(): Transporter | null {
    if (this.transporter) return this.transporter;

    const user = process.env.GMAIL_USER?.trim();
    const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '');

    if (!user || !pass) {
      this.logger.warn('Gmail credentials not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD in .env');
      return null;
    }

    this.transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user, pass },
      tls: {
        rejectUnauthorized: false,
      },
    });

    return this.transporter;
  }

  // ── Test email sending endpoint helper ──────────────────────────────────────
  async testMail(toEmail: string): Promise<{ success: boolean; message: string }> {
    const transporter = this.getTransporter();
    if (!transporter) {
      return {
        success: false,
        message: 'Gmail credentials not configured in .env (GMAIL_USER / GMAIL_APP_PASSWORD missing).',
      };
    }

    try {
      const info = await transporter.sendMail({
        from: `"CGPURC Inventory" <${process.env.GMAIL_USER?.trim()}>`,
        to: toEmail,
        subject: 'CGPURC Inventory System — SMTP Test Email',
        html: this.wrapInTemplate(`
          <h2 style="color:#4f46e5;margin:0 0 8px;">✅ Mail Setup Working!</h2>
          <p style="color:#555;">This is a test email sent from the CGPURC Inventory System backend.</p>
        `),
      });
      this.logger.log(`Test email sent successfully to ${toEmail}: ${info.messageId}`);
      return {
        success: true,
        message: `Test email sent successfully to ${toEmail}. Message ID: ${info.messageId}`,
      };
    } catch (err: any) {
      this.logger.error(`Failed to send test email to ${toEmail}`, err);
      return {
        success: false,
        message: `SMTP Error: ${err?.message || err}`,
      };
    }
  }

  // ── Send to approvers when a new requisition is raised ──────────────────────
  async sendRequisitionRaisedToApprovers(
    approverEmails: string[],
    data: RequisitionMailData,
  ): Promise<void> {
    const transporter = this.getTransporter();
    if (!transporter || approverEmails.length === 0) return;

    const itemsRows = data.items
      .map(
        (it) =>
          `<tr>
            <td style="padding:6px 12px;border-bottom:1px solid #f0f0f0;">${it.name}</td>
            <td style="padding:6px 12px;border-bottom:1px solid #f0f0f0;text-align:center;">${it.quantity}</td>
          </tr>`,
      )
      .join('');

    const html = this.wrapInTemplate(`
      <h2 style="color:#4f46e5;margin:0 0 8px;">📋 New Requisition Raised</h2>
      <p style="color:#555;margin:0 0 20px;">
        A new requisition has been submitted and requires your approval.
      </p>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;background:#fafafa;border-radius:8px;overflow:hidden;">
        <tr><td style="padding:8px 12px;font-weight:600;color:#666;width:40%;">Requisition ID</td>
            <td style="padding:8px 12px;color:#111;">#${data.requisitionId}</td></tr>
        <tr style="background:#f3f4f6;">
            <td style="padding:8px 12px;font-weight:600;color:#666;">Raised By</td>
            <td style="padding:8px 12px;color:#111;">${data.requesterName}${data.requesterDesignation ? ` (${data.requesterDesignation})` : ''}</td></tr>
        <tr><td style="padding:8px 12px;font-weight:600;color:#666;">Date</td>
            <td style="padding:8px 12px;color:#111;">${new Date(data.requisitionDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td></tr>
      </table>
      <h3 style="color:#333;margin:0 0 8px;font-size:14px;">Requested Items</h3>
      <table style="width:100%;border-collapse:collapse;border-radius:8px;overflow:hidden;">
        <thead>
          <tr style="background:#4f46e5;color:#fff;">
            <th style="padding:8px 12px;text-align:left;">Item</th>
            <th style="padding:8px 12px;text-align:center;">Qty</th>
          </tr>
        </thead>
        <tbody>${itemsRows}</tbody>
      </table>
      <div style="margin-top:24px;padding:12px 16px;background:#fffbeb;border-left:4px solid #f59e0b;border-radius:4px;">
        <strong style="color:#92400e;">Action Required:</strong>
        <span style="color:#78350f;"> Please log in to the CGPURC Inventory System to approve or reject this requisition.</span>
      </div>
    `);

    try {
      await transporter.sendMail({
        from: `"CGPURC Inventory" <${process.env.GMAIL_USER}>`,
        to: approverEmails.join(', '),
        subject: `[Action Required] New Requisition #${data.requisitionId} from ${data.requesterName}`,
        html,
      });
      this.logger.log(`Requisition raised email sent to: ${approverEmails.join(', ')}`);
    } catch (err) {
      this.logger.error('Failed to send requisition raised email', err);
    }
  }

  // ── Send to requester when status is updated ─────────────────────────────────
  async sendStatusUpdateToRequester(
    requesterEmail: string,
    data: RequisitionMailData,
  ): Promise<void> {
    const transporter = this.getTransporter();
    if (!transporter || !requesterEmail) return;

    const statusLabel =
      data.status === 'APPROVED'
        ? '✅ Approved'
        : data.status === 'REJECTED'
        ? '❌ Rejected'
        : data.status === 'ISSUED'
        ? '📦 Issued'
        : data.status ?? 'Updated';

    const statusColor =
      data.status === 'APPROVED'
        ? '#16a34a'
        : data.status === 'REJECTED'
        ? '#dc2626'
        : data.status === 'ISSUED'
        ? '#2563eb'
        : '#6b7280';

    const itemsRows = data.items
      .map(
        (it) =>
          `<tr>
            <td style="padding:6px 12px;border-bottom:1px solid #f0f0f0;">${it.name}</td>
            <td style="padding:6px 12px;border-bottom:1px solid #f0f0f0;text-align:center;">${it.quantity}</td>
          </tr>`,
      )
      .join('');

    const remarksBlock = data.remarks
      ? `<div style="margin-top:16px;padding:12px 16px;background:#f9fafb;border-left:4px solid #6b7280;border-radius:4px;">
           <strong style="color:#374151;">Remarks:</strong>
           <span style="color:#4b5563;"> ${data.remarks}</span>
         </div>`
      : '';

    const html = this.wrapInTemplate(`
      <h2 style="color:${statusColor};margin:0 0 8px;">Requisition ${statusLabel}</h2>
      <p style="color:#555;margin:0 0 20px;">
        Your requisition #${data.requisitionId} has been <strong>${(data.status ?? '').toLowerCase()}</strong>.
      </p>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;background:#fafafa;border-radius:8px;overflow:hidden;">
        <tr><td style="padding:8px 12px;font-weight:600;color:#666;width:40%;">Requisition ID</td>
            <td style="padding:8px 12px;color:#111;">#${data.requisitionId}</td></tr>
        <tr style="background:#f3f4f6;">
            <td style="padding:8px 12px;font-weight:600;color:#666;">Status</td>
            <td style="padding:8px 12px;font-weight:700;color:${statusColor};">${statusLabel}</td></tr>
        <tr><td style="padding:8px 12px;font-weight:600;color:#666;">Date</td>
            <td style="padding:8px 12px;color:#111;">${new Date(data.requisitionDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td></tr>
      </table>
      <h3 style="color:#333;margin:0 0 8px;font-size:14px;">Items in Requisition</h3>
      <table style="width:100%;border-collapse:collapse;border-radius:8px;overflow:hidden;">
        <thead>
          <tr style="background:#4f46e5;color:#fff;">
            <th style="padding:8px 12px;text-align:left;">Item</th>
            <th style="padding:8px 12px;text-align:center;">Qty</th>
          </tr>
        </thead>
        <tbody>${itemsRows}</tbody>
      </table>
      ${remarksBlock}
    `);

    try {
      await transporter.sendMail({
        from: `"CGPURC Inventory" <${process.env.GMAIL_USER}>`,
        to: requesterEmail,
        subject: `Requisition #${data.requisitionId} ${statusLabel} — CGPURC Inventory`,
        html,
      });
      this.logger.log(`Status update email sent to: ${requesterEmail} (${data.status})`);
    } catch (err) {
      this.logger.error('Failed to send status update email', err);
    }
  }

  // ── Shared HTML wrapper template ─────────────────────────────────────────────
  private wrapInTemplate(body: string): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
</head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:32px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:24px 32px;">
            <h1 style="margin:0;color:#fff;font-size:20px;font-weight:700;letter-spacing:0.5px;">
              🏛️ CGPURC Inventory System
            </h1>
            <p style="margin:4px 0 0;color:rgba(255,255,255,0.8);font-size:12px;">
              Chhattisgarh Private Universities Regulatory Commission
            </p>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:32px;">
            ${body}
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="background:#f9fafb;padding:16px 32px;border-top:1px solid #e5e7eb;text-align:center;">
            <p style="margin:0;color:#9ca3af;font-size:11px;">
              This is an automated notification from the CGPURC Inventory System.<br/>
              Please do not reply to this email.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
  }
}
