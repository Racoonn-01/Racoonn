import { Client, Databases, Query } from 'node-appwrite';

const DB_ID = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID || '6a3cec630035d63ea963';
const COL_ID = 'newsletter_subscribers';

function getDatabases() {
  const client = new Client()
    .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || 'https://sgp.cloud.appwrite.io/v1')
    .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || '6a3bce6900381359c3ce')
    .setKey(process.env.APPWRITE_API_KEY || '');
  return new Databases(client);
}

async function unsubscribeUser(email: string, token: string) {
  if (!email || !token) return false;
  const databases = getDatabases();
  const existing = await databases.listDocuments(DB_ID, COL_ID, [
    Query.equal('email', email),
    Query.equal('token', token),
    Query.limit(1),
  ]);
  if (existing.documents.length > 0) {
    await databases.updateDocument(DB_ID, COL_ID, existing.documents[0].$id, {
      status: 'unsubscribed',
    });
  }
  return true;
}

export async function POST(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const email = (searchParams.get('email') || '').trim().toLowerCase();
    const token = (searchParams.get('token') || '').trim();
    await unsubscribeUser(email, token);
    return new Response(null, { status: 200 });
  } catch {
    return new Response(null, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const email = (searchParams.get('email') || '').trim().toLowerCase();
    const token = (searchParams.get('token') || '').trim();

    if (!email || !token) {
      return new Response('<h2>Invalid unsubscribe link.</h2>', {
        status: 400,
        headers: { 'Content-Type': 'text/html' },
      });
    }

    await unsubscribeUser(email, token);

    return new Response(
      `<!DOCTYPE html>
      <html>
        <head><title>Unsubscribed - Racoonn</title></head>
        <body style="font-family: Arial, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #f8fafc; margin: 0;">
          <div style="background: #ffffff; padding: 40px; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.06); text-align: center; max-width: 440px;">
            <h2 style="color: #1F2937; margin-bottom: 12px;">You have been unsubscribed</h2>
            <p style="color: #64748b; font-size: 15px; line-height: 1.6;">
              <strong>${email}</strong> has been removed from Racoonn blog notifications.
            </p>
          </div>
          <script>try { window.close(); } catch (e) {}</script>
        </body>
      </html>`,
      { status: 200, headers: { 'Content-Type': 'text/html' } }
    );
  } catch {
    return new Response('<h2>Something went wrong while unsubscribing.</h2>', {
      status: 500,
      headers: { 'Content-Type': 'text/html' },
    });
  }
}
