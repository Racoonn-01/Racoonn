import { NextResponse } from 'next/server';
import { Client, Databases, Query, ID, Permission, Role } from 'node-appwrite';
import nodemailer from 'nodemailer';
import crypto from 'crypto';

const DB_ID = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID || '6a3cec630035d63ea963';
const COL_ID = 'newsletter_subscribers';

function getDatabases() {
  const client = new Client()
    .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || 'https://sgp.cloud.appwrite.io/v1')
    .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || '6a3bce6900381359c3ce')
    .setKey(process.env.APPWRITE_API_KEY || '');
  return new Databases(client);
}

function getTransporter() {
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: process.env.NEWSLETTER_SMTP_USER || 'work.vivekkumar0666@gmail.com',
      pass: process.env.NEWSLETTER_SMTP_PASS || 'rgar quzx szdi fvzo',
    },
  });
}

export async function POST(req: Request) {
  try {
    const { email } = await req.json();
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json({ success: false, error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const databases = getDatabases();
    const existing = await databases.listDocuments(DB_ID, COL_ID, [
      Query.equal('email', cleanEmail),
      Query.limit(1),
    ]);

    let token = crypto.randomBytes(24).toString('hex');

    if (existing.documents.length > 0) {
      const doc = existing.documents[0];
      token = doc.token || token;
      if (doc.status === 'subscribed') {
        return NextResponse.json({
          success: true,
          message: 'You are already subscribed to Racoonn Blogs!',
        });
      }
      await databases.updateDocument(DB_ID, COL_ID, doc.$id, {
        status: 'subscribed',
        token,
        subscribedAt: new Date().toISOString(),
      });
    } else {
      await databases.createDocument(
        DB_ID,
        COL_ID,
        ID.unique(),
        {
          email: cleanEmail,
          status: 'subscribed',
          token,
          subscribedAt: new Date().toISOString(),
        },
        [
          Permission.read(Role.any()),
          Permission.update(Role.any()),
        ]
      );
    }

    const origin = req.headers.get('origin') || process.env.NEXT_PUBLIC_SITE_URL || 'https://racoonn.com';
    const unsubscribeUrl = `${origin}/api/newsletter/unsubscribe?email=${encodeURIComponent(cleanEmail)}&token=${encodeURIComponent(token)}`;

    try {
      const transporter = getTransporter();
      await transporter.sendMail({
        from: `"Racoonn" <${process.env.NEWSLETTER_SMTP_USER || 'work.vivekkumar0666@gmail.com'}>`,
        to: cleanEmail,
        subject: 'Successfully Subscribed to Racoonn Blogs!',
        headers: {
          'List-Unsubscribe': `<${unsubscribeUrl}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
            <h2 style="color: #F07B75; margin-bottom: 12px;">Welcome to Racoonn Blogs!</h2>
            <p style="font-size: 15px; line-height: 1.6;">
              You have successfully subscribed to the Racoonn newsletter. Whenever a new travel blog or story is published on our website, we'll notify you straight in your inbox.
            </p>
            <div style="margin: 28px 0;">
              <a href="${origin}/blog" style="background-color: #1F2937; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                Explore Racoonn Blogs
              </a>
            </div>
            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
            <p style="font-size: 12px; color: #64748b;">
              Don't want to receive blog updates anymore?
              <a href="${unsubscribeUrl}" style="color: #F07B75; font-weight: bold; text-decoration: underline;">Unsubscribe</a>
            </p>
          </div>
        `,
      });
    } catch (mailErr) {
      console.warn('Newsletter confirmation email failed:', mailErr);
    }

    return NextResponse.json({
      success: true,
      message: 'Successfully subscribed! Please check your email.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Subscription failed';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
