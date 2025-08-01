import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export async function POST(req) {
  try {
    const { emails, subject, message } = await req.json();

    if (!emails || emails.length === 0) {
      return new NextResponse(JSON.stringify({ error: "No emails provided" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Configure SMTP transporter
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 587,
      secure: false, // Use TLS
      auth: {
        user: "sajadh2001s@gmail.com", // Replace with your Gmail address
        pass: "ekjw xzka gsnp kkqn", // Replace with your Gmail App Password
      },
    });

    // Email options
    const mailOptions = {
      from: '"Accident Detection Authority" <your-email@gmail.com>',
      to: emails.join(", "),
      subject: subject || "Accident Detected!",
      text: message || `An accident has been detected on ${new Date().toLocaleString()}. Please check on the user.`,
      html: `<p>${message || `An accident has been detected on <strong>${new Date().toLocaleString()}</strong>. Please check on the user.`}</p>`,
    };

    // Send email
    await transporter.sendMail(mailOptions);

    return new NextResponse(JSON.stringify({ message: "Emails sent successfully" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error sending email:", error);
    return new NextResponse(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}