import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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

    // Mock SendGrid Integration
    if (email) {
      console.log(`[SendGrid MOCK] Sending flight ${flightId} subscription confirmation to ${email}`);
      // In a real app: 
      // const sgMail = require('@sendgrid/mail');
      // sgMail.setApiKey(process.env.SENDGRID_API_KEY);
      // await sgMail.send({ to: email, from: 'alerts@aerotrack.com', subject: `Flight ${flightId} Alerts`, text: 'You are subscribed!' });
    }

    // Mock Twilio Integration
    if (phone) {
      console.log(`[Twilio MOCK] Sending flight ${flightId} SMS confirmation to ${phone}`);
      // In a real app:
      // const twilio = require('twilio')(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
      // await twilio.messages.create({ body: `You are subscribed to flight ${flightId} alerts.`, from: '+1234567890', to: phone });
    }

    return NextResponse.json({ status: 'success', data: subscription });
  } catch (error) {
    console.error('Subscription error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}