// Last-resort admin password reset for when you're locked out and the
// emailed recovery link isn't an option (no recovery email saved, or
// Resend not configured). Anyone who can run this already holds the
// production DATABASE_URL, so it needs no other proof of identity.
//
//   npm run admin:reset-password                 # prompts for a new password
//   npm run admin:reset-password -- --disable-2fa  # also turns off 2FA, if
//                                                  # the authenticator AND all
//                                                  # backup codes are lost
//   npm run admin:reset-password -- --use-env      # drop the stored password
//                                                  # and go back to ADMIN_PASSWORD
import { createInterface } from 'node:readline'
import { neon } from '@neondatabase/serverless'
import { hashPassword } from '../api/_lib/auth.js'

const MIN_PASSWORD_LENGTH = 10
const args = new Set(process.argv.slice(2))

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL
if (!connectionString) {
  console.error('DATABASE_URL (or POSTGRES_URL) is not set — fill in .env first.')
  process.exit(1)
}
const sql = neon(connectionString)

// Reads a line without echoing it, so the new password never lands in the
// terminal scrollback.
function promptHidden(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    rl._writeToOutput = (text) => {
      if (text.includes(question)) process.stdout.write(text)
    }
    rl.question(question, (answer) => {
      rl.close()
      process.stdout.write('\n')
      resolve(answer)
    })
  })
}

async function main() {
  if (args.has('--use-env')) {
    await sql`DELETE FROM admin_settings WHERE key = 'admin_password_hash'`
    console.log('Stored admin password removed — log in with ADMIN_PASSWORD from your environment.')
  } else {
    const password = await promptHidden('New admin password: ')
    if (password.length < MIN_PASSWORD_LENGTH) {
      console.error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters. Nothing changed.`)
      process.exit(1)
    }
    const confirm = await promptHidden('Repeat it: ')
    if (confirm !== password) {
      console.error("Those didn't match. Nothing changed.")
      process.exit(1)
    }
    await sql`
      INSERT INTO admin_settings (key, value) VALUES ('admin_password_hash', ${hashPassword(password)})
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
    `
    console.log('Admin password updated. It takes effect immediately — no redeploy needed.')
  }

  await sql`DELETE FROM admin_settings WHERE key IN ('admin_reset_token_hash', 'admin_reset_expires')`

  if (args.has('--disable-2fa')) {
    await sql`DELETE FROM admin_settings WHERE key IN ('totp_enabled', 'totp_secret', 'totp_secret_pending', 'totp_backup_codes')`
    console.log('Two-factor authentication turned off. Re-enable it from /admin/security once you are in.')
  }
}

main().catch((error) => {
  console.error('Reset failed:', error.message)
  process.exit(1)
})
