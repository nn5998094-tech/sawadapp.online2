const transporter = require('../config/mail');

exports.sendEmailNotice = async (to, subject, text) => {
  if (!process.env.SMTP_USER) return;
  await transporter.sendMail({ from: process.env.SMTP_USER, to, subject, text });
};
