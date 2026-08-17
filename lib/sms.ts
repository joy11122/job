// SMS via Twilio's plain HTTP API — deliberately just `fetch`, not the
// twilio SDK, same reasoning as lib/email.ts: one endpoint call doesn't
// need a full SDK dependency.
//
// Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER in
// .env.local to send for real — get these from https://console.twilio.com.
// Without them, sendSms() logs the message (including the code) to the
// server console so the OTP flow is still testable end-to-end locally.

export async function sendSms(to: string, body: string): Promise<void> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;

  if (!accountSid || !authToken || !from) {
    console.log(`\n📱 [dev SMS — set TWILIO_* env vars to send for real]\nTo: ${to}\n${body}\n`);
    return;
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
  const params = new URLSearchParams({ To: to, From: from, Body: body });

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  if (!res.ok) {
    // Same reasoning as sendEmail: don't throw and break the request that
    // triggered this — log loudly, let the caller decide what to do.
    console.error(`Twilio API error (${res.status}): ${await res.text()}`);
  }
}
