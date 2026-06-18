import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import twilio from 'twilio';
import sgMail from '@sendgrid/mail';

const prisma = new PrismaClient();

// Initialize APIs if keys are available
if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

const twilioClient = (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) 
  ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  : null;

export async function POST(request: Request) {
  try {
    const { flightId, email, phone } = await request.json();

    if (!flightId || (!email && !phone)) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Save to Database
    const subscription = await prisma.subscription.create({
      data: {
        flightId,
        email: email || null,
        phone: phone || null,
      },
    });

    const notificationErrors: string[] = [];

    // SendGrid Email Integration
    if (email) {
      if (process.env.SENDGRID_API_KEY && process.env.SENDGRID_FROM_EMAIL) {
        try {
          await sgMail.send({
            to: email,
            from: process.env.SENDGRID_FROM_EMAIL, // This must be a verified sender in SendGrid
            subject: `Flight ${flightId} Alerts - AeroTrack`,
            text: `You are now subscribed to real-time status updates for flight ${flightId}. We will notify you of any gate changes, delays, or landing confirmations!`,
            html: `<strong>You are now subscribed to real-time status updates for flight ${flightId}.</strong><br>We will notify you of any gate changes, delays, or landing confirmations!`
          });
          console.log(`[SendGrid] Successfully sent email to ${email}`);
        } catch (sgError) {
          console.error('[SendGrid Error]', sgError);
          notificationErrors.push('Failed to send confirmation email. You are still subscribed and will receive future alerts.');
        }
      } else {
        console.warn(`[SendGrid] Environment variables missing — email notification skipped for ${email}`);
        notificationErrors.push('Email notifications are not configured on the server.');
      }
    }

    // Twilio SMS Integration
    if (phone) {
      if (twilioClient && process.env.TWILIO_FROM_NUMBER) {
        try {
          await twilioClient.messages.create({
            body: `AeroTrack: You are successfully subscribed to alerts for flight ${flightId}.`,
            from: process.env.TWILIO_FROM_NUMBER,
            to: phone
          });
          console.log(`[Twilio] Successfully sent SMS to ${phone}`);
        } catch (twilioError) {
          console.error('[Twilio Error]', twilioError);
          notificationErrors.push('Failed to send confirmation SMS. You are still subscribed and will receive future alerts.');
        }
      } else {
        console.warn(`[Twilio] Environment variables missing — SMS notification skipped for ${phone}`);
        notificationErrors.push('SMS notifications are not configured on the server.');
      }
    }

    return NextResponse.json({
      status: 'success',
      data: subscription,
      ...(notificationErrors.length > 0 && { warnings: notificationErrors }),
    });
  } catch (error) {
    console.error('Subscription error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}