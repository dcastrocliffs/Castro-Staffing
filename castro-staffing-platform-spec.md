# Castro Staffing LLC — On-Demand Labor Staffing Platform Spec

## Vision

Castro Staffing is an on-demand labor staffing platform that connects businesses needing workers with a pool of vetted, insured laborers. Businesses post shifts, workers claim them, and Castro Staffing takes a margin on every hour worked. Think "Uber for labor staffing" — built and owned by you.

---

## Platform Architecture

### 1. Worker App (React Native + Expo)
- **Distribution:** Apple App Store + Google Play
- **Users:** Laborers/workers looking for shifts
- **Core loop:** See available shifts → Claim → Show up → GPS check-in → Work → Get paid

### 2. Client Portal (Next.js Web App)
- **URL:** clients.castrostaffing.com
- **Users:** Businesses that need workers (restoration companies, warehouses, GCs, etc.)
- **Core loop:** Post a shift → Workers get matched → Track attendance → Get invoiced

### 3. Admin Dashboard (Next.js Web App)
- **URL:** admin.castrostaffing.com
- **Users:** Dennis (and future staff)
- **Core loop:** Manage everything — workers, clients, shifts, payments, disputes, analytics

### 4. Marketing Website (Next.js)
- **URL:** castrostaffing.com
- **Purpose:** Landing page, AI chatbot for leads, worker application funnel, SEO
- **Can be same Next.js project as client portal with different routes**

### 5. Shared Backend
- **Database:** Supabase (Postgres + Auth + Realtime + Storage + Edge Functions)
- **AI:** Anthropic Claude API
- **Payments:** Stripe Connect (pay workers) + Stripe Invoicing (charge clients)
- **SMS/Notifications:** Twilio (SMS) + Expo Push Notifications (app) + Resend (email)
- **Maps/GPS:** Google Maps API or Mapbox

---

## Tech Stack Summary

| Component | Technology |
|-----------|-----------|
| Worker App | React Native + Expo (TypeScript) |
| Client Portal | Next.js 14+ App Router (TypeScript) |
| Admin Dashboard | Next.js 14+ App Router (TypeScript) |
| Landing Page | Next.js (same project or separate) |
| Database | Supabase (Postgres) |
| Auth | Supabase Auth (email/phone + magic link) |
| File Storage | Supabase Storage (IDs, certifications, photos) |
| Payments In | Stripe (client billing — invoices or card on file) |
| Payments Out | Stripe Connect or payroll API (worker payouts) |
| Push Notifications | Expo Notifications (worker app) |
| SMS | Twilio |
| Email | Resend |
| AI | Anthropic Claude API (claude-sonnet-4-20250514) |
| Maps | Google Maps Platform or Mapbox |
| Deployment (web) | Vercel |
| Deployment (app) | Expo EAS Build + App Store + Google Play |
| Monitoring | Sentry (error tracking) |

---

## Supabase Database Schema

### Table: `users`
The central user table. All roles (worker, client, admin) are users.
```sql
create table users (
  id uuid references auth.users primary key,
  role text not null check (role in ('worker', 'client', 'admin')),
  first_name text not null,
  last_name text not null,
  email text,
  phone text not null,
  avatar_url text,
  status text default 'pending' check (status in ('pending', 'approved', 'suspended', 'deactivated')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### Table: `worker_profiles`
Extended info for workers.
```sql
create table worker_profiles (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references users(id) on delete cascade unique,
  city text,
  state text default 'SC',
  zip_code text,
  latitude numeric, -- home location for proximity matching
  longitude numeric,
  skills text[], -- ['restoration', 'warehouse', 'construction', 'manufacturing', 'cleaning', 'landscaping', 'hospitality', 'general_labor']
  experience_level text check (experience_level in ('none', '1-2_years', '3-5_years', '5+_years')),
  has_transportation boolean default false,
  work_authorized boolean default false,
  can_pass_drug_screen boolean default false,
  certifications text[], -- ['OSHA_10', 'OSHA_30', 'forklift', 'IICRC_WRT', 'first_aid', 'other']
  id_document_url text, -- stored in Supabase Storage
  availability_preference text check (availability_preference in ('any', 'weekdays', 'weekends', 'nights')),
  max_travel_miles integer default 30,
  rating numeric default 5.0, -- average rating from clients (1-5)
  total_shifts_completed integer default 0,
  total_hours_worked numeric default 0,
  no_show_count integer default 0,
  stripe_connect_id text, -- for payouts
  expo_push_token text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### Table: `client_profiles`
Extended info for businesses.
```sql
create table client_profiles (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references users(id) on delete cascade unique,
  company_name text not null,
  industry text, -- 'restoration', 'construction', 'warehouse', 'manufacturing', 'cleaning', 'landscaping', 'hospitality', 'property_mgmt', 'other'
  company_address text,
  city text,
  state text,
  zip_code text,
  latitude numeric,
  longitude numeric,
  company_phone text,
  company_email text,
  website text,
  billing_contact_name text,
  billing_email text,
  payment_terms text default 'net_7', -- 'net_7', 'net_15', 'net_30', 'prepaid'
  stripe_customer_id text, -- for invoicing
  card_on_file boolean default false,
  deposit_paid boolean default false,
  deposit_amount numeric,
  approved boolean default false,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### Table: `shifts`
The core of the platform. A shift is a request for workers at a specific time and place.
```sql
create table shifts (
  id uuid default gen_random_uuid() primary key,
  client_id uuid references users(id) not null,
  title text not null, -- "Warehouse Picker" or "Demo Crew" or "Cleanup Team"
  description text,
  job_type text not null, -- 'restoration', 'warehouse', 'construction', 'manufacturing', 'cleaning', 'landscaping', 'hospitality', 'general_labor', 'other'
  
  -- Location
  location_name text, -- "Amazon Fulfillment Center" or "123 Main St"
  location_address text not null,
  latitude numeric not null,
  longitude numeric not null,
  
  -- Timing
  date date not null,
  start_time timestamptz not null,
  end_time timestamptz not null,
  
  -- Staffing
  workers_needed integer not null default 1,
  workers_confirmed integer default 0,
  
  -- Pay
  worker_pay_rate numeric not null, -- what the worker gets paid per hour
  client_bill_rate numeric not null, -- what the client pays per hour (worker_pay_rate + Castro margin)
  
  -- Requirements
  required_skills text[], -- skills the worker must have
  required_certifications text[], -- certs required
  dress_code text, -- 'casual', 'work_boots_required', 'hi_vis_required', 'uniform_provided'
  notes_for_workers text, -- "Bring steel-toed boots, parking in rear lot"
  
  -- Status
  status text default 'open' check (status in ('draft', 'open', 'filled', 'in_progress', 'completed', 'cancelled')),
  cancellation_reason text,
  
  -- Recurrence (for ongoing daily/weekly shifts)
  is_recurring boolean default false,
  recurrence_pattern text, -- 'daily', 'weekdays', 'weekly', 'custom'
  recurrence_end_date date,
  parent_shift_id uuid references shifts(id), -- links recurring instances to parent
  
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### Table: `shift_claims`
Workers claiming/assigned to shifts.
```sql
create table shift_claims (
  id uuid default gen_random_uuid() primary key,
  shift_id uuid references shifts(id) on delete cascade not null,
  worker_id uuid references users(id) not null,
  
  -- Status flow: claimed → confirmed → checked_in → checked_out → completed OR no_show OR cancelled
  status text default 'claimed' check (status in ('claimed', 'confirmed', 'checked_in', 'checked_out', 'completed', 'no_show', 'cancelled', 'rejected')),
  
  -- GPS check-in/out
  check_in_time timestamptz,
  check_in_latitude numeric,
  check_in_longitude numeric,
  check_out_time timestamptz,
  check_out_latitude numeric,
  check_out_longitude numeric,
  
  -- Hours & Pay
  hours_worked numeric, -- calculated from check-in/out, can be manually adjusted
  worker_pay_amount numeric, -- hours_worked * worker_pay_rate
  client_bill_amount numeric, -- hours_worked * client_bill_rate
  castro_margin_amount numeric, -- client_bill_amount - worker_pay_amount
  
  -- Ratings (after shift completion)
  worker_rating integer check (worker_rating between 1 and 5), -- client rates worker
  client_rating integer check (client_rating between 1 and 5), -- worker rates client
  worker_review text,
  client_review text,
  
  -- Payment status
  worker_paid boolean default false,
  worker_paid_at timestamptz,
  client_invoiced boolean default false,
  client_invoice_id text, -- Stripe invoice ID
  
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  
  unique(shift_id, worker_id) -- a worker can only claim a shift once
);
```

### Table: `invoices`
Tracking invoices sent to clients.
```sql
create table invoices (
  id uuid default gen_random_uuid() primary key,
  client_id uuid references users(id) not null,
  stripe_invoice_id text,
  invoice_number text, -- "CS-2026-0001"
  
  -- Period
  period_start date not null,
  period_end date not null,
  
  -- Amounts
  total_hours numeric not null,
  total_amount numeric not null, -- sum of all shift_claims.client_bill_amount in period
  
  -- Status
  status text default 'draft' check (status in ('draft', 'sent', 'paid', 'overdue', 'void')),
  sent_at timestamptz,
  paid_at timestamptz,
  due_date date,
  
  -- Line items stored as JSON for flexibility
  line_items jsonb, -- [{shift_id, date, workers, hours, rate, subtotal}]
  
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### Table: `payouts`
Tracking payments to workers.
```sql
create table payouts (
  id uuid default gen_random_uuid() primary key,
  worker_id uuid references users(id) not null,
  stripe_payout_id text,
  
  -- Period
  period_start date not null,
  period_end date not null,
  
  -- Amounts
  total_hours numeric not null,
  total_amount numeric not null,
  
  -- Status
  status text default 'pending' check (status in ('pending', 'processing', 'paid', 'failed')),
  paid_at timestamptz,
  
  -- Line items
  line_items jsonb, -- [{shift_claim_id, shift_date, hours, rate, subtotal}]
  
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### Table: `notifications`
Central notification log.
```sql
create table notifications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references users(id) not null,
  type text not null, -- 'new_shift', 'shift_claimed', 'shift_confirmed', 'check_in_reminder', 'payment_sent', 'rating_request', 'shift_cancelled', 'new_worker_application'
  title text not null,
  body text not null,
  data jsonb, -- any extra data (shift_id, etc.)
  read boolean default false,
  channel text default 'push', -- 'push', 'sms', 'email'
  sent_at timestamptz default now()
);
```

### Table: `leads`
From website chatbot and contact form.
```sql
create table leads (
  id uuid default gen_random_uuid() primary key,
  contact_name text,
  company_name text,
  phone text,
  email text,
  industry text,
  labor_type_needed text,
  notes text,
  source text default 'website', -- 'website', 'chatbot', 'cold_email', 'referral', 'walk_in'
  status text default 'new' check (status in ('new', 'contacted', 'quoted', 'converted', 'lost')),
  converted_to_client_id uuid references users(id),
  conversation_log jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### Table: `chat_messages`
For AI chatbot conversations (website + in-app support).
```sql
create table chat_messages (
  id uuid default gen_random_uuid() primary key,
  session_id text not null, -- groups messages in a conversation
  user_id uuid references users(id), -- null for anonymous website visitors
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  created_at timestamptz default now()
);
```

### Key Indexes
```sql
create index idx_shifts_date_status on shifts(date, status);
create index idx_shifts_client on shifts(client_id);
create index idx_shifts_job_type on shifts(job_type);
create index idx_shift_claims_worker on shift_claims(worker_id);
create index idx_shift_claims_shift on shift_claims(shift_id);
create index idx_shift_claims_status on shift_claims(status);
create index idx_worker_profiles_skills on worker_profiles using gin(skills);
create index idx_worker_profiles_location on worker_profiles(latitude, longitude);
create index idx_notifications_user on notifications(user_id, read);
create index idx_invoices_client on invoices(client_id, status);
create index idx_leads_status on leads(status);
```

### Row Level Security (RLS)
```sql
-- Workers can only see their own profile and claims
-- Clients can only see their own shifts and claims for their shifts
-- Admin can see everything
-- Shifts with status 'open' are visible to all approved workers
-- Enable RLS on all tables and create policies per role
```

---

## Worker App (React Native + Expo) — Screen by Screen

### Onboarding Flow
1. **Welcome Screen** — Castro Staffing branding, "Find Work" CTA, "Already have an account? Sign In"
2. **Sign Up** — Phone number (primary), then verify via SMS OTP (Supabase phone auth)
3. **Profile Setup** — First name, last name, email (optional), city/zip, profile photo (camera or gallery)
4. **Skills Selection** — Multi-select grid: Restoration, Warehouse, Construction, Manufacturing, Cleaning, Landscaping, Hospitality, General Labor
5. **Experience & Details** — Experience level, transportation, work authorization, drug screen, certifications
6. **ID Upload** — Photo of government ID (stored in Supabase Storage, required for approval)
7. **Payment Setup** — Connect bank account for direct deposit via Stripe Connect onboarding
8. **Pending Approval** — "Your profile is under review. We'll notify you when you're approved." (Dennis reviews and approves in admin dashboard)

### Main App (after approval)

#### Tab 1: Available Shifts (Home)
- List/map toggle view of open shifts within worker's `max_travel_miles`
- Each shift card shows:
  - Job title + type icon
  - Company name
  - Date + time (e.g. "Tomorrow · 7:00 AM - 3:30 PM")
  - Pay rate (e.g. "$17/hr")
  - Location + distance from worker (e.g. "4.2 mi away")
  - Spots remaining (e.g. "3 of 5 spots left")
- Filter by: job type, date range, pay rate, distance
- Sort by: nearest, highest pay, soonest
- Tap a shift → Shift Detail screen

#### Shift Detail Screen
- Full description, requirements, dress code, notes
- Map showing location
- "Claim This Shift" button
- After claiming: status changes to "Claimed — waiting for confirmation"
- If auto-confirm is on (admin setting), immediately confirms

#### Tab 2: My Shifts
- Three sections: Upcoming, In Progress, Past
- **Upcoming:** Confirmed shifts with countdown, "Get Directions" button, shift details
- **In Progress:** Active shift with CHECK IN / CHECK OUT button (large, prominent)
- **Past:** Completed shifts with hours, earnings, and ability to rate the client

#### Check-In Flow
- Worker taps "Check In" when they arrive
- App captures GPS coordinates
- If within 500m (configurable) of shift location → check-in confirmed with timestamp
- If too far away → "You don't appear to be at the job site. Please move closer and try again."
- Check-in confirmation screen with shift details and "Contact Site Manager" button

#### Check-Out Flow
- Worker taps "Check Out" when shift ends
- GPS captured again
- Hours auto-calculated (check-in to check-out, minus any breaks if applicable)
- Worker can note any issues
- Prompt to rate the client (1-5 stars + optional comment)

#### Tab 3: Earnings
- Current week earnings summary
- Earnings history by week/month
- Payout history (dates, amounts, status)
- "Next payout" countdown
- Lifetime stats: total hours, total earned, average rating

#### Tab 4: Profile
- Edit personal info, skills, certifications
- Update payment method
- Notification preferences
- Availability calendar (block off dates they can't work)
- Support / Help (opens AI chat or contact info)
- Sign out

### Push Notifications (Worker App)
- "New shift available near you!" — when a matching shift is posted
- "Shift confirmed!" — when claim is confirmed
- "Shift reminder: Tomorrow at 7:00 AM at [Location]" — evening before
- "Time to check in!" — 15 min before shift start
- "Payment sent! $XXX deposited to your account" — when payout processes
- "How was your shift?" — rating prompt after completion
- "Shift cancelled" — if client cancels

---

## Client Portal (Next.js Web App) — Page by Page

### Onboarding Flow
1. **Sign Up** — Company name, contact name, email, phone, industry, address
2. **Email verification** via Supabase
3. **Company Details** — Billing contact, payment terms preference
4. **Payment Setup** — Add card on file via Stripe (for deposits/prepaid) or request invoicing (net-7/15/30)
5. **Pending Approval** — Dennis reviews and approves

### Main Portal (after approval)

#### Dashboard (`/dashboard`)
- Active shifts today (with worker status: confirmed, checked in, etc.)
- Upcoming shifts this week
- Quick stats: total hours this month, total spend, average fill rate
- "Post a Shift" prominent CTA button
- Recent notifications/activity feed

#### Post a Shift (`/shifts/new`)
- Form:
  - Job title (text or common presets dropdown)
  - Job type (dropdown: restoration, warehouse, construction, etc.)
  - Description (what workers will be doing)
  - Location (address input with Google Places autocomplete → auto-fills lat/lng)
  - Date (date picker, with option for multi-day or recurring)
  - Start time / End time
  - Number of workers needed
  - Pay rate (what they're willing to pay per worker per hour — system shows the bill rate with Castro margin added)
  - Required skills (multi-select)
  - Required certifications (multi-select, optional)
  - Dress code / PPE requirements
  - Special instructions for workers
- **Recurring shifts:** Toggle for daily/weekday/weekly recurrence with end date
- Preview → Submit
- On submit: shift goes live, matching workers get push notifications

#### My Shifts (`/shifts`)
- Tabs: Open (accepting workers), Filled, In Progress, Completed, Cancelled
- Each shift shows: title, date, workers confirmed/needed, status
- Click into a shift to see:
  - Which workers claimed/confirmed
  - Real-time check-in status
  - Worker profiles (name, photo, rating, skills)
  - Cancel shift button (with confirmation and cancellation policy note)
  - After completion: rate each worker

#### Workers (`/workers`)
- List of workers who have worked their shifts before
- Can "favorite" workers (preferred workers get priority notifications for their shifts)
- Worker cards: name, photo, rating, skills, total hours worked for this client

#### Invoices (`/invoices`)
- List of all invoices with status (sent, paid, overdue)
- Click to view invoice detail with line items
- Pay invoice button (if card on file)
- Download PDF

#### Account (`/account`)
- Company info, billing details, payment methods
- Notification preferences (email alerts for shift updates)
- Support contact

---

## Admin Dashboard (Next.js Web App) — Page by Page

### Dashboard (`/admin`)
- Today's active shifts (with live status)
- Key metrics: active workers, active clients, shifts this week, revenue this week, margin this week
- Alerts: pending approvals, no-shows, overdue invoices, low fill rate shifts
- Quick actions: approve worker, approve client, post shift on behalf of client

### Workers (`/admin/workers`)
- List with filters: status (pending/approved/suspended), skills, location, rating
- Click into worker: full profile, shift history, earnings history, ratings, notes
- Approve / Suspend / Deactivate buttons
- Edit worker details

### Clients (`/admin/clients`)
- List with filters: status, industry, location
- Click into client: company details, shift history, invoice history, payment status, notes
- Approve / Suspend / Deactivate buttons
- Post shift on behalf of client

### Shifts (`/admin/shifts`)
- Master view of all shifts across all clients
- Filters: date range, client, status, job type, fill rate
- Click into shift: full details, assigned workers, check-in status, hours, financials
- Manually assign workers to shifts
- Override check-in/out times if needed
- Cancel/modify shifts

### Financials (`/admin/financials`)
- Revenue dashboard: daily/weekly/monthly revenue, margin, hours billed
- Client billing: outstanding invoices, payment history, overdue alerts
- Worker payroll: pending payouts, payout history, total payroll
- Margin analysis: per client, per job type, per worker
- Charts: revenue trend, hours trend, margin trend, client growth

### Leads (`/admin/leads`)
- All leads from website chatbot, contact form, cold email, referrals
- Status pipeline: New → Contacted → Quoted → Converted → Lost
- Click into lead: contact info, conversation log, notes, convert to client button
- "Convert to Client" auto-creates a client account and sends them the signup link

### Notifications & Broadcast (`/admin/notifications`)
- Send push notification to all workers ("New shifts available this week!")
- Send SMS to specific workers or groups
- Notification history

### Settings (`/admin/settings`)
- Platform settings: default margin percentage, auto-confirm shifts (yes/no), GPS check-in radius
- Notification templates
- Manage admin accounts

---

## AI Features

### 1. Website Chatbot (Landing Page)
- Same as original spec — captures leads, answers questions about services
- System prompt updated to reflect full platform capabilities
- Leads saved to `leads` table

### 2. Smart Worker Matching (Backend)
When a shift is posted, a Claude agent analyzes the shift requirements and the worker pool to:
- Rank workers by match quality (skills, proximity, rating, availability, past experience with this client)
- Send notifications to the best matches first
- If shift isn't filling, expand the notification radius or suggest the client adjust pay rate

### 3. AI Shift Assistant (Client Portal)
Client can describe what they need in plain English:
- "I need 4 guys to help with warehouse inventory this Saturday 8am to 4pm"
- Claude parses this into a structured shift and pre-fills the form
- Client reviews and posts

### 4. Admin AI Assistant (Admin Dashboard)
Same concept as the ShuttleOps chatbot but for staffing operations:
- "Show me all no-shows this week"
- "Which clients have overdue invoices?"
- "What's my margin on warehouse shifts vs restoration shifts?"
- Natural language queries against the database

### 5. Automated Follow-ups (Background Agent)
- Worker applies → AI sends personalized welcome SMS via Twilio
- Lead comes in via chatbot → AI drafts a follow-up email for Dennis to review/send
- Shift tomorrow → AI sends preparation reminder to workers with location details and weather
- Client hasn't posted in 30 days → AI drafts a re-engagement email

---

## Core Flows

### Flow 1: Client Posts a Shift
1. Client logs into portal → clicks "Post a Shift"
2. Fills out form (or uses AI assistant to generate from plain English)
3. System calculates `client_bill_rate` = `worker_pay_rate` + Castro margin (configurable, default 25-40%)
4. Shift saved to `shifts` table with status `open`
5. Smart matching agent runs → ranks workers by fit
6. Top-matched workers get push notification: "New shift: [Title] on [Date] at [Location] — $[Rate]/hr"
7. If not filled within X hours, next tier of workers gets notified

### Flow 2: Worker Claims a Shift
1. Worker sees shift in app (via notification or browsing)
2. Taps "Claim This Shift"
3. `shift_claims` record created with status `claimed`
4. If auto-confirm is on → status immediately becomes `confirmed`
5. If manual confirm → Dennis or client reviews and confirms
6. `shifts.workers_confirmed` increments
7. When `workers_confirmed` == `workers_needed` → shift status becomes `filled`
8. Worker gets confirmation push notification
9. Client gets notification: "[Worker Name] confirmed for your shift on [Date]"

### Flow 3: Shift Day — Check-in/Check-out
1. 15 min before start time → worker gets push: "Time to check in at [Location]!"
2. Worker arrives, opens app, taps "Check In"
3. App captures GPS coordinates
4. If within check-in radius of shift location → check-in confirmed
5. `shift_claims` updated: `check_in_time`, `check_in_latitude`, `check_in_longitude`
6. Client sees real-time check-in status in portal
7. At end of shift → worker taps "Check Out"
8. GPS captured, `check_out_time` recorded
9. `hours_worked` calculated automatically
10. Worker prompted to rate client
11. Client gets notification to rate worker

### Flow 4: No-Show Handling
1. If worker doesn't check in within 30 min of shift start → system flags as potential no-show
2. Dennis gets alert
3. If worker has push token → automated "Are you on your way?" notification
4. If no response within 15 min → status changed to `no_show`
5. Worker's `no_show_count` increments
6. System automatically notifies next available matched worker: "Urgent: shift available NOW"
7. After 3 no-shows → worker auto-suspended, Dennis notified

### Flow 5: Payment Cycle
1. Shift completed → `shift_claims` records have `hours_worked`, `worker_pay_amount`, `client_bill_amount`, `castro_margin_amount`
2. **Client billing (configurable per client):**
   - Weekly: Every Monday, system generates invoice for prior week's completed shifts
   - Or: real-time card charge per shift (for prepaid clients)
   - Invoice created in `invoices` table + Stripe invoice sent
3. **Worker payout (weekly):**
   - Every Friday, system totals completed shifts for each worker
   - Creates `payouts` record
   - Triggers Stripe Connect payout to worker's bank account
   - Worker gets push notification: "Payment of $XXX sent!"
4. **Margin tracking:** Every transaction records the Castro margin for real-time P&L visibility

---

## Pricing / Margin Logic

Dennis sets a **default margin percentage** in admin settings (e.g., 30%).

When a client posts a shift, they can either:
- **Option A:** Set the worker pay rate → system auto-calculates bill rate (pay rate ÷ (1 - margin%))
  - Example: Worker gets $16/hr, margin is 30% → client billed $22.86/hr
- **Option B:** Set their budget (bill rate) → system calculates worker pay rate
  - Example: Client budget is $22/hr, margin is 30% → worker gets $15.40/hr

Dennis can override margin per client (some clients get better rates for volume) or per shift.

The margin is always transparent to Dennis in the admin dashboard but never shown to workers or clients — each side only sees their rate.

---

## Notification Strategy

| Event | Worker | Client | Admin |
|-------|--------|--------|-------|
| New shift posted (matching) | Push + SMS | — | — |
| Shift claimed | Push | Push + Email | — |
| Shift confirmed | Push | Email | — |
| Shift reminder (evening before) | Push + SMS | Email | — |
| Check-in reminder (15 min before) | Push | — | — |
| Worker checked in | — | Email | — |
| No-show alert | Push | Email | Push + SMS |
| Shift completed | Push | Email | — |
| Rate request | Push | Email | — |
| Payment sent | Push + SMS | — | — |
| Invoice sent | — | Email | — |
| Invoice overdue | — | Email | Push |
| New lead (chatbot) | — | — | Push + Email |
| New worker application | — | — | Push + Email |

---

## Branding

- **Primary Color:** Dark navy (#1B2A4A)
- **Accent Color:** Amber/Gold (#F59E0B)
- **Success:** Green (#10B981)
- **Error:** Red (#EF4444)
- **Font:** Inter (clean, modern, professional)
- **App Icon:** Bold "CS" monogram or hardhat icon in navy + amber
- **Tagline:** "Reliable Workers. On Demand."
- **Tone:** Professional but not corporate. Direct. Trustworthy. Local but scalable.

---

## Build Order (Recommended)

### Phase 1 — Foundation (Weeks 1-3)
1. Set up monorepo or separate repos for each component
2. Set up Supabase project — run full schema migration
3. Set up Stripe account (business) + Stripe Connect
4. Build the **Landing Page** with AI chatbot (you can do this in a few days — get online ASAP)
5. Build the **Admin Dashboard** — workers list, clients list, shifts list, approvals
6. Deploy admin + landing page to Vercel

### Phase 2 — Client Portal (Weeks 3-5)
7. Build client auth + onboarding flow
8. Build shift posting form + AI shift assistant
9. Build client dashboard, my shifts, worker ratings
10. Build invoicing views
11. Deploy client portal

### Phase 3 — Worker App (Weeks 4-7)
12. Initialize Expo project
13. Build auth + onboarding flow (phone auth + profile setup)
14. Build available shifts (list + map view)
15. Build shift detail + claim flow
16. Build my shifts + check-in/check-out with GPS
17. Build earnings tab
18. Build push notifications
19. Set up Expo EAS Build
20. Submit to App Store + Google Play (allow 1-2 weeks for review)

### Phase 4 — Payments & Polish (Weeks 6-8)
21. Wire up Stripe Connect for worker payouts
22. Wire up Stripe invoicing for client billing
23. Build automated invoice generation
24. Build payout processing
25. Build financial dashboard in admin
26. End-to-end testing of full flow

### Phase 5 — AI & Automation (Ongoing)
27. Smart worker matching algorithm
28. Automated follow-ups (Twilio + Claude)
29. Admin AI chatbot for natural language queries
30. Prospect finder agent for new client acquisition
31. Cold email pipeline

---

## Deployment Checklist

- [ ] Register domain: castrostaffing.com
- [ ] Create GitHub repos
- [ ] Create Supabase project
- [ ] Create Stripe account (business)
- [ ] Enable Stripe Connect
- [ ] Create Twilio account
- [ ] Create Resend account
- [ ] Apple Developer Account ($99/year)
- [ ] Google Play Developer Account ($25 one-time)
- [ ] Set up Vercel projects (admin + client portal + landing page)
- [ ] Set up Expo EAS for app builds
- [ ] Google Maps API key
- [ ] Set up Sentry for error monitoring
- [ ] Deploy and test

---

## Environment Variables

```
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Anthropic
ANTHROPIC_API_KEY=

# Stripe
STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_CONNECT_CLIENT_ID=

# Twilio
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=

# Resend
RESEND_API_KEY=

# Google Maps
GOOGLE_MAPS_API_KEY=

# Expo
EXPO_ACCESS_TOKEN=
```

---

## Claude Code Instructions

This is a large project. Build it in phases. Do NOT try to build everything at once.

Start with Phase 1. Get the landing page live and admin dashboard functional. Then layer on client portal and worker app.

For each phase:
1. Build the feature
2. Show Dennis for review
3. Fix anything needed
4. Move to the next feature

Use the same development principles as ShuttleOps:
- Review changes before applying
- Work one step at a time
- Don't overengineer
- Ship fast, iterate

For the React Native / Expo worker app:
- Initialize with `npx create-expo-app@latest castro-worker-app --template blank-typescript`
- Use Expo Router for navigation
- Use Expo Notifications for push
- Use Expo Location for GPS
- Use `@supabase/supabase-js` for backend
- Use `expo-secure-store` for token storage
