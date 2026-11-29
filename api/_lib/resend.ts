// Resend REST API; ek bağımlılık gerektirmemesi için `fetch` ile çağrılır.
export interface Email {
  from: string;
  to: string;
  replyTo: string;
  subject: string;
  html: string;
  text: string;
}

export async function sendEmail(apiKey: string, { replyTo, to, ...email }: Email): Promise<void> {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'User-Agent': 'capa-lps-website/1.0',
    },
    body: JSON.stringify({ ...email, to: [to], reply_to: [replyTo] }),
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error(`Resend ${response.status}: ${await response.text()}`);
}
