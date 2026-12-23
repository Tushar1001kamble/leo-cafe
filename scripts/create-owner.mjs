// Creates the first owner login: npm run create-owner -- you@example.com "a long password"
import { createClient } from '@supabase/supabase-js';

const [email, password] = process.argv.slice(2);
if (!email || !password || password.length < 10) {
  console.error('Usage: npm run create-owner -- you@example.com "password of at least 10 characters"');
  process.exit(1);
}
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
if (error) { console.error('Could not create the login:', error.message); process.exit(1); }
const { error: e2 } = await db.from('admin_users').insert({ user_id: data.user.id, email, role: 'owner' });
if (e2) { await db.auth.admin.deleteUser(data.user.id); console.error('Could not save the role:', e2.message); process.exit(1); }
console.log(`Done. Sign in at /admin as ${email}.`);
