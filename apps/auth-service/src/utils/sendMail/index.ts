import nodemailer from "nodemailer"; // Fixed: lowercase 'n' in nodemailer
import dotenv from "dotenv";
import ejs from "ejs";
import path from "path";

dotenv.config();

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST, // Fixed: SMTP not STMP
    port: Number(process.env.SMTP_PORT) || 587, // Fixed: SMTP not STMP
    service: process.env.SMTP_SERVICE, // Fixed: SMTP not STMP
    auth: {
        user: process.env.SMTP_USER, // Fixed: SMTP not STMP
        pass: process.env.SMTP_PASS, // Fixed: SMTP not STMP
    },
});

const renderEmailTemplate = async (templateName: string, data: Record<string, any>): Promise<string> => {
    const templatePath = path.join(
        process.cwd(),
        "apps",
        "auth-service",
        "src",
        "utils",
        "email-templates",
        `${templateName}.ejs`,
    );
    return ejs.renderFile(templatePath, data);
};

// Send an email using nodemailer
export const sendEmail = async (to: string, subject: string, templateName: string, data: Record<string, any>) => {
    try {
        const html = await renderEmailTemplate(templateName, data);
        await transporter.sendMail({
            from: process.env.SMTP_USER, // Fixed: removed template literal syntax error
            to,
            subject,
            html,
        });
        console.log(`Email sent successfully to ${to}`);
        return true;
    } catch (error) {
        console.log("Error sending email", error);
        return false;
    }
};