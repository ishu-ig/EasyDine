const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

const getSenderEmail = (customFrom) => {
    if (process.env.RESEND_FROM) {
        if (process.env.RESEND_FROM.includes("<")) {
            return process.env.RESEND_FROM;
        }
        return `${process.env.SITE_NAME || "EasyDine"} <${process.env.RESEND_FROM}>`;
    }
    if (customFrom && !customFrom.includes("@gmail.com")) {
        return customFrom;
    }
    if (process.env.MAIL_SENDER && !process.env.MAIL_SENDER.includes("@gmail.com")) {
        return `${process.env.SITE_NAME || "EasyDine"} <${process.env.MAIL_SENDER}>`;
    }
    return `${process.env.SITE_NAME || "EasyDine"} <onboarding@resend.dev>`;
};

const mailer = {
    resend,
    sendMail: async (options, callback) => {
        try {
            const sender = getSenderEmail(options.from);

            const payload = {
                from: sender,
                to: Array.isArray(options.to) ? options.to : [options.to],
                subject: options.subject || "Notification",
                html: options.html,
                text: options.text,
            };

            if (options.attachments) {
                payload.attachments = options.attachments;
            }

            const { data, error } = await resend.emails.send(payload);

            if (error) {
                console.error("Resend send error:", error);
                if (typeof callback === "function") {
                    callback(error, null);
                }
                return { error };
            }

            if (typeof callback === "function") {
                callback(null, data);
            }
            return { data };
        } catch (err) {
            console.error("Resend unexpected error:", err);
            if (typeof callback === "function") {
                callback(err, null);
            }
            return { error: err };
        }
    }
};

module.exports = mailer;