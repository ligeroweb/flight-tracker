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
        }
      } else {
        console.log(`[SendGrid MOCK] Environment variables missing. Simulated sending to ${email}`);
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
        }
      } else {
        console.log(`[Twilio MOCK] Environment variables missing. Simulated sending SMS to ${phone}`);
      }
    }

    return NextResponse.json({ status: 'success', data: subscription });
  } catch (error) {
    console.error('Subscription error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}