const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const emailTemplates = {
  otp: (name, otp) => ({
    subject: 'InternTrack – Email Verification OTP',
    html: `
      <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; background: #f8fafc; padding: 0;">
        <div style="background: linear-gradient(135deg, #1e3a5f 0%, #0f6cbd 100%); padding: 40px 32px; text-align: center; border-radius: 12px 12px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 700; letter-spacing: -0.5px;">InternTrack</h1>
          <p style="color: rgba(255,255,255,0.8); margin: 8px 0 0; font-size: 14px;">Internship Evaluation & Management System</p>
        </div>
        <div style="background: white; padding: 40px 32px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
          <h2 style="color: #1e3a5f; margin: 0 0 16px; font-size: 22px;">Verify Your Email</h2>
          <p style="color: #4a5568; margin: 0 0 24px; line-height: 1.6;">Hi <strong>${name}</strong>, please use the OTP below to verify your email address and activate your account.</p>
          <div style="background: #f0f7ff; border: 2px dashed #0f6cbd; border-radius: 12px; padding: 28px; text-align: center; margin: 0 0 28px;">
            <p style="color: #718096; margin: 0 0 8px; font-size: 13px; text-transform: uppercase; letter-spacing: 1px;">Your Verification Code</p>
            <h1 style="color: #1e3a5f; margin: 0; font-size: 48px; font-weight: 800; letter-spacing: 8px;">${otp}</h1>
            <p style="color: #718096; margin: 8px 0 0; font-size: 13px;">Expires in <strong>10 minutes</strong></p>
          </div>
          <p style="color: #718096; margin: 0; font-size: 13px; line-height: 1.6;">If you didn't create an InternTrack account, please ignore this email.</p>
        </div>
      </div>
    `,
  }),

  accountApproved: (name) => ({
    subject: 'InternTrack – Your Account Has Been Approved',
    html: `
      <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #1e3a5f 0%, #0f6cbd 100%); padding: 40px 32px; text-align: center; border-radius: 12px 12px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 700;">InternTrack</h1>
        </div>
        <div style="background: white; padding: 40px 32px; border-radius: 0 0 12px 12px;">
          <div style="text-align: center; margin-bottom: 24px;">
            <div style="width: 60px; height: 60px; background: #d1fae5; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-size: 28px;">✅</div>
          </div>
          <h2 style="color: #1e3a5f; text-align: center; margin: 0 0 16px;">Account Approved!</h2>
          <p style="color: #4a5568; text-align: center; line-height: 1.6;">Hi <strong>${name}</strong>, your InternTrack account has been approved by the administrator. You can now log in and start using the platform.</p>
          <div style="text-align: center; margin-top: 28px;">
            <a href="${process.env.FRONTEND_URL}/login" style="background: #0f6cbd; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 15px;">Login to InternTrack →</a>
          </div>
        </div>
      </div>
    `,
  }),

  logReviewed: (name, weekNumber, status, feedback) => ({
    subject: `InternTrack – Week ${weekNumber} Log ${status === 'approved' ? 'Approved ✅' : 'Needs Revision ⚠️'}`,
    html: `
      <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #1e3a5f 0%, #0f6cbd 100%); padding: 40px 32px; text-align: center; border-radius: 12px 12px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 700;">InternTrack</h1>
        </div>
        <div style="background: white; padding: 40px 32px; border-radius: 0 0 12px 12px;">
          <h2 style="color: #1e3a5f; margin: 0 0 16px;">Week ${weekNumber} Log Update</h2>
          <p style="color: #4a5568; line-height: 1.6;">Hi <strong>${name}</strong>, your Week ${weekNumber} internship log has been reviewed.</p>
          <div style="background: ${status === 'approved' ? '#d1fae5' : '#fef3c7'}; border-left: 4px solid ${status === 'approved' ? '#10b981' : '#f59e0b'}; padding: 16px 20px; border-radius: 0 8px 8px 0; margin: 20px 0;">
            <p style="margin: 0; font-weight: 700; color: ${status === 'approved' ? '#065f46' : '#92400e'}; font-size: 16px;">Status: ${status.toUpperCase()}</p>
          </div>
          ${feedback ? `<p style="color: #4a5568;"><strong>Mentor Feedback:</strong></p><p style="color: #4a5568; background: #f8fafc; padding: 16px; border-radius: 8px; line-height: 1.6;">${feedback}</p>` : ''}
        </div>
      </div>
    `,
  }),

  newLogSubmitted: (mentorName, studentName, weekNumber) => ({
    subject: `InternTrack – ${studentName} submitted Week ${weekNumber} Log`,
    html: `
      <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #1e3a5f 0%, #0f6cbd 100%); padding: 40px 32px; text-align: center; border-radius: 12px 12px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 700;">InternTrack</h1>
        </div>
        <div style="background: white; padding: 40px 32px; border-radius: 0 0 12px 12px;">
          <h2 style="color: #1e3a5f; margin: 0 0 16px;">New Log Submitted</h2>
          <p style="color: #4a5568; line-height: 1.6;">Hi <strong>${mentorName}</strong>,</p>
          <p style="color: #4a5568; line-height: 1.6;">Your student <strong>${studentName}</strong> has submitted their <strong>Week ${weekNumber}</strong> internship log and is awaiting your review.</p>
          <div style="text-align: center; margin-top: 28px;">
            <a href="${process.env.FRONTEND_URL}/mentor/logs" style="background: #0f6cbd; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600;">Review Log →</a>
          </div>
        </div>
      </div>
    `,
  }),

  internshipSubmittedForMentor: (mentorName, studentName) => ({
    subject: `InternTrack – New internship verification request from ${studentName}`,
    html: `
      <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #1e3a5f 0%, #0f6cbd 100%); padding: 32px; text-align: center; border-radius: 12px 12px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 26px;">InternTrack</h1>
        </div>
        <div style="background: white; padding: 32px; border-radius: 0 0 12px 12px;">
          <h2 style="color: #1e3a5f; margin-top: 0;">Internship Verification Request</h2>
          <p style="color: #4a5568; line-height: 1.6;">Hi <strong>${mentorName}</strong>, your student <strong>${studentName}</strong> submitted internship details and offer letter for review.</p>
          <div style="text-align:center; margin-top: 20px;">
            <a href="${process.env.FRONTEND_URL}/mentor/internships" style="background:#0f6cbd; color:#fff; text-decoration:none; padding:12px 20px; border-radius:8px; font-weight:600;">Review Internship →</a>
          </div>
        </div>
      </div>
    `,
  }),

  internshipResubmittedForMentor: (mentorName, studentName) => ({
    subject: 'InternTrack – Student has resubmitted internship details',
    html: `
      <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; background: white; padding: 32px; border-radius: 12px;">
        <h2 style="color:#1e3a5f; margin-top:0;">Resubmission Received</h2>
        <p style="color:#4a5568; line-height:1.6;">Hi <strong>${mentorName}</strong>, <strong>${studentName}</strong> has resubmitted internship details after corrections.</p>
      </div>
    `,
  }),

  internshipMentorApproved: (studentName) => ({
    subject: 'Offer letter approved by mentor – Awaiting coordinator',
    html: `
      <div style="font-family:'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; background:white; padding: 32px; border-radius: 12px;">
        <h2 style="color:#1e3a5f; margin-top:0;">Mentor Approval Complete</h2>
        <p style="color:#4a5568; line-height:1.6;">Hi <strong>${studentName}</strong>, your mentor approved your offer letter. It is now awaiting final coordinator approval.</p>
      </div>
    `,
  }),

  internshipMentorRejected: (studentName, remarks) => ({
    subject: 'Action needed: Offer letter returned by mentor',
    html: `
      <div style="font-family:'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; background:white; padding: 32px; border-radius: 12px;">
        <h2 style="color:#7c2d12; margin-top:0;">Mentor Requested Changes</h2>
        <p style="color:#4a5568; line-height:1.6;">Hi <strong>${studentName}</strong>, your mentor requested corrections before approval.</p>
        <p style="background:#fff7ed; border-left:4px solid #f97316; padding:12px; color:#9a3412;"><strong>Remarks:</strong> ${remarks || 'Please review and resubmit.'}</p>
      </div>
    `,
  }),

  internshipAdminApproved: (studentName) => ({
    subject: 'InternTrack – Internship verified! You can now submit weekly logs',
    html: `
      <div style="font-family:'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; background:white; padding: 32px; border-radius: 12px;">
        <h2 style="color:#065f46; margin-top:0;">Internship Verified 🎉</h2>
        <p style="color:#4a5568; line-height:1.6;">Hi <strong>${studentName}</strong>, your internship is fully verified. Weekly log submission is now unlocked.</p>
        <div style="text-align:center; margin-top: 20px;">
          <a href="${process.env.FRONTEND_URL}/student/logs/new" style="background:#059669; color:#fff; text-decoration:none; padding:12px 20px; border-radius:8px; font-weight:600;">Submit Weekly Log →</a>
        </div>
      </div>
    `,
  }),

  internshipAdminRejected: (studentName, remarks) => ({
    subject: 'InternTrack – Internship verification rejected, please resubmit',
    html: `
      <div style="font-family:'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; background:white; padding: 32px; border-radius: 12px;">
        <h2 style="color:#7f1d1d; margin-top:0;">Coordinator Rejected Submission</h2>
        <p style="color:#4a5568; line-height:1.6;">Hi <strong>${studentName}</strong>, your internship verification was rejected by coordinator. Please review remarks and resubmit.</p>
        <p style="background:#fef2f2; border-left:4px solid #ef4444; padding:12px; color:#991b1b;"><strong>Remarks:</strong> ${remarks || 'Please revise details and upload updated letter.'}</p>
      </div>
    `,
  }),

  resetPassword: (name, resetUrl) => ({
    subject: 'InternTrack – Password Reset Request',
    html: `
      <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #1e3a5f 0%, #0f6cbd 100%); padding: 40px 32px; text-align: center; border-radius: 12px 12px 0 0;">
          <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 700;">InternTrack</h1>
        </div>
        <div style="background: white; padding: 40px 32px; border-radius: 0 0 12px 12px;">
          <h2 style="color: #1e3a5f; margin: 0 0 16px;">Reset Your Password</h2>
          <p style="color: #4a5568; line-height: 1.6;">Hi <strong>${name}</strong>, you requested a password reset. Click the button below to create a new password. This link expires in 1 hour.</p>
          <div style="text-align: center; margin: 28px 0;">
            <a href="${resetUrl}" style="background: #0f6cbd; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600;">Reset Password →</a>
          </div>
          <p style="color: #718096; font-size: 13px;">If you didn't request this, please ignore this email. Your password will remain unchanged.</p>
        </div>
      </div>
    `,
  }),
};

const sendEmail = async (to, template) => {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'InternTrack <noreply@interntrack.edu>',
      to,
      subject: template.subject,
      html: template.html,
    });
    return true;
  } catch (error) {
    console.error('Email send error:', error);
    return false;
  }
};

const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

module.exports = { sendEmail, emailTemplates, generateOTP };
