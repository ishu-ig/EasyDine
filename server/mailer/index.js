const nodemailer = require("nodemailer")

const mailer = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.MAIL_SENDER,
        pass: process.env.MAIL_PASSWORD
    }
})

// Verifies the connection/auth once at startup so a bad MAIL_SENDER,
// wrong MAIL_PASSWORD (must be a Gmail App Password, not the regular
// account password), or blocked network access shows up immediately in
// the server logs — instead of failing silently inside every
// fire-and-forget mailer.sendMail(...) call scattered across controllers.
mailer.verify((error) => {
    if (error) {
        console.error("Mailer configuration error:", error.message)
    } else {
        console.log("Mailer is ready to send emails.")
    }
})

module.exports = mailer