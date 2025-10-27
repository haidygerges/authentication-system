import nodemailer from "nodemailer";

const sendEmail = async ({ email, subject, message }) => {
  console.log("📩 Trying to send to:", email); // ✅ نطبع الإيميل عشان نتأكد

  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });

  const mailOptions = {
    from: `"Auth App" <${process.env.EMAIL_USER}>`,
    to: email, // ✅ لازم يتأكد إن الإيميل رايح هنا
    subject,
    html: message,
  };

  const info = await transporter.sendMail(mailOptions);
  console.log("✅ Email sent:", info.response);
};

export { sendEmail };
